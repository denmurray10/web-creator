// Red spec for the BYOK guided-pipeline gap: a project created through a
// scenario (od-website-designer) records an applied-plugin snapshot, but
// API-mode runs compose their system prompt in the web and had no way to
// fetch the scenario's SKILL.md body or craft sections — so the guided
// gates never reached the model and a complete brief went straight to
// build. `resolveSnapshotPromptContext` is the daemon-side resolution the
// extended `/api/applied-plugins/:snapshotId/canon` endpoint returns to
// the web: the plugin-local skill body plus the snapshot's assembled
// craft, using the same loaders daemon-run prompt composition uses.

import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { InstalledPluginRecord, PluginManifest } from '@open-design/contracts';
import { resolveSnapshotPromptContext } from '../src/plugins/prompt-context.js';

let root: string;
let pluginDir: string;
let craftDir: string;

function manifest(): PluginManifest {
  return {
    name: 'od-website-designer',
    title: 'AI Web Designer',
    version: '0.1.0',
    description: 'Gated website creation scenario.',
    od: {
      kind: 'scenario',
      taskKind: 'new-generation',
      useCase: { query: 'Design and build a website for {{siteGoal}}.' },
      context: {
        craft: ['section-patterns'],
        skills: [{ path: './SKILL.md' }],
      },
      capabilities: ['prompt:inject'],
    },
  };
}

function pluginRecord(): InstalledPluginRecord {
  return {
    id: 'od-website-designer',
    title: 'AI Web Designer',
    version: '0.1.0',
    sourceKind: 'local',
    source: pluginDir,
    sourceMarketplaceId: undefined,
    pinnedRef: undefined,
    sourceDigest: undefined,
    trust: 'trusted',
    capabilitiesGranted: ['prompt:inject'],
    fsPath: pluginDir,
    installedAt: 0,
    updatedAt: 0,
    manifest: manifest(),
  };
}

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'od-prompt-context-'));
  pluginDir = path.join(root, 'plugin');
  craftDir = path.join(root, 'craft');
  await mkdir(pluginDir, { recursive: true });
  await mkdir(craftDir, { recursive: true });
  await writeFile(
    path.join(pluginDir, 'SKILL.md'),
    '---\nname: od-website-designer\n---\n\n# AI Web Designer\n\n## Gate 1: Brief\n\nAsk a concise question form.\n',
    'utf8',
  );
  await writeFile(
    path.join(craftDir, 'section-patterns.md'),
    '# Section pattern library\n\nSample, do not invent.\n',
    'utf8',
  );
});

afterAll(async () => {
  if (root) await rm(root, { recursive: true, force: true });
});

describe('resolveSnapshotPromptContext', () => {
  it('returns the plugin-local skill body and assembled craft for the snapshot', async () => {
    const ctx = await resolveSnapshotPromptContext({
      plugin: pluginRecord(),
      craftRequires: ['section-patterns'],
      craftDir,
    });
    expect(ctx.skill?.name).toBe('AI Web Designer');
    expect(ctx.skill?.body).toContain('Gate 1: Brief');
    expect(ctx.craftSections).toEqual(['section-patterns']);
    expect(ctx.craftBody).toContain('Section pattern library');
  });

  it('degrades gracefully: no plugin record → null skill, craft still resolves', async () => {
    const ctx = await resolveSnapshotPromptContext({
      plugin: null,
      craftRequires: ['section-patterns'],
      craftDir,
    });
    expect(ctx.skill).toBeNull();
    expect(ctx.craftBody).toContain('Section pattern library');
  });

  it('degrades gracefully: unknown craft slugs → null craft, skill still resolves', async () => {
    const ctx = await resolveSnapshotPromptContext({
      plugin: pluginRecord(),
      craftRequires: ['not-a-real-slug'],
      craftDir,
    });
    expect(ctx.skill?.body).toContain('Gate 1: Brief');
    expect(ctx.craftSections).toEqual([]);
    expect(ctx.craftBody).toBeNull();
  });
});
