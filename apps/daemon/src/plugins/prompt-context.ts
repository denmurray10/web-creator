// Snapshot → prompt-context resolution for API/BYOK-mode runs.
//
// Daemon-run prompt composition already folds an applied plugin snapshot
// into the system prompt (plugin-local SKILL.md override + snapshot craft
// merged into the craft loader — see the snapshot branch in
// `composeDaemonSystemPrompt`). API-mode runs compose their prompt in the
// web instead, so the daemon exposes the same resolution over
// `/api/applied-plugins/:snapshotId/canon`; this module is that shared
// resolution. Keeping it next to `local-skill.ts`/`context-craft.ts`
// means both run modes read the plugin skill and craft through one path
// instead of the web growing a parallel (drifting) implementation.

import type { InstalledPluginRecord } from '@open-design/contracts';
import { loadPluginLocalSkill } from './local-skill.js';
import { loadCraftSections } from '../craft.js';

export interface SnapshotPromptContext {
  /** Plugin-local SKILL.md (gates/workflow body), when the plugin ships one. */
  skill: { name: string; body: string } | null;
  /** Craft slugs that actually resolved to `craft/<slug>.md` files. */
  craftSections: string[];
  /** Concatenated craft markdown ready to splice into the system prompt. */
  craftBody: string | null;
}

export async function resolveSnapshotPromptContext(opts: {
  plugin: InstalledPluginRecord | null;
  craftRequires: string[];
  craftDir: string;
}): Promise<SnapshotPromptContext> {
  let skill: SnapshotPromptContext['skill'] = null;
  if (opts.plugin) {
    try {
      const local = await loadPluginLocalSkill(opts.plugin);
      if (local) skill = { name: local.name, body: local.body };
    } catch {
      // Missing/unreadable SKILL.md must not fail the whole context —
      // the block + craft are still worth returning.
    }
  }

  const { body, sections } = await loadCraftSections(opts.craftDir, opts.craftRequires);
  return {
    skill,
    craftSections: sections,
    craftBody: body.trim().length > 0 ? body : null,
  };
}
