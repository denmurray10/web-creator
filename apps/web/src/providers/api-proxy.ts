import { effectiveMaxTokens } from '../state/maxTokens';
import type { AppConfig, ChatMessage } from '../types';
import type {
  ProxyImageContentBlock,
  ProxyMessage,
  ProxyMessageContent,
  ProxyTextContentBlock,
} from '@open-design/contracts';
import { projectFileUrl } from './registry';
import type { StreamHandlers } from './anthropic';
import { parseSseFrame } from './sse';
import { isAnthropicSupportedImagePath } from '../utils/apiProtocol';

/**
 * Optional per-request context that some protocols thread into the
 * proxy body or use to prepare provider-native message payloads:
 *  - `projectId` lets the `generate_image` tool write into the active
 *    project's folder instead of a daemon-global cache, and lets the
 *    Anthropic proxy resolve image attachments into content blocks.
 *  - `byokImageModel` is the user's BYOK Settings default for the
 *    image tool. The LLM can still override per-call via the tool's
 *    `model` arg; this is just the fallback when it omits one.
 * Other protocols ignore unknown body fields, so callers are free to
 * pass this for every protocol.
 */
export interface ProxyContext {
  projectId?: string;
  byokImageModel?: string;
  byokVideoModel?: string;
  byokSpeechModel?: string;
  byokSpeechVoice?: string;
}

export async function streamProxyEndpoint(
  endpoint: string,
  cfg: AppConfig,
  system: string,
  history: ChatMessage[],
  signal: AbortSignal,
  handlers: StreamHandlers,
  context?: ProxyContext,
): Promise<void> {
  if (!cfg.apiKey) {
    handlers.onError(new Error('Missing API key — open Settings and paste one in.'));
    return;
  }

  let acc = '';

  try {
    const messages = await buildProxyMessages(endpoint, history, context);
    // Route image-bearing requests to the configured vision model (same base
    // URL / key), so a dedicated vision model can analyse images while the
    // chat model keeps doing generation. Reasoning fields are suppressed on
    // vision requests — the vision model is a different model with unknown
    // reasoning support.
    const useVision = shouldUseVisionModel(endpoint, cfg, messages);
    const model = resolveProxyModel(cfg, {
      useVision,
      isOpeningTurn: isOpeningTurn(history),
    });
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseUrl: cfg.baseUrl,
        apiKey: cfg.apiKey,
        model,
        systemPrompt: system,
        messages,
        maxTokens: effectiveMaxTokens({ maxTokens: cfg.maxTokens, model }),
        apiVersion: cfg.apiVersion,
        ...(useVision ? {} : anthropicReasoningBody(endpoint, cfg)),
        ...(context?.projectId ? { projectId: context.projectId } : {}),
        ...(context?.byokImageModel
          ? { byokImageModel: context.byokImageModel }
          : {}),
        ...(context?.byokVideoModel
          ? { byokVideoModel: context.byokVideoModel }
          : {}),
        ...(context?.byokSpeechModel
          ? { byokSpeechModel: context.byokSpeechModel }
          : {}),
        ...(context?.byokSpeechVoice
          ? { byokSpeechVoice: context.byokSpeechVoice }
          : {}),
      }),
      signal,
    });

    if (!resp.ok || !resp.body) {
      const text = await resp.text().catch(() => '');
      handlers.onError(new Error(`proxy ${resp.status}: ${text || 'no body'}`));
      return;
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });

      while (true) {
        const match = buf.match(/\r?\n\r?\n/);
        if (!match || match.index === undefined) break;
        const frame = buf.slice(0, match.index);
        buf = buf.slice(match.index + match[0].length);

        const parsed = parseSseFrame(frame);
        if (!parsed || parsed.kind !== 'event') continue;

        if (parsed.event === 'delta') {
          const text = String(parsed.data.delta ?? parsed.data.text ?? '');
          if (text) {
            acc += text;
            handlers.onDelta(text);
          }
          continue;
        }

        if (parsed.event === 'error') {
          handlers.onError(new Error(proxyErrorMessage(parsed.data)));
          return;
        }

        if (parsed.event === 'end') {
          handlers.onDone(acc);
          return;
        }
      }
    }

    handlers.onDone(acc);
  } catch (err) {
    if ((err as Error).name === 'AbortError') return;
    handlers.onError(err instanceof Error ? err : new Error(String(err)));
  }
}

