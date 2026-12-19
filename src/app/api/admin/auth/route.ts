/**
 * Admin session endpoint.
 *
 * POST   { token } -> validates ADMIN_TOKEN, sets an HttpOnly SameSite=Strict
 *                     session cookie; failed attempts are rate-limited per IP.
 * GET               -> reports whether admin is configured and whether the
 *                     caller already holds a valid session (booleans only).
 * DELETE            -> clears the session cookie.
 */

import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE,
  adminAuthStatus,
  clearAdminCookie,
  createAdminSession,
  parseCookieValue,
  setAdminCookie,
  verifyAdminSession,
  verifyAdminToken,
} from '@/lib/adminAuth';
import { NO_STORE, errorSummary, readJsonObject } from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILURES = 8;

type Bucket = { count: number; resetAt: number };

const globalBuckets = globalThis as unknown as {
  __vaigaiAdminLoginBuckets?: Map<string, Bucket>;
};
const buckets = (globalBuckets.__vaigaiAdminLoginBuckets ??= new Map<string, Bucket>());

function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip')?.trim() || 'local';
}

function isRateLimited(key: string): boolean {
  const bucket = buckets.get(key);
  if (!bucket) return false;
  if (bucket.resetAt <= Date.now()) {
    buckets.delete(key);
    return false;
  }
  return bucket.count >= MAX_FAILURES;
}

function recordFailure(key: string): void {
  const now = Date.now();
  if (buckets.size > 500) {
    for (const [entryKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(entryKey);
    }
  }
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    existing.count += 1;
  }
}

function retryAfterSeconds(key: string): number {
  const bucket = buckets.get(key);
  if (!bucket) return 0;
  return Math.max(1, Math.ceil((bucket.resetAt - Date.now()) / 1000));
}

export async function GET(request: Request): Promise<NextResponse> {
  const status = adminAuthStatus();
  const cookie = parseCookieValue(request.headers.get('cookie'), ADMIN_COOKIE);
  return NextResponse.json(
    {
      ok: true,
      configured: status.configured,
      authenticated: status.configured && verifyAdminSession(cookie),
    },
    { headers: NO_STORE },
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const status = adminAuthStatus();
    if (!status.configured) {
      return NextResponse.json(
        {
          ok: false,
          error: 'admin_not_configured',
          message:
            status.reason === 'too_short'
              ? 'ADMIN_TOKEN is too short. Use at least 12 characters.'
              : 'Admin access is not configured. Set ADMIN_TOKEN on the server.',
        },
        { status: 503, headers: NO_STORE },
      );
    }

    const key = clientKey(request);
    if (isRateLimited(key)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'too_many_attempts',
          message: 'Too many incorrect attempts. Try again in a few minutes.',
        },
        {
          status: 429,
          headers: { ...NO_STORE, 'Retry-After': String(retryAfterSeconds(key)) },
        },
      );
    }

    const parsed = await readJsonObject(request, 2_048, {
      tooLarge: 'Access key payload is too large.',
      invalidJson: 'Send the access key as JSON.',
      invalidObject: 'Send a JSON object.',
    });
    if (!parsed.ok) return parsed.response;

    if (!verifyAdminToken(parsed.body.token)) {
      recordFailure(key);
      return NextResponse.json(
        { ok: false, error: 'invalid_token', message: 'That access key is not correct.' },
        {
          status: 401,
          headers: {
            ...NO_STORE,
            'Retry-After': String(retryAfterSeconds(key)),
          },
        },
      );
    }

    buckets.delete(key);
    const session = createAdminSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: 'admin_not_configured', message: 'Admin access is not configured.' },
        { status: 503, headers: NO_STORE },
      );
    }

    const response = NextResponse.json(
      { ok: true, expiresIn: session.maxAge },
      { headers: NO_STORE },
    );
    setAdminCookie(response, session.value, session.maxAge, request);
    return response;
  } catch (error) {
    console.error('[admin/auth] unexpected POST error', errorSummary(error));
    return NextResponse.json(
      { ok: false, error: 'server_error', message: 'Could not verify admin access right now.' },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function DELETE(request: Request): Promise<NextResponse> {
  const response = NextResponse.json({ ok: true }, { headers: NO_STORE });
  clearAdminCookie(response, request);
  return response;
}
