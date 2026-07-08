// Red spec for the BYOK guided-pipeline gap (craft half): API-mode prompt
// composition had no slot for craft references, so scenario projects lost
// section-patterns / ui-atoms / anti-ai-slop in API runs even after the
// web learned to fetch them. `craftBody` mirrors the daemon composer's
// "## Active craft references" section.

import { describe, expect, it } from 'vitest';

import { composeSystemPrompt } from '../src/prompts/system.js';

describe('composeSystemPrompt craft references', () => {
  it('splices the craft body with its section label', () => {
    const prompt = composeSystemPrompt({
      craftBody: '### section-patterns\n\nSample, do not invent.',
      craftSections: ['section-patterns', 'ui-atoms'],
    });
    expect(prompt).toContain('## Active craft references — section-patterns, ui-atoms');
    expect(prompt).toContain('Sample, do not invent.');
    // The framing must say craft applies on top of any design system.
    expect(prompt).toContain('universal');
  });

  it('omits the section when no craft body is supplied', () => {
    expect(composeSystemPrompt({})).not.toContain('## Active craft references');
    expect(composeSystemPrompt({ craftBody: '   ' })).not.toContain('## Active craft references');
  });

  it('keeps the plugin block and craft body independent', () => {
    const prompt = composeSystemPrompt({
      pluginBlock: '\n\n## Active plugin\n\nThe user applied plugin **AI Web Designer**.',
      craftBody: '### ui-atoms\n\nOne button family.',
    });
    expect(prompt).toContain('## Active plugin');
    expect(prompt).toContain('One button family.');
  });
});
