import { Input, Select } from '@open-design/components';
import { useEffect, useMemo, useState } from 'react';
import { useI18n, useT } from '../i18n';
import {
  localizePromptTemplateCategory,
  localizePromptTemplateSummary,
} from '../i18n/content';
import {
  fetchPromptTemplateFavorites,
  setPromptTemplateFavorite,
} from '../providers/registry';
import type { PromptTemplateSource, PromptTemplateSummary } from '../types';
import { Icon } from './Icon';

// Favorites are keyed on the template's stable identity so the set survives
// title/summary localization and upstream copy edits.
function favoriteKey(tpl: Pick<PromptTemplateSummary, 'surface' | 'id'>): string {
  return `${tpl.surface}/${tpl.id}`;
}

// Stable, human-readable provider name used by the source filter and the
// thumbnail badge. Anchored on `source.repo` (a small enumerated set) rather
// than `source.author` (dozens of curators). Known upstream repos get a
// brand-aware label; everything else falls back to the repo's last segment.
const PROVIDER_LABELS: Record<string, string> = {
  'heygen-com/hyperframes': 'HyperFrames',
  'YouMind-OpenLab/awesome-seedance-2-prompts': 'Seedance 2',
  'YouMind-OpenLab/awesome-gpt-image-2': 'GPT Image 2',
  'nexu-io/open-design': 'Open Design',
};
function providerLabel(source: PromptTemplateSource): string {
  const known = PROVIDER_LABELS[source.repo];
  if (known) return known;
  const repo = source.repo.split('/').pop() ?? source.repo;
  return repo;
}

interface Props {
  surface: 'image' | 'video';
  templates: PromptTemplateSummary[];
  onPreview: (tpl: PromptTemplateSummary) => void;
}

// Curated prompt-template gallery — one tab per surface (image / video).
// Layout mirrors the Examples tab: a category filter row + a responsive
// card grid that lazy-loads remote thumbnails (the upstream README hosts
// images on CMS / Cloudflare Stream, both public). Each card opens a
// preview modal with the full prompt body and attribution.
export function PromptTemplatesTab({ surface, templates, onPreview }: Props) {
  const { locale, t } = useI18n();
  const [filter, setFilter] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [source, setSource] = useState<string>('All');
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set());
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchPromptTemplateFavorites().then((list) => {
      if (cancelled) return;
      setFavorites(new Set(list.map((fav) => favoriteKey(fav))));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Optimistic star toggle: flip locally, then reconcile with the daemon's
  // post-mutation list (or revert on failure) so rapid toggles stay honest.
  const toggleFavorite = (tpl: PromptTemplateSummary) => {
    const key = favoriteKey(tpl);
    const nextFavorite = !favorites.has(key);
    setFavorites((current) => {
      const next = new Set(current);
      if (nextFavorite) next.add(key);
      else next.delete(key);
      return next;
    });
    void setPromptTemplateFavorite(tpl.surface, tpl.id, nextFavorite).then((list) => {
      if (list === null) {
        setFavorites((current) => {
          const next = new Set(current);
          if (nextFavorite) next.delete(key);
          else next.add(key);
          return next;
        });
        return;
      }
      setFavorites(new Set(list.map((fav) => favoriteKey(fav))));
    });
  };

  const surfaceScoped = useMemo(
    () => templates.filter((tpl) => tpl.surface === surface),
    [templates, surface],
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const tpl of surfaceScoped) set.add(tpl.category || 'General');
    return ['All', ...Array.from(set).sort()];
  }, [surfaceScoped]);

  const sources = useMemo(() => {
    const set = new Set<string>();
    for (const tpl of surfaceScoped) {
      const label = providerLabel(tpl.source);
      if (label) set.add(label);
    }
    return ['All', ...Array.from(set).sort()];
  }, [surfaceScoped]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const matches = surfaceScoped.filter((tpl) => {
      if (favoritesOnly && !favorites.has(favoriteKey(tpl))) {
        return false;
      }
      if (category !== 'All' && (tpl.category || 'General') !== category) {
        return false;
      }
      if (source !== 'All' && providerLabel(tpl.source) !== source) {
        return false;
      }
      if (!q) return true;
      const localized = localizePromptTemplateSummary(locale, tpl);
      return (
        tpl.title.toLowerCase().includes(q)
        || tpl.summary.toLowerCase().includes(q)
        || (tpl.tags ?? []).some((tag) => tag.toLowerCase().includes(q))
        || localized.title.toLowerCase().includes(q)
        || localized.summary.toLowerCase().includes(q)
        || localized.category.toLowerCase().includes(q)
        || (localized.tags ?? []).some((tag) => tag.toLowerCase().includes(q))
        || providerLabel(tpl.source).toLowerCase().includes(q)
      );
    });
    // Favorites float to the front; the catalog's curated order is preserved
    // within each group (stable sort on a boolean rank).
    return matches
      .map((tpl, index) => ({ tpl, index, fav: favorites.has(favoriteKey(tpl)) ? 0 : 1 }))
      .sort((a, b) => (a.fav - b.fav) || (a.index - b.index))
      .map((entry) => entry.tpl);
  }, [surfaceScoped, filter, category, source, locale, favorites, favoritesOnly]);

  if (surfaceScoped.length === 0) {
    return (
      <div className="tab-empty">
        {surface === 'image'
          ? t('promptTemplates.emptyImage')
          : t('promptTemplates.emptyVideo')}
      </div>
    );
  }

  return (
    <div className="tab-panel prompt-templates-panel">
      <div className="tab-panel-toolbar">
        <Input
          className="prompt-templates-toolbar-control"
          placeholder={t('promptTemplates.searchPlaceholder')}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <Select
          className="prompt-templates-toolbar-control"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? t('common.all') : localizePromptTemplateCategory(locale, c)}
            </option>
          ))}
        </Select>
        {sources.length > 2 ? (
          <Select
            className="prompt-templates-toolbar-control"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            aria-label={t('promptTemplates.sourceFilterAria')}
          >
            {sources.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? t('promptTemplates.allSources') : s}
              </option>
            ))}
          </Select>
        ) : null}
        <button
          type="button"
          className={`prompt-templates-fav-filter${favoritesOnly ? ' is-active' : ''}`}
          aria-pressed={favoritesOnly}
          aria-label={t('promptTemplates.favoritesOnly')}
          title={t('promptTemplates.favoritesOnly')}
          data-testid="prompt-templates-favorites-filter"
          onClick={() => setFavoritesOnly((current) => !current)}
        >
          <Icon name="star" size={13} />
          {favorites.size > 0 ? <span>{favorites.size}</span> : null}
        </button>
        <span className="prompt-templates-count">
          {t('promptTemplates.countLabel', { n: filtered.length })}
        </span>
      </div>
      {filtered.length === 0 ? (
        <div className="tab-empty">
          {favoritesOnly && favorites.size === 0
            ? t('promptTemplates.favoritesEmpty')
            : t('promptTemplates.emptyNoMatch')}
        </div>
      ) : (
        <div className="prompt-templates-grid">
          {filtered.map((tpl) => {
            const localized = localizePromptTemplateSummary(locale, tpl);
            return (
              <PromptTemplateCard
                key={tpl.id}
                tpl={localized}
                favorite={favorites.has(favoriteKey(tpl))}
                onToggleFavorite={() => toggleFavorite(tpl)}
                onPreview={() => onPreview(localized)}
              />
            );
          })}
        </div>
      )}
      <div className="prompt-templates-footer">
        {t('promptTemplates.attributionFooter')}
      </div>
    </div>
  );
}

