import { afterEach, describe, expect, it, vi } from 'vitest';

import { historyWithApiAttachmentContext } from '../../src/api-attachment-context';
import { buildProxyMessages, streamProxyEndpoint } from '../../src/providers/api-proxy';
import type { AppConfig, ChatMessage } from '../../src/types';

describe('buildProxyMessages', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('serializes image attachments as Anthropic image content blocks', async () => {
    const pngBytes = new Uint8Array([137, 80, 78, 71]);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        headers: {
          get: (name: string) => (name.toLowerCase() === 'content-type' ? 'image/png' : null),
        },
        arrayBuffer: async () => pngBytes.buffer,
      }),
    );

    const messages = await buildProxyMessages(
      '/api/proxy/anthropic/stream',
      [
        userMessage('Describe the attached image', [
          { path: 'references/logo.png', name: 'logo.png', kind: 'image', size: 4 },
        ]),
      ],
      { projectId: 'project-1' },
    );

    expect(fetch).toHaveBeenCalledWith(
      '/api/projects/project-1/raw/references/logo.png',
      { cache: 'no-store' },
    );
    expect(messages).toEqual([
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Describe the attached image' },
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: 'image/png',
              data: 'iVBORw==',
            },
          },
        ],
      },
    ]);
  });

  it('serializes Anthropic image blocks in user-visible attachment order', async () => {
    const pngBytes = new Uint8Array([137, 80, 78, 71]);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        headers: {
          get: (name: string) => (name.toLowerCase() === 'content-type' ? 'image/png' : null),
        },
        arrayBuffer: async () => pngBytes.buffer,
      }),
    );

    await buildProxyMessages(
      '/api/proxy/anthropic/stream',
      [
        userMessage('Compare them', [
          { path: 'references/second.png', name: 'second.png', kind: 'image', size: 4, order: 1 },
          { path: 'references/first.png', name: 'first.png', kind: 'image', size: 4, order: 0 },
        ]),
      ],
      { projectId: 'project-1' },
    );

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      '/api/projects/project-1/raw/references/first.png',
      { cache: 'no-store' },
    );
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      '/api/projects/project-1/raw/references/second.png',
      { cache: 'no-store' },
    );
  });

  it('keeps non-Anthropic proxy messages as plain text', async () => {
    vi.stubGlobal('fetch', vi.fn());

    const messages = await buildProxyMessages(
      '/api/proxy/openai/stream',
      [
        userMessage('Describe the attached image', [
          { path: 'references/logo.png', name: 'logo.png', kind: 'image', size: 4 },
        ]),
      ],
      { projectId: 'project-1' },
    );

    expect(fetch).not.toHaveBeenCalled();
    expect(messages).toEqual([
      { role: 'user', content: 'Describe the attached image' },
    ]);
  });

  it('sends Anthropic image content blocks in the proxy request body', async () => {
    const pngBytes = new Uint8Array([137, 80, 78, 71]);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        headers: {
          get: (name: string) => (name.toLowerCase() === 'content-type' ? 'image/png' : null),
        },
        arrayBuffer: async () => pngBytes.buffer,
      })
      .mockResolvedValueOnce({
        ok: true,
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(
              new TextEncoder().encode('event: end\ndata: {}\n\n'),
            );
            controller.close();
          },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    await streamProxyEndpoint(
      '/api/proxy/anthropic/stream',
      {
        apiKey: 'test-api-key',
        baseUrl: 'https://anthropic-compatible.example',
        model: 'vision-model',
      } as any,
      'System prompt',
      [
        userMessage('Describe the attached image', [
          { path: 'references/logo.png', name: 'logo.png', kind: 'image', size: 4 },
        ]),
      ],
      new AbortController().signal,
      {
        onDelta: vi.fn(),
        onDone: vi.fn(),
        onError: vi.fn(),
      },
      { projectId: 'project-1' },
    );

    const proxyInit = fetchMock.mock.calls[1]?.[1] as RequestInit;
    expect(JSON.parse(String(proxyInit.body))).toMatchObject({
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Describe the attached image' },
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'image/png',
                data: 'iVBORw==',
              },
            },
          ],
        },
      ],
      projectId: 'project-1',
    });
  });

  it('keeps a text fallback when a supported Anthropic image cannot be read', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        headers: { get: () => null },
        arrayBuffer: async () => new ArrayBuffer(0),
      }),
    );

    const messages = await buildProxyMessages(
      '/api/proxy/anthropic/stream',
      [
        userMessage('Describe the attached image', [
          { path: 'references/logo.png', name: 'logo.png', kind: 'image', size: 4 },
        ]),
      ],
      { projectId: 'project-1' },
    );

    expect(messages).toEqual([
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Describe the attached image' },
          {
            type: 'text',
            text: 'Attached image could not be sent as native image content: path: references/logo.png | name: logo.png',
          },
        ],
      },
    ]);
  });

  it('does not send preview-unavailable text alongside sketch raster image blocks', async () => {
    const pngBytes = new Uint8Array([137, 80, 78, 71]);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        headers: {
          get: (name: string) => (name.toLowerCase() === 'content-type' ? 'image/png' : null),
        },
        arrayBuffer: async () => pngBytes.buffer,
      }),
    );

    const history = await historyWithApiAttachmentContext(
      [
        userMessage('Describe this image', [
          { path: 'sketch-hero.png', name: 'sketch-hero.png', kind: 'image', size: 4 },
        ]),
      ],
      'msg-1',
      'project-1',
      [
        {
          name: 'sketch-hero.png',
          path: 'sketch-hero.png',
          type: 'file',
          size: 4,
          mtime: 123,
          kind: 'sketch',
          mime: 'image/png',
        },
      ],
      { omitNativeImageAttachments: true },
    );

    const messages = await buildProxyMessages(
      '/api/proxy/anthropic/stream',
      history,
      { projectId: 'project-1' },
    );

    expect(JSON.stringify(messages)).not.toContain('Content preview unavailable');
    expect(messages).toEqual([
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Describe this image' },
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: 'image/png',
              data: 'iVBORw==',
            },
          },
        ],
      },
    ]);
  });
});

