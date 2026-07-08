// Applied-plugin prompt context for API/BYOK-mode runs.
//
// Daemon runs fold an applied plugin snapshot (scenario SKILL.md, craft
// sections, plugin block) into the system prompt server-side. API-mode
// runs compose their prompt in the web instead — without this fetch, a
// scenario-gated project (od-website-designer et al.) ran as a plain
// design chat: no gates, no craft, no plugin inputs. The daemon exposes
// the same resolution at `/api/applied-plugins/:snapshotId/canon`; this
// module fetches and normalizes it for `composeSystemPrompt`.

export interface AppliedPluginPromptContext {
  /** `## Active plugin` / inputs / atoms block, spliced verbatim. */
  block: string | null;
  /** Plugin-local SKILL.md (the scenario's gates/workflow). */
  skillName: string | null;
  skillBody: string | null;
  /** Assembled craft markdown + the slugs that resolved. */
  craftBody: string | null;
  craftSections: string[];
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

/**
 * Fetch the prompt context for an applied plugin snapshot. Best-effort:
 * returns null when the daemon is unreachable or the snapshot is gone —
 * callers compose the prompt without the plugin context rather than
 * failing the turn. Tolerates older daemons that only return `block`.
 */
export async function fetchAppliedPluginPromptContext(
  snapshotId: string,
): Promise<AppliedPluginPromptContext | null> {
  try {
    const resp = await fetch(`/api/applied-plugins/${encodeURIComponent(snapshotId)}/canon`);
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      block?: unknown;
      skill?: { name?: unknown; body?: unknown } | null;
      craftBody?: unknown;
      craftSections?: unknown;
    };
    return {
      block: asString(json.block),
      skillName: asString(json.skill?.name),
      skillBody: asString(json.skill?.body),
      craftBody: asString(json.craftBody),
      craftSections: Array.isArray(json.craftSections)
        ? json.craftSections.filter((s): s is string => typeof s === 'string')
        : [],
    };
  } catch {
    return null;
  }
}