function PromptTemplateCard({
  tpl,
  favorite,
  onToggleFavorite,
  onPreview,
}: {
  tpl: PromptTemplateSummary;
  favorite: boolean;
  onToggleFavorite: () => void;
  onPreview: () => void;
}) {
  const t = useT();
  // Shimmer the thumb slot only while a remote preview is actually in
  // flight; cards without a preview URL show the static fallback icon.
  const [thumbLoaded, setThumbLoaded] = useState(false);
  const provider = providerLabel(tpl.source);
  const isHyperFrames = tpl.source.repo === 'heygen-com/hyperframes';
  const sourceLabel = tpl.source.author
    ? `${tpl.source.author} · ${tpl.source.repo.split('/').pop()}`
    : tpl.source.repo.split('/').pop();
  return (
    // role="button" div instead of <button>: the favorite star nests inside
    // the card surface, and buttons cannot legally contain buttons (same
    // pattern as .comment-side-item).
    <div
      role="button"
      tabIndex={0}
      className="prompt-template-card"
      data-testid="prompt-template-card"
      onClick={onPreview}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onPreview();
      }}
      title={t('promptTemplates.openPreviewTitle')}
    >
      <span
        className={`prompt-template-thumb${tpl.previewImageUrl && !thumbLoaded ? ' is-loading' : ''}`}
      >
        {tpl.previewImageUrl ? (
          <img
            src={tpl.previewImageUrl}
            alt=""
            loading="lazy"
            draggable={false}
            onLoad={() => setThumbLoaded(true)}
            onError={() => setThumbLoaded(true)}
          />
        ) : tpl.surface === 'video' ? (
          <span className="prompt-template-thumb-fallback" aria-hidden>
            <Icon name="play" size={28} />
          </span>
        ) : (
          <span className="prompt-template-thumb-fallback" aria-hidden>
            <Icon name="image" size={28} />
          </span>
        )}
        {provider ? (
          <span
            className={
              `prompt-template-thumb-provider${isHyperFrames ? ' is-hyperframes' : ''}`
            }
          >
            {provider}
          </span>
        ) : null}
        <button
          type="button"
          className={`prompt-template-fav${favorite ? ' is-active' : ''}`}
          aria-pressed={favorite}
          aria-label={favorite
            ? t('promptTemplates.removeFavorite')
            : t('promptTemplates.addFavorite')}
          title={favorite
            ? t('promptTemplates.removeFavorite')
            : t('promptTemplates.addFavorite')}
          data-testid={`prompt-template-fav-${tpl.id}`}
          onClick={(event) => {
            event.stopPropagation();
            onToggleFavorite();
          }}
        >
          <Icon name="star" size={13} />
        </button>
        {tpl.surface === 'video' && tpl.previewVideoUrl ? (
          <span className="prompt-template-thumb-play" aria-hidden>
            ▶
          </span>
        ) : null}
      </span>
      <span className="prompt-template-meta">
        <span className="prompt-template-title">{tpl.title}</span>
        <span className="prompt-template-summary">{tpl.summary}</span>
        <span className="prompt-template-tags">
          <span className="prompt-template-category">{tpl.category}</span>
          {(tpl.tags ?? []).slice(0, 3).map((tag) => (
            <span key={tag} className="prompt-template-tag">
              {tag}
            </span>
          ))}
        </span>
        <span className="prompt-template-source">
          {t('promptTemplates.sourcePrefix')} {sourceLabel}
        </span>
      </span>
    </div>
  );
}
