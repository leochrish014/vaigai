/**
 * Server-only environment helpers.
 *
 * Values copied from `.env.example` (placeholders such as `USER:PASSWORD`,
 * `xxxxxxxxxxxx`, `replace-with-...`) must never be treated as live
 * credentials or endpoints: doing so turns a fresh local install into a
 * "configured but permanently failing" deployment. These helpers treat
 * obvious placeholders as unset while still accepting real values verbatim.
 *
 * Never import this module from a client component.
 */

const PLACEHOLDER_RE =
  /(replace[-_ ]?me|replace[-_ ]?with|change[-_ ]?me|your[-_ ]|example\.com|placeholder|user:password|xxxxx|000000)/i;

export function rawEnv(name: string): string | undefined {
  const value = process.env[name];
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function isPlaceholderValue(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (PLACEHOLDER_RE.test(trimmed)) return true;
  if (/^<.*>$/.test(trimmed)) return true;
  return false;
}

/** A non-empty, non-placeholder environment value, or undefined. */
export function usableEnv(name: string): string | undefined {
  const value = rawEnv(name);
  if (!value || isPlaceholderValue(value)) return undefined;
  return value;
}

/** Alias used for secrets and tokens. */
export function usableSecret(name: string): string | undefined {
  return usableEnv(name);
}

/** MongoDB URI that looks real (scheme + non-placeholder credentials). */
export function usableMongoUri(): string | undefined {
  const uri = usableEnv('MONGODB_URI');
  if (!uri) return undefined;
  if (!/^mongodb(\+srv)?:\/\//i.test(uri)) return undefined;
  // Reject template URIs even if some placeholder token slipped past the regex.
  try {
    const parsed = new URL(uri);
    if (!parsed.hostname || /(^|\.)x+\.mongodb\.net$/i.test(parsed.hostname)) return undefined;
    if (/^user(:|$)/i.test(parsed.username)) return undefined;
  } catch {
    return undefined;
  }
  return uri;
}

/** Supabase base URL that is not a template value. */
export function usableSupabaseUrl(): string | undefined {
  const raw = usableEnv('SUPABASE_URL') || usableEnv('NEXT_PUBLIC_SUPABASE_URL');
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    if (/(^|\.)x+\.supabase\.co$/i.test(parsed.hostname)) return undefined;
    return raw.replace(/\/+$/, '');
  } catch {
    return undefined;
  }
}

/** Outbound webhook URL that is not a template value. */
export function usableWebhookUrl(name: string): string | undefined {
  const raw = usableEnv(name);
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    return raw;
  } catch {
    return undefined;
  }
}
