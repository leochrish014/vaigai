/**
 * Shared request/response helpers for the Next.js route handlers.
 *
 * Everything here is server-only: it reads request bodies with a hard byte cap
 * and never reads or returns environment values. Keeping validation in one
 * place makes the order, automation and concierge routes fail the same clean
 * JSON way instead of throwing HTML 500s or hanging on oversized payloads.
 */

import { NextResponse } from 'next/server';

export const NO_STORE = { 'Cache-Control': 'no-store' } as const;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Collapse whitespace and enforce bounds; returns null when outside them. */
export function cleanText(
  value: unknown,
  min = 0,
  max = Number.POSITIVE_INFINITY,
): string | null {
  if (typeof value !== 'string') return null;
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length >= min && clean.length <= max ? clean : null;
}

/**
 * Accept 10-digit Indian mobile numbers with optional `+91`/`91` prefix and
 * spaces/hyphens; always returns the canonical 10 digits.
 */
export function normaliseIndianMobile(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let digits = value.trim().replace(/[\s-]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function errorSummary(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`.slice(0, 200);
  return String(error).slice(0, 200);
}

type JsonBodyMessages = {
  tooLarge?: string;
  invalidJson?: string;
  invalidObject?: string;
  readError?: string;
};

export type JsonObjectResult =
  | { ok: true; raw: string; body: Record<string, unknown> }
  | { ok: false; response: NextResponse };

function jsonError(status: number, error: string, message: string): NextResponse {
  return NextResponse.json({ ok: false, error, message }, { status, headers: NO_STORE });
}

async function readLimitedText(
  request: Request,
  maxBytes: number,
): Promise<{ kind: 'ok'; text: string } | { kind: 'too_large' } | { kind: 'read_error' }> {
  const stream = request.body;
  if (!stream) return { kind: 'ok', text: '' };

  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { kind: 'too_large' };
      }
      chunks.push(value);
    }
  } catch {
    return { kind: 'read_error' };
  } finally {
    try {
      reader.releaseLock();
    } catch {
      /* The reader may already be released after cancel. */
    }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { kind: 'ok', text: new TextDecoder().decode(merged) };
}

/**
 * Read a JSON object body, enforcing a streaming byte cap in addition to any
 * declared `content-length`. Every failure returns the shared JSON error shape.
 */
export async function readJsonObject(
  request: Request,
  maxBytes: number,
  messages: JsonBodyMessages = {},
): Promise<JsonObjectResult> {
  const declared = Number.parseInt(request.headers.get('content-length') ?? '', 10);
  if (Number.isFinite(declared) && declared > maxBytes) {
    return {
      ok: false,
      response: jsonError(
        413,
        'payload_too_large',
        messages.tooLarge ?? 'The request body is unexpectedly large.',
      ),
    };
  }

  const read = await readLimitedText(request, maxBytes);
  if (read.kind === 'too_large') {
    return {
      ok: false,
      response: jsonError(
        413,
        'payload_too_large',
        messages.tooLarge ?? 'The request body is unexpectedly large.',
      ),
    };
  }
  if (read.kind === 'read_error') {
    return {
      ok: false,
      response: jsonError(
        400,
        'invalid_body',
        messages.readError ?? 'Could not read the request body.',
      ),
    };
  }

  let body: unknown;
  try {
    body = JSON.parse(read.text);
  } catch {
    return {
      ok: false,
      response: jsonError(
        400,
        'invalid_json',
        messages.invalidJson ?? 'Send a valid JSON body.',
      ),
    };
  }

  if (!isRecord(body)) {
    return {
      ok: false,
      response: jsonError(
        400,
        'invalid_payload',
        messages.invalidObject ?? 'Send a JSON object.',
      ),
    };
  }

  return { ok: true, raw: read.text, body };
}