export async function buildProxyMessages(
  endpoint: string,
  history: ChatMessage[],
  context?: ProxyContext,
): Promise<ProxyMessage[]> {
  if (!usesAnthropicMessagesPayload(endpoint) || !context?.projectId) {
    return history.map((m) => ({ role: m.role, content: m.content }));
  }

  const out: ProxyMessage[] = [];
  for (const message of history) {
    out.push({
      role: message.role,
      content: await buildAnthropicMessageContent(message, context.projectId),
    });
  }
  return out;
}

function usesAnthropicMessagesPayload(endpoint: string): boolean {
  return endpoint.includes('/api/proxy/anthropic/');
}

/** True when any built message carries an image content block — the signal
 *  that this request is doing image analysis and should use the vision model. */
function messagesContainImage(messages: ProxyMessage[]): boolean {
  return messages.some(
    (message) =>
      Array.isArray(message.content) &&
      message.content.some((block) => block.type === 'image'),
  );
}

/**
 * Whether to route this request to the configured vision model instead of the
 * chat model. Only on the Anthropic path (the one that materializes image
 * blocks), only when a vision model is set and the request actually carries an
 * image, and only for a CUSTOM Anthropic base URL (real Anthropic's chat model
 * is already multimodal, so no split is needed there).
 */
function shouldUseVisionModel(
  endpoint: string,
  cfg: AppConfig,
  messages: ProxyMessage[],
): boolean {
  if (!usesAnthropicMessagesPayload(endpoint)) return false;
  if (!cfg.visionModel || !cfg.visionModel.trim()) return false;
  if (!cfg.baseUrl || cfg.baseUrl === 'https://api.anthropic.com') return false;
  return messagesContainImage(messages);
}

/**
 * True on the opening turn of a conversation — the high-leverage turn that
 * reads the brief and sets the design direction, before any assistant reply
 * exists. This is the one stage signal the stateless proxy can read cleanly
 * (unlike a mid-run pipeline gate), which is what makes opt-in planning-model
 * routing honest rather than a fragile guess.
 */
export function isOpeningTurn(history: ChatMessage[]): boolean {
  return !history.some((m) => m.role === 'assistant');
}

/**
 * Pick the model for a proxy request. Precedence:
 *  1. Vision — an image-bearing request uses the vision model (multimodal split).
 *  2. Planning — the opening turn uses the optional planning model, so a
 *     stronger reasoning model can set the design direction while a cheaper/
 *     faster model handles the later build turns.
 *  3. Otherwise the chat model.
 * Both overrides are opt-in: an unset planning/vision model falls through to
 * `cfg.model`, so existing configs behave exactly as before.
 */
export function resolveProxyModel(
  cfg: AppConfig,
  opts: { useVision: boolean; isOpeningTurn: boolean },
): string {
  if (opts.useVision && cfg.visionModel && cfg.visionModel.trim()) {
    return cfg.visionModel.trim();
  }
  if (opts.isOpeningTurn && cfg.planningModel && cfg.planningModel.trim()) {
    return cfg.planningModel.trim();
  }
  return cfg.model;
}

/**
 * Reasoning fields to add to the proxy body, or `{}` when they must not be
 * sent. Emitted only for a CUSTOM Anthropic-compatible endpoint (z.ai GLM
 * etc.) with the reasoning-effort setting enabled — never for real Anthropic
 * (`api.anthropic.com`), whose /v1/messages rejects `reasoning_effort`. The
 * daemon translates `thinking: true` into the upstream `thinking:{type:...}`.
 */
function anthropicReasoningBody(
  endpoint: string,
  cfg: AppConfig,
): { thinking?: boolean; reasoningEffort?: 'max'; temperature?: number } {
  if (!usesAnthropicMessagesPayload(endpoint)) return {};
  const effort = cfg.reasoningEffort;
  if (!effort || effort === 'off') return {};
  if (!cfg.baseUrl || cfg.baseUrl === 'https://api.anthropic.com') return {};
  // Thinking models generally require temperature 1.0; send it explicitly.
  const body: { thinking?: boolean; reasoningEffort?: 'max'; temperature?: number } = {
    thinking: true,
    temperature: 1,
  };
  if (effort === 'max') body.reasoningEffort = 'max';
  return body;
}

