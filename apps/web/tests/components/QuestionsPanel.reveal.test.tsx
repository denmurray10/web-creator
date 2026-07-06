// @vitest-environment jsdom
//
// RENAMED → QuestionsPanel.paging.test.tsx
//
// The Questions panel no longer reveals a stacked list one field at a time; it
// now pages through one question at a time (Typeform-style). The behavioural
// coverage moved to `QuestionsPanel.paging.test.tsx`. This file is a passing
// placeholder kept only because it could not be deleted in the same change;
// remove it with:
//
//   git rm apps/web/tests/components/QuestionsPanel.reveal.test.tsx
//
import { describe, expect, it } from 'vitest';

describe('QuestionsPanel reveal (moved)', () => {
  it('has moved to QuestionsPanel.paging.test.tsx', () => {
    expect(true).toBe(true);
  });
});
