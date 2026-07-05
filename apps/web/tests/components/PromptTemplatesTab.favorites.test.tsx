// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PromptTemplatesTab } from '../../src/components/PromptTemplatesTab';
import { I18nProvider } from '../../src/i18n';
import type { PromptTemplateSummary } from '../../src/types';

function template(patch: Partial<PromptTemplateSummary>): PromptTemplateSummary {
  return {
    id: 'tpl-a',
    surface: 'image',
    title: 'Template A',
    summary: 'A summary',
    category: 'Editorial',
    tags: [],
    source: { repo: 'nexu-io/open-design', license: 'MIT' },
    ...patch,
  } as PromptTemplateSummary;
}

const TEMPLATES = [
  template({ id: 'tpl-a', title: 'Template A' }),
  template({ id: 'tpl-b', title: 'Template B' }),
];

function stubFetch(initialFavorites: Array<{ surface: string; id: string }>) {
  let favorites = [...initialFavorites];
  const calls: Array<{ method: string; url: string }> = [];
  vi.stubGlobal('fetch', vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    const href = String(url);
    const method = init?.method ?? 'GET';
    calls.push({ method, url: href });
    if (href === '/api/prompt-templates/favorites') {
      return new Response(JSON.stringify({ favorites }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    const mutation = href.match(
      /^\/api\/prompt-templates\/(image|video)\/([^/]+)\/favorite$/,
    );
    if (mutation) {
      const fav = { surface: mutation[1]!, id: decodeURIComponent(mutation[2]!) };
      if (method === 'PUT') {
        if (!favorites.some((entry) => entry.surface === fav.surface && entry.id === fav.id)) {
          favorites = [...favorites, fav];
        }
      } else if (method === 'DELETE') {
        favorites = favorites.filter(
          (entry) => !(entry.surface === fav.surface && entry.id === fav.id),
        );
      }
      return new Response(JSON.stringify({ favorites }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  }));
  return calls;
}

function renderTab() {
  render(
    <I18nProvider initial="en">
      <PromptTemplatesTab surface="image" templates={TEMPLATES} onPreview={() => undefined} />
    </I18nProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('PromptTemplatesTab favorites', () => {
  it('stars a card through the daemon favorite route and floats it first', async () => {
    const calls = stubFetch([]);
    renderTab();

    const star = await screen.findByTestId('prompt-template-fav-tpl-b');
    expect(star.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(star);

    await waitFor(() => {
      expect(calls.some(
        (call) => call.method === 'PUT' && call.url === '/api/prompt-templates/image/tpl-b/favorite',
      )).toBe(true);
    });
    await waitFor(() => {
      expect(
        screen.getByTestId('prompt-template-fav-tpl-b').getAttribute('aria-pressed'),
      ).toBe('true');
    });
    // Favorites-first ordering: tpl-b now leads the grid.
    const cards = screen.getAllByTestId('prompt-template-card');
    expect(cards[0]!.textContent).toContain('Template B');
  });

  it('unstars through DELETE and honors the favorites-only filter', async () => {
    const calls = stubFetch([{ surface: 'image', id: 'tpl-a' }]);
    renderTab();

    await waitFor(() => {
      expect(
        screen.getByTestId('prompt-template-fav-tpl-a').getAttribute('aria-pressed'),
      ).toBe('true');
    });

    fireEvent.click(screen.getByTestId('prompt-templates-favorites-filter'));
    expect(screen.getAllByTestId('prompt-template-card')).toHaveLength(1);
    expect(screen.getByText('Template A')).toBeTruthy();

    fireEvent.click(screen.getByTestId('prompt-template-fav-tpl-a'));
    await waitFor(() => {
      expect(calls.some(
        (call) => call.method === 'DELETE' && call.url === '/api/prompt-templates/image/tpl-a/favorite',
      )).toBe(true);
    });
    // Still filtered to favorites, which is now empty → empty state copy.
    await waitFor(() => {
      expect(screen.queryAllByTestId('prompt-template-card')).toHaveLength(0);
    });
  });
});
