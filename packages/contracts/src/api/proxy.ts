import type { ReasoningExecutionRequestFields } from './reasoningExecution';

export type ProxyMessageRole = 'system' | 'user' | 'assistant' | 'tool';

export type ProxyMessageContent =
  | string
  | Array<ProxyTextContentBlock | ProxyImageContentBlock>;

export interface ProxyTextContentBlock {
  type: 'text';
  text: string;
}

export interface ProxyImageContentBlock {
  type: 'image';
  source: {
    type: 'base64';
    media_type: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';
    data: string;
  };
}

export interface ProxyMessage {
  role: ProxyMessageRole;
  content: ProxyMessageContent;
}

export type ProxyReasoningEffort = 'minimal' | 'low' | 'medium' | 'high' | 'max';

export interface ProxyStreamRequest extends ReasoningExecutionRequestFields {
  baseUrl: string;
  apiKey: string;
  model: string;
  systemPrompt?: string;
  messages: ProxyMessage[];
  // Caps the upstream completion length. Defaults to 8192 when unset so
  // pre-existing clients keep their old behavior.
  maxTokens?: number;
  // Azure OpenAI only. Defaults at the daemon when omitted.
  apiVersion?: string;
  // Reasoning controls for Anthropic-compatible endpoints that accept them
  // (e.g. z.ai GLM). The daemon forwards each to the upstream ONLY when
  // present, so standard Anthropic / DeepSeek / MiniMax endpoints — which
  // reject unknown fields with a 400 — are unaffected. `thinking: true`
  // becomes the upstream `thinking: { type: 'enabled' }`; `reasoningEffort`
  // maps to `reasoning_effort`; `temperature` is passed through (thinking
  // models typically require 1.0).
  thinking?: boolean;
  reasoningEffort?: ProxyReasoningEffort;
  temperature?: number;
}

export interface ProxyStreamStartPayload {
  model?: string;
}

export interface ProxyStreamDeltaPayload {
  delta: string;
}

export interface ProxyStreamEndPayload {
  code?: number;
}
