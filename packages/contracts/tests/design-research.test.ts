import { describe, expect, it } from 'vitest';
import '../src/api/design-research.js';
import type { DesignReference, ReferenceBoard } from '../src/api/design-research.js';

describe('design research contracts', () => {
  it('represents user evidence above discovered evidence', () => {
    const refs: DesignReference[] = [
      { id: 'web', kind: 'url', priority: 4, provider: 'web', url: 'https://example.com', title: 'Web', relevance: 0.8, usefulness: 0.7, observations: {}, transferableMoves: [], avoidCopying: [] },
      { id: 'user', kind: 'upload', priority: 1, provider: 'user', filePath: 'research/uploads/user.png', title: 'User', relevance: 1, usefulness: 1, observations: {}, transferableMoves: [], avoidCopying: [] },
    ];
    const board: ReferenceBoard = { version: 1, projectId: 'p1', formId: 'website-discovery', jobId: 'j1', status: 'complete', query: 'portfolio', refinements: [], providerErrors: [], references: refs, updatedAt: '2026-07-03T10:00:00.000Z' };
    expect(board.references.map((ref) => ref.priority)).toEqual([4, 1]);
  });
});
