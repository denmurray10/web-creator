// Red spec for the BYOK guided-pipeline gap (web half): a project created
// through a scenario records `appliedPluginSnapshotId`, but API-mode prompt
// composition never fetched the scenario's prompt context, so the guided
// gates/craft never reached the model. `fetchAppliedPluginPromptContext`
// pulls `/api/applied-plugins/:snapshotId/canon` and normalizes it for
// `composeSystemPrompt` (pluginBlock + skill body + craft body).

import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchAppliedPluginPromptContext } from '../../src/runtime/plugin-prompt';

const CANON = {
  snapshotId: 'snap-1',
  pluginId: 'od-website-designer',
  block: '\n\n## Active plugin\n\nThe user applied plugin **AI Web Designer**.',
  skill: { name: 'AI Web Designer', body: '# AI Web Designer\n\n## Gate 1: Brief' },
  craftSections: ['section-patterns', 'ui-atoms'],
  craftBody: '### section-patterns\n\nSample, do not invent.',
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('fetchAppliedPluginPromptContext', () => {
  it('fetches the canon endpoint and returns block, skill, and craft', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => CANON });
    vi.stubGlobal('fetch', fetchMock);

    const ctx = await fetchAppliedPluginPromptContext('snap-1');
    expect(fetchMock).toHaveBeenCalledWith('/api/applied-plugins/snap-1/canon');
    expect(ctx?.block).toContain('## Active plugin');
    expect(ctx?.skillName).toBe('AI Web Designer');
    expect(ctx?.skillBody).toContain('Gate 1: Brief');
    expect(ctx?.craftBody).toContain('Sample, do not invent.');
    expect(ctx?.craftSections).toEqual(['section-patterns', 'ui-atoms']);
  });

  it('tolerates an older daemon that only returns the block', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ snapshotId: 's', pluginId: 'p', block: '## Active plugin' }),
      }),
    );
    const ctx = await fetchAppliedPluginPromptContext('s');
    expect(ctx?.block).toBe('## Active plugin');
    expect(ctx?.skillBody).toBeNull();
    expect(ctx?.craftBody).toBeNull();
    expect(ctx?.craftSections).toEqual([]);
  });

  it('returns null on HTTP failure and on network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    expect(await fetchAppliedPluginPromptContext('gone')).toBeNull();

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    expect(await fetchAppliedPluginPromptContext('down')).toBeNull();
  });

  it('escapes the snapshot id in the URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => CANON });
    vi.stubGlobal('fetch', fetchMock);
    await fetchAppliedPluginPromptContext('a/b c');
    expect(fetchMock).toHaveBeenCalledWith('/api/applied-plugins/a%2Fb%20c/canon');
  });
});
