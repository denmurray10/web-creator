import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  PromptTemplateFavorite,
  PromptTemplateFavoriteSurface,
} from '@open-design/contracts';

// User-level favorites for the prompt-template gallery. One small JSON file
// under the daemon data root; reads tolerate a missing or corrupted file
// (empty default), writes are atomic (tmp + rename) and serialized per data
// dir — the same durability pattern as mcp-config.ts.

const FAVORITES_FILE = 'prompt-template-favorites.json';

function favoritesFile(dataDir: string): string {
  return path.join(dataDir, FAVORITES_FILE);
}

function isSurface(value: unknown): value is PromptTemplateFavoriteSurface {
  return value === 'image' || value === 'video';
}

// Template ids are filename-derived (see prompt-templates.ts), so a
// conservative filename charset is the right sanitizer here.
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

export function isValidPromptTemplateFavorite(
  value: unknown,
): value is PromptTemplateFavorite {
  if (!value || typeof value !== 'object') return false;
  const fav = value as { surface?: unknown; id?: unknown };
  return isSurface(fav.surface) && typeof fav.id === 'string' && SAFE_ID.test(fav.id);
}

function favoriteKey(fav: PromptTemplateFavorite): string {
  return `${fav.surface}/${fav.id}`;
}

function sanitizeFavorites(parsed: unknown): PromptTemplateFavorite[] {
  const list = (parsed as { favorites?: unknown })?.favorites;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: PromptTemplateFavorite[] = [];
  for (const entry of list) {
    if (!isValidPromptTemplateFavorite(entry)) continue;
    const key = favoriteKey(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ surface: entry.surface, id: entry.id });
  }
  return out;
}

export async function readPromptTemplateFavorites(
  dataDir: string,
): Promise<PromptTemplateFavorite[]> {
  try {
    const raw = await readFile(favoritesFile(dataDir), 'utf8');
    return sanitizeFavorites(JSON.parse(raw));
  } catch (err: unknown) {
    const e = err as { code?: string; name?: string; message?: string };
    if (e.code === 'ENOENT') return [];
    if (e.name === 'SyntaxError') {
      console.error(
        '[prompt-template-favorites] Corrupted JSON, returning empty:',
        e.message,
      );
      return [];
    }
    throw err;
  }
}

const writeLocks = new Map<string, Promise<unknown>>();

async function mutateFavorites(
  dataDir: string,
  mutate: (current: PromptTemplateFavorite[]) => PromptTemplateFavorite[],
): Promise<PromptTemplateFavorite[]> {
  const prev = writeLocks.get(dataDir) ?? Promise.resolve();
  const task = prev.catch(() => {}).then(async () => {
    const current = await readPromptTemplateFavorites(dataDir);
    const next = mutate(current);
    const file = favoritesFile(dataDir);
    await mkdir(path.dirname(file), { recursive: true });
    const tmp = file + '.' + randomBytes(4).toString('hex') + '.tmp';
    await writeFile(tmp, JSON.stringify({ favorites: next }, null, 2), 'utf8');
    await rename(tmp, file);
    return next;
  });
  writeLocks.set(dataDir, task);
  try {
    return (await task) as PromptTemplateFavorite[];
  } finally {
    if (writeLocks.get(dataDir) === task) writeLocks.delete(dataDir);
  }
}

export async function addPromptTemplateFavorite(
  dataDir: string,
  fav: PromptTemplateFavorite,
): Promise<PromptTemplateFavorite[]> {
  return mutateFavorites(dataDir, (current) => {
    if (current.some((entry) => favoriteKey(entry) === favoriteKey(fav))) {
      return current;
    }
    return [...current, { surface: fav.surface, id: fav.id }];
  });
}

export async function removePromptTemplateFavorite(
  dataDir: string,
  fav: PromptTemplateFavorite,
): Promise<PromptTemplateFavorite[]> {
  return mutateFavorites(dataDir, (current) =>
    current.filter((entry) => favoriteKey(entry) !== favoriteKey(fav)),
  );
}
