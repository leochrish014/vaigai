/**
 * Server-only auth guard for the `/admin` dashboard and `/api/admin/*`.
 *
 * Fail-closed design:
 * - No `ADMIN_TOKEN` (or a placeholder / weak value under 12 chars) disables
 *   admin access with `admin_not_configured` instead of opening the dashboard.
 * - Sessions are stateless HMAC-signed values stored in an HttpOnly,
 *   SameSite=Strict cookie and expire after 12 hours.
 * - API clients may alternatively send `Authorization: Bearer <token>` or
 *   `x-admin-token`; comparisons are constant-time.
 * - No secret value is ever returned to the browser or logged.
 */

import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { NO_STORE } from '@/lib/api';
import { rawEnv, usableSecret } from '@/lib/envGuard';

export const ADMIN_COOKIE = 'vaigai_admin';
export const ADMIN_SESSION_TTL_SECONDS = 12 * 60 * 60;
const PROD_MIN_TOKEN_LENGTH = 12;
const LOCAL_MIN_TOKEN_LENGTH = 8;

/**
 * Hosted production environments require a 12+ character token; local
 * `.env.local` demos (including `12345678`) allow 8+ non-placeholder chars.
 */
function minTokenLength(): number {
  const hostedProduction = Boolean(
    process.env.VERCEL ||
      process.env.VERCEL_ENV === 'production' ||
      process.env.RENDER ||
      process.env.RAILWAY_ENVIRONMENT ||
      process.env.FLY_APP_NAME ||
      process.env.K_SERVICE ||
      process.env.AWS_EXECUTION_ENV ||
      process.env.CI === 'true',
  );
  return hostedProduction ? PROD_MIN_TOKEN_LENGTH : LOCAL_MIN_TOKEN_LENGTH;
}

export type AdminAuthStatus = {
  configured: boolean;
  reason?: 'missing' | 'placeholder' | 'too_short';
};

function configuredAdminToken(): string | null {
  const raw = rawEnv('ADMIN_TOKEN');
  if (!raw) return null;
  const usable = usableSecret('ADMIN_TOKEN');
  if (!usable) return null;
  if (usable.length < minTokenLength()) return null;
  return usable;
}

export function adminAuthStatus(): AdminAuthStatus {
  const raw = rawEnv('ADMIN_TOKEN');
  if (!raw) return { configured: false, reason: 'missing' };
  const usable = usableSecret('ADMIN_TOKEN');
  if (!usable) return { configured: false, reason: 'placeholder' };
  if (usable.length < minTokenLength()) return { configured: false, reason: 'too_short' };
  return { configured: true };
}

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

/** Constant-time comparison that does not leak length. */
function safeEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

export function verifyAdminToken(candidate: unknown): boolean {
  const secret = configuredAdminToken();
  if (!secret) return false;
  if (typeof candidate !== 'string') return false;
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.length > 512) return false;
  return safeEqual(trimmed, secret);
}

function signature(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('base64url');
}

export type AdminSession = { value: string; maxAge: number };

export function createAdminSession(): AdminSession | null {
  const secret = configuredAdminToken();
  if (!secret) return null;
  const expiresAt = Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000;
  const payload = `v1.${expiresAt.toString(36)}`;
  return {
    value: `${payload}.${signature(payload, secret)}`,
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  };
}

export function verifyAdminSession(value: string | undefined | null): boolean {
  const secret = configuredAdminToken();
  if (!secret || !value) return false;
  const parts = value.split('.');
  if (parts.length !== 3) return false;
  const [version, expiresRaw, provided] = parts;
  if (version !== 'v1' || !expiresRaw || !provided) return false;
  const payload = `${version}.${expiresRaw}`;
  const expected = signature(payload, secret);
  if (!safeEqual(provided, expected)) return false;
  const expiresAt = Number.parseInt(expiresRaw, 36);
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}

export function parseCookieValue(header: string | null | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    if (key !== name) continue;
    const raw = part.slice(index + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

export type AdminAuthResult =
  | { ok: true; via: 'session' | 'token' }
  | { ok: false; code: 'admin_not_configured' | 'unauthorized' };

/** Authorise an API request by signed session cookie or bearer/header token. */
export function authorizeAdminRequest(request: Request): AdminAuthResult {
  const status = adminAuthStatus();
  if (!status.configured) return { ok: false, code: 'admin_not_configured' };

  const cookie = parseCookieValue(request.headers.get('cookie'), ADMIN_COOKIE);
  if (verifyAdminSession(cookie)) return { ok: true, via: 'session' };

  const authorization = request.headers.get('authorization')?.trim() ?? '';
  const bearer = /^Bearer\s+(.+)$/i.exec(authorization)?.[1]?.trim();
  const headerToken = bearer || request.headers.get('x-admin-token')?.trim();
  if (headerToken && verifyAdminToken(headerToken)) return { ok: true, via: 'token' };

  return { ok: false, code: 'unauthorized' };
}

/** Fail-closed JSON response for an unauthorised admin API request. */
export function adminAuthFailure(code: 'admin_not_configured' | 'unauthorized'): NextResponse {
  if (code === 'admin_not_configured') {
    return NextResponse.json(
      {
        ok: false,
        error: 'admin_not_configured',
        message:
          'Admin access is disabled on this deployment. Set a strong ADMIN_TOKEN (12+ characters) in the server environment.',
      },
      { status: 503, headers: NO_STORE },
    );
  }
  return NextResponse.json(
    {
      ok: false,
      error: 'unauthorized',
      message: 'Admin authentication is required.',
    },
    { status: 401, headers: NO_STORE },
  );
}

/**
 * The cookie is `Secure` on HTTPS deployments (including behind TLS-terminating
 * proxies) but still works on a local `next start` over HTTP, where a hardcoded
 * Secure flag would be dropped by stricter browsers.
 */
export function requestIsHttps(request: Request): boolean {
  const forwarded = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  if (forwarded === 'https') return true;
  if (forwarded === 'http') return false;
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function clearAdminCookie(response: NextResponse, request: Request): void {
  response.cookies.set(ADMIN_COOKIE, '', {
    httpOnly: true,
    sameSite: 'strict',
    secure: requestIsHttps(request),
    path: '/',
    maxAge: 0,
  });
}

export function setAdminCookie(
  response: NextResponse,
  value: string,
  maxAge: number,
  request: Request,
): void {
  response.cookies.set(ADMIN_COOKIE, value, {
    httpOnly: true,
    sameSite: 'strict',
    secure: requestIsHttps(request),
    path: '/',
    maxAge,
  });
}