describe('streamProxyEndpoint reasoning gating', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function captureProxyBody(): Record<string, unknown>[] {
    const bodies: Record<string, unknown>[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_endpoint: string, init: { body: string }) => {
        bodies.push(JSON.parse(init.body));
        let sent = false;
        return {
          ok: true,
          body: {
            getReader: () => ({
              read: async () =>
                sent
                  ? { done: true, value: undefined }
                  : ((sent = true),
                    {
                      done: false,
                      value: new TextEncoder().encode('event: end\ndata: {}\n\n'),
                    }),
            }),
          },
        };
      }),
    );
    return bodies;
  }

  async function postedBody(
    endpoint: string,
    cfg: Partial<AppConfig>,
  ): Promise<Record<string, unknown>> {
    const bodies = captureProxyBody();
    await streamProxyEndpoint(
      endpoint,
      { apiKey: 'k', baseUrl: '', model: 'glm-5.2', ...cfg } as AppConfig,
      'system',
      [{ id: 'm', role: 'user', content: 'hi', createdAt: 1 }],
      new AbortController().signal,
      { onDelta() {}, onDone() {}, onError() {} },
    );
    return bodies[0]!;
  }

  it('sends thinking + reasoning_effort + temperature for a custom Anthropic endpoint at max', async () => {
    const body = await postedBody('/api/proxy/anthropic/stream', {
      baseUrl: 'https://api.z.ai/api/anthropic',
      reasoningEffort: 'max',
    });
    expect(body.thinking).toBe(true);
    expect(body.reasoningEffort).toBe('max');
    expect(body.temperature).toBe(1);
  });

  it('sends thinking but no reasoning_effort at default', async () => {
    const body = await postedBody('/api/proxy/anthropic/stream', {
      baseUrl: 'https://api.z.ai/api/anthropic',
      reasoningEffort: 'default',
    });
    expect(body.thinking).toBe(true);
    expect(body).not.toHaveProperty('reasoningEffort');
    expect(body.temperature).toBe(1);
  });

  it('omits reasoning fields when off', async () => {
    const body = await postedBody('/api/proxy/anthropic/stream', {
      baseUrl: 'https://api.z.ai/api/anthropic',
      reasoningEffort: 'off',
    });
    expect(body).not.toHaveProperty('thinking');
    expect(body).not.toHaveProperty('reasoningEffort');
  });

  it('never sends reasoning fields to real Anthropic, even at max', async () => {
    const body = await postedBody('/api/proxy/anthropic/stream', {
      baseUrl: 'https://api.anthropic.com',
      reasoningEffort: 'max',
    });
    expect(body).not.toHaveProperty('thinking');
    expect(body).not.toHaveProperty('reasoningEffort');
  });

  it('never sends reasoning fields on a non-Anthropic endpoint', async () => {
    const body = await postedBody('/api/proxy/openai/stream', {
      baseUrl: 'https://api.z.ai/v1',
      reasoningEffort: 'max',
    });
    expect(body).not.toHaveProperty('thinking');
    expect(body).not.toHaveProperty('reasoningEffort');
  });
});

