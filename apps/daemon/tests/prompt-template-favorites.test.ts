import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  addPromptTemplateFavorite,
  isValidPromptTemplateFavorite,
  readPromptTemplateFavorites,
  removePromptTemplateFavorite,
} from '../src/prompt-template-favorites.js';

let dataDir: string;

beforeEach(async () => {
  dataDir = await mkdtemp(path.join(os.tmpdir(), 'od-fav-test-'));
});

afterEach(async () => {
  await rm(dataDir, { recursive: true, force: true });
});

describe('prompt template favorites store', () => {
  it('returns an empty list when the file does not exist', async () => {
    expect(await readPromptTemplateFavorites(dataDir)).toEqual([]);
  });

  it('round-trips add / read / remove keyed on surface + id', async () => {
    await addPromptTemplateFavorite(dataDir, { surface: 'image', id: 'still-life' });
    await addPromptTemplateFavorite(dataDir, { surface: 'video', id: 'pan-shot' });
    expect(await readPromptTemplateFavorites(dataDir)).toEqual([
      { surface: 'image', id: 'still-life' },
      { surface: 'video', id: 'pan-shot' },
    ]);

    // Same id on the other surface is a distinct favorite.
    await addPromptTemplateFavorite(dataDir, { surface: 'video', id: 'still-life' });
    expect(await readPromptTemplateFavorites(dataDir)).toHaveLength(3);

    const afterRemove = await removePromptTemplateFavorite(dataDir, {
      surface: 'image',
      id: 'still-life',
    });
    expect(afterRemove).toEqual([
      { surface: 'video', id: 'pan-shot' },
      { surface: 'video', id: 'still-life' },
    ]);
  });

  it('is idempotent for duplicate adds and unknown removes', async () => {
    await addPromptTemplateFavorite(dataDir, { surface: 'image', id: 'still-life' });
    const afterDuplicate = await addPromptTemplateFavorite(dataDir, {
      surface: 'image',
      id: 'still-life',
    });
    expect(afterDuplicate).toHaveLength(1);

    const afterUnknownRemove = await removePromptTemplateFavorite(dataDir, {
      surface: 'video',
      id: 'not-there',
    });
    expect(afterUnknownRemove).toHaveLength(1);
  });

  it('tolerates a corrupted favorites file by starting empty', async () => {
    await writeFile(
      path.join(dataDir, 'prompt-template-favorites.json'),
      '{not json',
      'utf8',
    );
    expect(await readPromptTemplateFavorites(dataDir)).toEqual([]);
    // A mutation after corruption rewrites a clean file.
    await addPromptTemplateFavorite(dataDir, { surface: 'image', id: 'fresh' });
    const raw = await readFile(
      path.join(dataDir, 'prompt-template-favorites.json'),
      'utf8',
    );
    expect(JSON.parse(raw)).toEqual({ favorites: [{ surface: 'image', id: 'fresh' }] });
  });

  it('drops malformed and duplicate entries when reading', async () => {
    await writeFile(
      path.join(dataDir, 'prompt-template-favorites.json'),
      JSON.stringify({
        favorites: [
          { surface: 'image', id: 'keep-me' },
          { surface: 'image', id: 'keep-me' },
          { surface: 'gif', id: 'wrong-surface' },
          { surface: 'video', id: '../path-escape' },
          { surface: 'video' },
          'not-an-object',
        ],
      }),
      'utf8',
    );
    expect(await readPromptTemplateFavorites(dataDir)).toEqual([
      { surface: 'image', id: 'keep-me' },
    ]);
  });

  it('validates favorite shapes with the filename-safe id charset', () => {
    expect(isValidPromptTemplateFavorite({ surface: 'image', id: 'still-life' })).toBe(true);
    expect(isValidPromptTemplateFavorite({ surface: 'video', id: 'Pan_Shot.2' })).toBe(true);
    expect(isValidPromptTemplateFavorite({ surface: 'image', id: '../escape' })).toBe(false);
    expect(isValidPromptTemplateFavorite({ surface: 'image', id: '' })).toBe(false);
    expect(isValidPromptTemplateFavorite({ surface: 'gif', id: 'x' })).toBe(false);
    expect(isValidPromptTemplateFavorite(null)).toBe(false);
  });
});