async function buildAnthropicMessageContent(
  message: ChatMessage,
  projectId: string,
): Promise<ProxyMessageContent> {
  const imageAttachments = sortAttachmentsByUserOrder(
    (message.attachments ?? []).filter((attachment) => attachment.kind === 'image'),
  );
  if (message.role !== 'user' || imageAttachments.length === 0) {
    return message.content;
  }

  const blocks: Array<ProxyTextContentBlock | ProxyImageContentBlock> = [];
  if (message.content.trim()) {
    blocks.push({ type: 'text', text: message.content });
  }

  for (const attachment of imageAttachments) {
    const block = await readAnthropicImageBlock(projectId, attachment.path);
    if (block) {
      blocks.push(block);
    } else if (isAnthropicSupportedImagePath(attachment.path)) {
      blocks.push({
        type: 'text',
        text: `Attached image could not be sent as native image content: path: ${attachment.path} | name: ${attachment.name}`,
      });
    }
  }

  return blocks.length > 0 ? blocks : message.content;
}

function sortAttachmentsByUserOrder<T extends { order?: number }>(attachments: T[]): T[] {
  return attachments
    .map((attachment, index) => ({ attachment, index }))
    .sort((a, b) => {
      const aOrder = typeof a.attachment.order === 'number' && Number.isFinite(a.attachment.order)
        ? a.attachment.order
        : a.index;
      const bOrder = typeof b.attachment.order === 'number' && Number.isFinite(b.attachment.order)
        ? b.attachment.order
        : b.index;
      if (aOrder !== bOrder) return aOrder - bOrder;
      return a.index - b.index;
    })
    .map((entry) => entry.attachment);
}

async function readAnthropicImageBlock(
  projectId: string,
  path: string,
): Promise<ProxyImageContentBlock | null> {
  try {
    const resp = await fetch(projectFileUrl(projectId, path), { cache: 'no-store' });
    if (!resp.ok) return null;

    const mediaType = supportedAnthropicImageMediaType(
      resp.headers.get('content-type') ?? '',
      path,
    );
    if (!mediaType) return null;

    const bytes = new Uint8Array(await resp.arrayBuffer());
    return {
      type: 'image',
      source: {
        type: 'base64',
        media_type: mediaType,
        data: bytesToBase64(bytes),
      },
    };
  } catch {
    return null;
  }
}

function supportedAnthropicImageMediaType(
  contentType: string,
  path: string,
): 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' | null {
  const normalized = contentType.split(';', 1)[0]?.trim().toLowerCase();
  if (
    normalized === 'image/jpeg' ||
    normalized === 'image/png' ||
    normalized === 'image/gif' ||
    normalized === 'image/webp'
  ) {
    return normalized;
  }
  const lower = path.toLowerCase();
  if (/\.(jpe?g)$/.test(lower)) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  return null;
}

function bytesToBase64(bytes: Uint8Array): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | (bytes[i + 1]! << 8) | bytes[i + 2]!;
    out += alphabet[(n >> 18) & 63];
    out += alphabet[(n >> 12) & 63];
    out += alphabet[(n >> 6) & 63];
    out += alphabet[n & 63];
  }
  if (i < bytes.length) {
    const a = bytes[i]!;
    const b = i + 1 < bytes.length ? bytes[i + 1]! : 0;
    const n = (a << 16) | (b << 8);
    out += alphabet[(n >> 18) & 63];
    out += alphabet[(n >> 12) & 63];
    out += i + 1 < bytes.length ? alphabet[(n >> 6) & 63] : '=';
    out += '=';
  }
  return out;
}

function proxyErrorMessage(data: Record<string, unknown>): string {
  const nested = data.error;
  if (nested && typeof nested === 'object' && 'message' in nested) {
    const message = (nested as { message?: unknown }).message;
    if (typeof message === 'string' && message) return message;
  }
  return String(data.message ?? 'proxy error');
}
