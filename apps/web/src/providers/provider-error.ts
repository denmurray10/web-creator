// Turns the raw errors a BYOK provider call throws into a clear, actionable
// message. The pain this fixes: when the local daemon is down, the origin
// 403s, the key is rejected, or the provider rate-limits, every one of those
// surfaced as a cryptic string ("Failed to fetch", "proxy 403: ...") that
// "looks like a broken key". Classifying them says which one actually happened
// and what to do next. Pure and deterministic so it can be unit-tested; the
// wrapper below applies it at the single `streamMessage` error chokepoint.

export type ProviderErrorKind =
  | 'unreachable' // can't reach the local server/daemon (network failure)
  | 'missing-key' // no API key configured
  | 'auth' // 401 — key rejected
  | 'forbidden' // 403 — origin/access blocked
  | 'billing' // 402 — quota / credit / payment
  | 'rate-limit' // 429 — too many requests
  | 'overloaded' // 529 — provider overloaded
  | 'provider' // other provider-side error (4xx/5xx)
  | 'unknown';

export interface ClassifiedProviderError {
  kind: ProviderErrorKind;
  /** Clear one-line summary of what went wrong. */
  title: string;
  /** Optional next step the user can take. */
  hint?: string;
  /** Trimmed upstream detail, when it adds information. */
  detail?: string;
}

const CLARIFIED = Symbol.for('od.providerErrorClarified');
const DETAIL_MAX = 220;

function messageOf(err: unknown): string {
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object' && 'message' in err) {
    const m = (err as { message?: unknown }).message;
    if (typeof m === 'string') return m;
  }
  return String(err ?? '');
}

/** HTTP status from an SDK error (`.status`) or a `proxy 403: ...` message. */
function statusOf(err: unknown, message: string): number | undefined {
  if (err && typeof err === 'object' && 'status' in err) {
    const s = (err as { status?: unknown }).status;
    if (typeof s === 'number' && s >= 400 && s <= 599) return s;
  }
  const proxy = /\bproxy\s+(\d{3})\b/i.exec(message);
  if (proxy) return Number(proxy[1]);
  return undefined;
}

/** A browser fetch to a downed origin throws a TypeError, not an HTTP status. */
function looksUnreachable(err: unknown, message: string): boolean {
  if (err instanceof TypeError) return true;
  return /failed to fetch|networkerror|network error|load failed|fetch failed|err_connection|econnrefused|connection refused/i.test(
    message,
  );
}

/** Strip our own `proxy NNN:` prefix and cap length so the detail stays useful. */
function cleanDetail(message: string): string | undefined {
  const stripped = message.replace(/^\s*proxy\s+\d{3}:\s*/i, '').trim();
  if (!stripped || stripped === 'no body') return undefined;
  return stripped.length > DETAIL_MAX ? `${stripped.slice(0, DETAIL_MAX)}…` : stripped;
}

export function classifyProviderError(err: unknown): ClassifiedProviderError {
  const message = messageOf(err).trim();

  if (/missing api key|no api key/i.test(message)) {
    return {
      kind: 'missing-key',
      title: 'No API key set.',
      hint: 'Open Settings → API and paste your provider key.',
    };
  }

  if (looksUnreachable(err, message)) {
    return {
      kind: 'unreachable',
      title: "Can't reach the local server.",
      hint: 'The daemon may be down — restart it and retry.',
    };
  }

  const status = statusOf(err, message);
  const detail = cleanDetail(message);

  if (status === 401 || /unauthorized|invalid.*api.?key|invalid x-api-key|authentication[_ ]?error/i.test(message)) {
    return { kind: 'auth', title: 'The provider rejected your API key (401).', hint: 'Check the key in Settings → API.' };
  }
  if (status === 403 || /forbidden/i.test(message)) {
    return {
      kind: 'forbidden',
      title: 'The provider blocked the request (403).',
      hint: 'The key may lack access, or the provider is blocking this origin.',
      ...(detail ? { detail } : {}),
    };
  }
  if (status === 402 || /payment required|insufficient.*(quota|credit|balance|funds)|\bquota\b|billing/i.test(message)) {
    return {
      kind: 'billing',
      title: 'The provider reports a billing or quota problem.',
      hint: 'Check your plan or remaining credit with the provider.',
      ...(detail ? { detail } : {}),
    };
  }
  if (status === 429 || /rate.?limit|too many requests/i.test(message)) {
    return { kind: 'rate-limit', title: 'The provider rate-limited the request (429).', hint: 'Wait a few seconds and retry.' };
  }
  if (status === 529 || /overloaded/i.test(message)) {
    return { kind: 'overloaded', title: 'The provider is overloaded.', hint: 'Retry in a moment.' };
  }
  if (typeof status === 'number') {
    return {
      kind: 'provider',
      title: `The provider returned an error (${status}).`,
      hint: status >= 500 ? 'The provider is having trouble — retry shortly.' : 'Retry; if it persists, check the request.',
      ...(detail ? { detail } : {}),
    };
  }

  return {
    kind: 'unknown',
    title: 'Something went wrong talking to the provider.',
    ...(detail ? { detail } : {}),
  };
}

/** One-line rendering of a classified error: title + hint + detail. */
export function formatProviderError(classified: ClassifiedProviderError): string {
  const parts = [classified.title];
  if (classified.hint) parts.push(classified.hint);
  const head = parts.join(' ');
  return classified.detail ? `${head} — ${classified.detail}` : head;
}

/**
 * Return an Error carrying the clarified message, preserving `code` / `resumable`
 * / `name` and the classified `kind` so the UI can style by failure class.
 * Idempotent: an already-clarified error passes straight through.
 */
export function clarifyProviderError(err: unknown): Error {
  if (err && typeof err === 'object' && (err as Record<symbol, unknown>)[CLARIFIED]) {
    return err as Error;
  }
  const classified = classifyProviderError(err);
  const clarified = new Error(formatProviderError(classified)) as Error & {
    code?: string;
    resumable?: boolean;
    kind?: ProviderErrorKind;
  };
  if (err instanceof Error && err.name && err.name !== 'Error') clarified.name = err.name;
  if (err && typeof err === 'object') {
    const code = (err as { code?: unknown }).code;
    if (typeof code === 'string') clarified.code = code;
    const resumable = (err as { resumable?: unknown }).resumable;
    if (typeof resumable === 'boolean') clarified.resumable = resumable;
  }
  clarified.kind = classified.kind;
  Object.defineProperty(clarified, CLARIFIED, { value: true, enumerable: false });
  return clarified;
}
