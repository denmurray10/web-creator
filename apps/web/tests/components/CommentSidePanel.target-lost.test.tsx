// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CommentSidePanel } from '../../src/components/FileViewer';
import type { PreviewComment } from '../../src/types';

// When an agent edit removes a pinned element, the overlay pin cannot render
// (liveSnapshotForComment returns null and the overlay filters it out). The
// side panel is the only surface left that still lists the comment, so it
// must say WHY the pin is gone instead of letting the annotation silently
// lose its marker.
function comment(patch: Partial<PreviewComment>): PreviewComment {
  return {
    id: 'c1',
    projectId: 'project-1',
    conversationId: 'conversation-1',
    filePath: 'index.html',
    elementId: 'hero-title',
    selector: '[data-od-id="hero-title"]',
    label: 'h1.hero-title',
    text: 'Current title',
    position: { x: 1, y: 2, width: 3, height: 4 },
    htmlHint: '<h1 data-od-id="hero-title">',
    note: 'Make it shorter',
    status: 'open',
    createdAt: 1,
    updatedAt: 1,
    ...patch,
  } as PreviewComment;
}

function renderPanel(comments: PreviewComment[], lostTargetIds: Set<string>) {
  render(
    <CommentSidePanel
      comments={comments}
      selectedIds={new Set()}
      activeCommentId={null}
      collapsed={false}
      onCollapsedChange={() => undefined}
      onToggleSelect={() => undefined}
      onSelectAll={() => undefined}
      onClearSelection={() => undefined}
      onReply={() => undefined}
      onSendSelected={() => undefined}
      sending={false}
      lostTargetIds={lostTargetIds}
      t={((key: string) => key) as never}
    />,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('CommentSidePanel target-lost indicator', () => {
  it('marks comments whose pinned element no longer exists in the artifact', () => {
    renderPanel([comment({}), comment({ id: 'c2', elementId: 'removed-id' })], new Set(['c2']));
    const indicators = screen.getAllByTestId('comment-side-target-lost');
    expect(indicators).toHaveLength(1);
    const row = indicators[0]!.closest('[data-comment-id]');
    expect(row?.getAttribute('data-comment-id')).toBe('c2');
  });

  it('renders no indicator while every pin still resolves', () => {
    renderPanel([comment({})], new Set());
    expect(screen.queryByTestId('comment-side-target-lost')).toBeNull();
  });
});
