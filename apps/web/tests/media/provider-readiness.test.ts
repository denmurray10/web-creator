import { describe, expect, it } from 'vitest';

import {
  isMediaModelPickerReady,
  isMediaProviderPickerReady,
} from '../../src/media/provider-readiness';
import type { MediaProviderCredentials } from '../../src/types';

// These specs carry the provider-credential semantics that used to be pinned
// through the New Project panel's Media tab UI. The creation rail pivoted to
// web-design starts and that tab no longer renders, but the readiness rules
// still gate media model pickers on the Home media chips, so they stay
// covered at the pure-function layer.
describe('isMediaProviderPickerReady', () => {
  it('treats daemon-restored apiKeyConfigured entries as configured', () => {
    const mediaProviders: Record<string, MediaProviderCredentials> = {
      openai: { apiKey: '', baseUrl: '', apiKeyConfigured: true },
    };
    expect(isMediaProviderPickerReady('openai', mediaProviders)).toBe(true);
  });

  it('hides providers until they have usable credentials', () => {
    const mediaProviders: Record<string, MediaProviderCredentials> = {
      openai: { apiKey: '', baseUrl: '' },
    };
    expect(isMediaProviderPickerReady('openai', mediaProviders)).toBe(false);
    expect(isMediaProviderPickerReady('openai', {})).toBe(false);
  });

  it('is optimistic while the stored config has not loaded yet', () => {
    expect(isMediaProviderPickerReady('openai', undefined)).toBe(true);
  });

  it('keeps Codex subscription ready without media API credentials', () => {
    // Codex authenticates through the local CLI login, so the picker must not
    // demand an API key entry (`credentialsRequired: false`).
    expect(isMediaProviderPickerReady('codex', {})).toBe(true);
  });

  it('does not treat OpenAI OAuth-only markers as usable image credentials', () => {
    const oauthOnly: Record<string, MediaProviderCredentials> = {
      openai: { apiKey: '', baseUrl: '', source: 'oauth-codex' },
    };
    expect(isMediaProviderPickerReady('openai', oauthOnly)).toBe(false);

    const oauthWithStoredKey: Record<string, MediaProviderCredentials> = {
      openai: { apiKey: '', baseUrl: '', source: 'oauth-codex', apiKeyTail: '1a2b' },
    };
    expect(isMediaProviderPickerReady('openai', oauthWithStoredKey)).toBe(true);
  });
});

describe('isMediaModelPickerReady', () => {
  it('resolves a model to its provider readiness', () => {
    const mediaProviders: Record<string, MediaProviderCredentials> = {
      openai: { apiKey: 'sk-test', baseUrl: '' },
    };
    expect(isMediaModelPickerReady('gpt-image-2', mediaProviders)).toBe(true);
    expect(isMediaModelPickerReady('gpt-image-2', {})).toBe(false);
  });

  it('returns false for unknown model ids', () => {
    expect(isMediaModelPickerReady('not-a-real-model', undefined)).toBe(false);
  });
});
