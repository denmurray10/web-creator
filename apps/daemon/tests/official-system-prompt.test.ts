import { describe, expect, it } from 'vitest';

import { OFFICIAL_DESIGNER_PROMPT } from '../src/prompts/official-system.js';

describe('official designer prompt', () => {
  it('documents unique data-od-id values for repeated inspectable HTML elements', () => {
    expect(OFFICIAL_DESIGNER_PROMPT).toContain('data-od-id');
    expect(OFFICIAL_DESIGNER_PROMPT).toContain('kebab-case');
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/h1.*h6|h1.*h2.*h3.*h4.*h5.*h6/s);
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/buttons?|<button>/i);
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/links?|<a>/i);
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/form controls?/i);
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/cards?.*list items?/is);
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/unique within the artifact/i);
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/repeated cards?.*distinct ids/is);
    expect(OFFICIAL_DESIGNER_PROMPT).toContain('feature-card-security');
    expect(OFFICIAL_DESIGNER_PROMPT).toContain('feature-card-speed');
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/feature-card-2|numeric suffix/i);
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/decorative elements|spacers?|dividers?/is);
  });

  it('instructs edits to preserve existing data-od-id anchors', () => {
    // Saved comments, the inspect tool, and manual edit mode all re-resolve
    // elements through `data-od-id`. The prompt has always said to ADD ids to
    // new artifacts; without an explicit PRESERVE rule for edits, an agent
    // can legally rewrite `<h1 data-od-id="hero">` to `<h1>` and orphan every
    // pin on the element.
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/edit\w*[^.]*preserve[^.]*`?data-od-id`?/is);
    expect(OFFICIAL_DESIGNER_PROMPT).toMatch(/(never|do not|don't)[^.]*(remove|strip|drop)[^.]*`?data-od-id`?/i);
  });
});
