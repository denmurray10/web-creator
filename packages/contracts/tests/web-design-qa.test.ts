import { describe, expect, it } from 'vitest';
import '../src/api/web-design-qa.js';
import type { PlaywrightQaReport, VisionCritiqueReport } from '../src/api/web-design-qa.js';

describe('web design QA contracts', () => {
  it('keeps deterministic and subjective findings separate', () => {
    const qa: PlaywrightQaReport = { version: 1, conceptId: 'concept-a', status: 'passed', generatedAt: '2026-07-03T10:00:00.000Z', viewports: [], findings: [] };
    const vision: VisionCritiqueReport = { version: 1, conceptId: 'concept-a', status: 'skipped', generatedAt: '2026-07-03T10:00:00.000Z', reason: 'No configured vision credentials', scores: {}, findings: [] };
    expect(qa.status).toBe('passed');
    expect(vision.status).toBe('skipped');
  });
});
