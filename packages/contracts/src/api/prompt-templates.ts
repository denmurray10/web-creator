// Prompt-template gallery user state. Favorites are keyed on the template's
// stable identity — `surface` + `id` (the id is filename-derived and
// validated to match, so it survives title edits and re-imports; see
// apps/daemon/src/prompt-templates.ts).

export type PromptTemplateFavoriteSurface = 'image' | 'video';

export interface PromptTemplateFavorite {
  surface: PromptTemplateFavoriteSurface;
  id: string;
}

/** Response shape for GET /api/prompt-templates/favorites and the
 *  PUT/DELETE /api/prompt-templates/:surface/:id/favorite mutations —
 *  every call returns the full post-mutation favorites list so callers
 *  never have to reconcile deltas. */
export interface PromptTemplateFavoritesResponse {
  favorites: PromptTemplateFavorite[];
}
