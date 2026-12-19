/**
 * Outbound & inbound automation webhooks for n8n and Zapier.
 *
 * Outbound dispatch uses `Promise.allSettled` so checkout never stalls, signs
 * every payload with the shared automation secret (HMAC-SHA256 + secret header),
 * and persists delivery logs on the order record.
 *
 * Inbound status callbacks fail closed: if no secret is set on the deployment
 * the route reports a configuration error instead of accepting unsigned status
 * changes. Missing outbound URLs simply produce a non-configured delivery log.
 */

import crypto from 'node:crypto';
import {
  recordWebhookDeliveries,
  type OrderDocument,
  type WebhookDeliveryLog,
} from '@/lib/ordersStore';
import { usableSecret, usableWebhookUrl } from '@/lib/envGuard';

export type AutomationEventType = 'order.created' | 'b2b.inquiry';

export type B2BInquiryPayload = {
  inquiryRef: string;
  business: string;
  name: string;
  phone: string;
  area: string;
  dailyLitres?: number;
  products?: string[];
  notes?: string | null;
  source: string;
};

type Target = { name: 'n8n' | 'zapier'; url: string | undefined };

/** Canonical secret, with `WEBHOOK_SECRET` accepted as a deployment alias. */
function automationSecret(): string | undefined {
  return usableSecret('AUTOMATION_WEBHOOK_SECRET') || usableSecret('WEBHOOK_SECRET');
}

function n8nUrl(): string | undefined {
  return usableWebhookUrl('N8N_WEBHOOK_URL') || usableWebhookUrl('AUTOMATION_WEBHOOK_URL');
}

function zapierUrl(): string | undefined {
  return usableWebhookUrl('ZAPIER_WEBHOOK_URL');
}

function targets(): Target[] {
  return [
    { name: 'n8n', url: n8nUrl() },
    { name: 'zapier', url: zapierUrl() },
  ];
}

export function automationStatus() {
  const n8nConfigured = Boolean(n8nUrl());
  const zapierConfigured = Boolean(zapierUrl());
  return {
    n8nConfigured,
    zapierConfigured,
    targetsConfigured: n8nConfigured || zapierConfigured,
    secretConfigured: Boolean(automationSecret()),
  };
}

function signPayload(rawBody: string, secret: string): string {
  return 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

export async function dispatchAutomationPayload(
  event: AutomationEventType,
  data: Record<string, unknown>,
): Promise<WebhookDeliveryLog[]> {
  const configured = targets().filter((t): t is { name: 'n8n' | 'zapier'; url: string } =>
    Boolean(t.url),
  );
  const now = new Date().toISOString();

  if (configured.length === 0) {
    return [
      {
        target: 'n8n',
        configured: false,
        ok: false,
        error: 'Webhook target not configured',
        attemptedAt: now,
      },
      {
        target: 'zapier',
        configured: false,
        ok: false,
        error: 'Webhook target not configured',
        attemptedAt: now,
      },
    ];
  }

  const envelope = {
    event,
    timestamp: now,
    brand: 'Vaigai Milk Farm',
    ...data,
  };
  const body = JSON.stringify(envelope);
  const secret = automationSecret();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-vaigai-event': event,
  };
  if (secret) {
    headers['x-vaigai-secret'] = secret;
    headers['x-vaigai-signature'] = signPayload(body, secret);
  } else {
    console.warn('[automation] secret not configured; outbound webhook is unsigned', event);
  }

  const results = await Promise.allSettled(
    configured.map(async (target): Promise<WebhookDeliveryLog> => {
      try {
        const res = await fetch(target.url, {
          method: 'POST',
          headers,
          body,
          signal: AbortSignal.timeout(4_500),
        });
        return {
          target: target.name,
          configured: true,
          ok: res.ok,
          statusCode: res.status,
          error: res.ok ? undefined : `HTTP ${res.status}`,
          attemptedAt: new Date().toISOString(),
        };
      } catch (err) {
        const isTimeout = err instanceof Error && err.name === 'TimeoutError';
        console.error('[automation] webhook dispatch error', target.name, err);
        return {
          target: target.name,
          configured: true,
          ok: false,
          error: isTimeout ? 'Webhook timeout' : 'Webhook request failed',
          attemptedAt: new Date().toISOString(),
        };
      }
    }),
  );

  return results.map((res, index) => {
    const name = configured[index]?.name ?? 'n8n';
    if (res.status === 'fulfilled') return res.value;
    return {
      target: name,
      configured: true,
      ok: false,
      error: 'Dispatch rejected',
      attemptedAt: new Date().toISOString(),
    };
  });
}

/**
 * Non-blocking dispatch on checkout: sends order JSON to n8n + Zapier in
 * parallel and writes delivery telemetry back onto the stored order record.
 */
export function queueOrderAutomation(order: OrderDocument, storage: string): void {
  const payload = {
    orderRef: order.orderRef,
    channel: order.channel,
    status: order.status,
    storage,
    customer: order.customer,
    address: order.address,
    items: order.items,
    amounts: order.amounts,
    slot: order.slot,
    startDate: order.startDate,
    paymentMethod: order.paymentMethod,
    notes: order.notes,
    source: order.source,
    createdAt: order.createdAt.toISOString(),
  };

  void dispatchAutomationPayload('order.created', payload)
    .then((logs) => recordWebhookDeliveries(order.orderRef, logs))
    .catch((err) => {
      console.error('[automation] order dispatch error', order.orderRef, err);
    });
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export type AutomationAuthResult =
  | { ok: true; verified: true }
  | {
      ok: false;
      code: 'webhook_secret_missing' | 'invalid_signature' | 'unauthorized';
      error: string;
    };

/**
 * Verify an inbound status callback.
 *
 * - No secret configured: refuse with `webhook_secret_missing` (fail closed).
 * - `x-vaigai-signature`: HMAC-SHA256 of the exact raw body.
 * - `x-vaigai-secret` or `Authorization: Bearer <secret>`: constant-time match.
 */
export function verifyAutomationRequest(
  request: Request,
  rawBody: string,
): AutomationAuthResult {
  const secret = automationSecret();
  if (!secret) {
    return {
      ok: false,
      code: 'webhook_secret_missing',
      error: 'Automation webhook secret is not configured on this deployment.',
    };
  }

  const sigHeader = request.headers.get('x-vaigai-signature')?.trim();
  if (sigHeader) {
    const expected = signPayload(rawBody, secret);
    if (safeEqual(sigHeader, expected)) {
      return { ok: true, verified: true };
    }
    return { ok: false, code: 'invalid_signature', error: 'Invalid x-vaigai-signature' };
  }

  const authorization = request.headers.get('authorization')?.trim() ?? '';
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(authorization);
  const secretHeader =
    request.headers.get('x-vaigai-secret')?.trim() || (bearerMatch ? bearerMatch[1]!.trim() : '');

  if (secretHeader && safeEqual(secretHeader, secret)) {
    return { ok: true, verified: true };
  }

  return {
    ok: false,
    code: 'unauthorized',
    error: 'Unauthorized webhook credentials.',
  };
}
