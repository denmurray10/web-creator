import { describe, expect, it } from 'vitest';

import {
  classifyProviderError,
  clarifyProviderError,
  formatProviderError,
} from '../../src/providers/provider-error';

describe('classifyProviderError', () => {
  it('classifies a browser network failure as unreachable (daemon down)', () => {
    // A fetch to a downed origin throws a TypeError, not an HTTP status.
    expect(classifyProviderError(new TypeError('Failed to fetch')).kind).toBe('unreachable');
    expect(classifyProviderError(new Error('NetworkError when attempting to fetch resource')).kind).toBe(
      'unreachable',
    );
  });

  it('classifies a missing key', () => {
    expect(classifyProviderError(new Error('Missing API key — open Settings and paste one in.')).kind).toBe(
      'missing-key',
    );
  });

  it('maps the proxy status prefix to the right failure class', () => {
    expect(classifyProviderError(new Error('proxy 401: {"error":"bad key"}')).kind).toBe('auth');
    expect(classifyProviderError(new Error('proxy 403: origin not allowed')).kind).toBe('forbidden');
    expect(classifyProviderError(new Error('proxy 402: insufficient credit')).kind).toBe('billing');
    expect(classifyProviderError(new Error('proxy 429: slow down')).kind).toBe('rate-limit');
    expect(classifyProviderError(new Error('proxy 529: overloaded')).kind).toBe('overloaded');
    expect(classifyProviderError(new Error('proxy 503: upstream unavailable')).kind).toBe('provider');
  });

  it('reads an SDK error status field', () => {
    expect(classifyProviderError({ status: 401, message: 'unauthorized' }).kind).toBe('auth');
    expect(classifyProviderError({ status: 429, message: 'rate limited' }).kind).toBe('rate-limit');
  });

  it('falls back to keywords when there is no status', () => {
    expect(classifyProviderError(new Error('Request was rate limited')).kind).toBe('rate-limit');
    expect(classifyProviderError(new Error('invalid api-key provided')).kind).toBe('auth');
  });

  it('strips the proxy prefix from the surfaced detail and caps its length', () => {
    const c = classifyProviderError(new Error('proxy 403: ' + 'x'.repeat(400)));
    expect(c.detail?.startsWith('proxy')).toBe(false);
    expect((c.detail ?? '').length).toBeLessThanOrEqual(221); // 220 + ellipsis
  });

  it('degrades to unknown rather than throwing on junk input', () => {
    expect(classifyProviderError(null).kind).toBe('unknown');
    expect(classifyProviderError(undefined).kind).toBe('unknown');
    expect(() => classifyProviderError({})).not.toThrow();
  });
});

describe('formatProviderError', () => {
  it('reads as a clear sentence, not a status code', () => {
    const msg = formatProviderError(classifyProviderError(new Error('proxy 401: nope')));
    expect(msg).toContain('rejected your API key');
    expect(msg).toContain('Settings');
  });
});

describe('clarifyProviderError', () => {
  it('preserves code and resumable and tags the failure kind', () => {
    const raw = Object.assign(new Error('proxy 429: slow'), { code: 'RATE', resumable: true });
    const clarified = clarifyProviderError(raw) as Error & { code?: string; resumable?: boolean; kind?: string };
    expect(clarified.code).toBe('RATE');
    expect(clarified.resumable).toBe(true);
    expect(clarified.kind).toBe('rate-limit');
    expect(clarified.message).toContain('rate-limited');
  });

  it('is idempotent — re-clarifying an already-clarified error is a no-op', () => {
    const once = clarifyProviderError(new TypeError('Failed to fetch'));
    const twice = clarifyProviderError(once);
    expect(twice).toBe(once);
    expect(twice.message).toBe(once.message);
  });
});