describe('streamProxyEndpoint vision-model routing', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  // Mocks both the image read (GET /api/projects/.../raw/...) and the proxy
  // POST; returns the captured proxy body.
  function captureProxyBody(): Record<string, unknown>[] {
    const bodies: Record<string, unknown>[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init: { body?: string }) => {
        if (String(url).startsWith('/api/proxy/')) {
          bodies.push(JSON.parse(init!.body!));
          let sent = false;
          return {
            ok: true,
            body: {
              getReader: () => ({
                read: async () =>
                  sent
                    ? { done: true, value: undefined }
                    : ((sent = true),
                      {
                        done: false,
                        value: new TextEncoder().encode('event: end\ndata: {}\n\n'),
                      }),
              }),
            },
          };
        }
        // image read
        return {
          ok: true,
          headers: {
            get: (n: string) =>
              n.toLowerCase() === 'content-type' ? 'image/png' : null,
          },
          arrayBuffer: async () => new Uint8Array([137, 80, 78, 71]).buffer,
        };
      }),
    );
    return bodies;
  }

  const withImage: ChatMessage = {
    id: 'm',
    role: 'user',
    content: 'look at this reference',
    createdAt: 1,
    attachments: [{ path: 'ref.png', name: 'ref.png', kind: 'image', size: 4 }],
  };
  const textOnly: ChatMessage = { id: 'm', role: 'user', content: 'hi', createdAt: 1 };

  async function postedBody(cfg: Partial<AppConfig>, history: ChatMessage[]) {
    const bodies = captureProxyBody();
    await streamProxyEndpoint(
      '/api/proxy/anthropic/stream',
      { apiKey: 'k', baseUrl: 'https://api.z.ai/api/anthropic', model: 'glm-5.2', ...cfg } as AppConfig,
      'system',
      history,
      new AbortController().signal,
      { onDelta() {}, onDone() {}, onError() {} },
      { projectId: 'p1' },
    );
    return bodies[0]!;
  }

  it('routes an image-bearing request to the vision model', async () => {
    const body = await postedBody({ visionModel: 'glm-4.6v' }, [withImage]);
    expect(body.model).toBe('glm-4.6v');
  });

  it('keeps a text-only request on the chat model even when a vision model is set', async () => {
    const body = await postedBody({ visionModel: 'glm-4.6v' }, [textOnly]);
    expect(body.model).toBe('glm-5.2');
  });

  it('uses the chat model for images when no vision model is configured', async () => {
    const body = await postedBody({}, [withImage]);
    expect(body.model).toBe('glm-5.2');
  });

  it('does not split on real Anthropic (its chat model is already multimodal)', async () => {
    const body = await postedBody(
      { baseUrl: 'https://api.anthropic.com', visionModel: 'claude-vision' },
      [withImage],
    );
    expect(body.model).toBe('glm-5.2');
  });

  it('suppresses reasoning fields on a vision request', async () => {
    const body = await postedBody(
      { visionModel: 'glm-4.6v', reasoningEffort: 'max' },
      [withImage],
    );
    expect(body.model).toBe('glm-4.6v');
    expect(body).not.toHaveProperty('thinking');
    expect(body).not.toHaveProperty('reasoningEffort');
  });
});

function userMessage(
  content: string,
  attachments: NonNullable<ChatMessage['attachments']>,
): ChatMessage {
  return {
    id: 'msg-1',
    role: 'user',
    content,
    createdAt: 1,
    attachments,
  };
}
