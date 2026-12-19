/**
 * POST /api/webhooks/automation
 *
 * 1. Receives status callbacks from n8n / Zapier (WhatsApp receipt sent, route
 *    assigned, morning dispatch confirmed, delivered, cancelled) verified via
 *    `AUTOMATION_WEBHOOK_SECRET` (or alias `WEBHOOK_SECRET`) with an
 *    HMAC-SHA256 `x-vaigai-signature` or a constant-time secret header. If no
 *    secret is configured the callback is refused with a clear 503 rather than
 *    accepting unsigned status changes.
 * 2. Also accepts public B2B bulk inquiries (`type: "b2b_inquiry"`) from the
 *    storefront or concierge and dispatches them non-blockingly to n8n + Zapier.
 *    When no webhook URL is configured the inquiry is still acknowledged with a
 *    reference and `queued: false` so local/preview screens can show a clean
 *    fallback instead of claiming a dispatch that never happened.
 */

import { NextResponse } from 'next/server';
import {
  automationStatus,
  dispatchAutomationPayload,
  verifyAutomationRequest,
} from '@/lib/automation';
import {
  updateOrderFromAutomation,
  type OrderStatus,
  type OrderStatusEvent,
} from '@/lib/ordersStore';
import {
  NO_STORE,
  cleanText,
  errorSummary,
  normaliseIndianMobile,
  readJsonObject,
} from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 16_000;
const ORDER_REF_RE = /^[A-Z0-9-]{4,40}$/;

const EVENT_TO_STATUS: Record<string, OrderStatus> = {
  whatsapp_receipt_sent: 'confirmed',
  confirmed: 'confirmed',
  route_assigned: 'route_assigned',
  morning_dispatch_confirmed: 'dispatched',
  dispatched: 'dispatched',
  delivered: 'delivered',
  cancelled: 'cancelled',
};

const VALID_STATUSES = new Set<OrderStatus>([
  'new',
  'confirmed',
  'route_assigned',
  'dispatched',
  'delivered',
  'cancelled',
]);

function parsedDailyLitres(value: unknown): { ok: true; value?: number } | { ok: false } {
  if (value === undefined || value === null || value === '') return { ok: true, value: undefined };
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 3 || n > 2000) return { ok: false };
  return { ok: true, value: Math.round(n) };
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsedBody = await readJsonObject(request, MAX_BODY_BYTES, {
      tooLarge: 'Webhook payload is unexpectedly large.',
      invalidJson: 'Send a valid JSON payload.',
      invalidObject: 'Send a JSON object payload.',
    });
    if (!parsedBody.ok) return parsedBody.response;
    const { body, raw: rawBody } = parsedBody;

    // B2B bulk inquiry dispatch path (public storefront / concierge -> n8n + Zapier)
    if (body.type === 'b2b_inquiry') {
      const errors: string[] = [];
      const business = cleanText(body.business, 2, 120);
      const name = cleanText(body.name, 2, 80);
      const phone = normaliseIndianMobile(body.phone);
      if (!business) errors.push('business: 2–120 characters.');
      if (!name) errors.push('name: 2–80 characters.');
      if (!phone) errors.push('phone: a 10-digit Indian mobile number.');

      const litres = parsedDailyLitres(body.dailyLitres);
      if (!litres.ok) errors.push('dailyLitres: between 3 and 2000 litres.');

      let notes: string | null = null;
      if (body.notes !== undefined && body.notes !== null && body.notes !== '') {
        if (typeof body.notes !== 'string') {
          errors.push('notes: send text only.');
        } else {
          const cleanNotes = body.notes.replace(/\s+/g, ' ').trim();
          if (cleanNotes.length > 400) errors.push('notes: 400 characters at most.');
          else notes = cleanNotes || null;
        }
      }

      if (errors.length > 0) {
        return NextResponse.json(
          {
            ok: false,
            error: 'invalid_inquiry',
            errors,
            message: 'Provide business name, contact name, and a valid 10-digit phone number.',
          },
          { status: 400, headers: NO_STORE },
        );
      }

      const area = cleanText(body.area, 2, 60) ?? 'Madurai';
      const products = Array.isArray(body.products)
        ? body.products
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => item.trim().slice(0, 80))
            .slice(0, 8)
        : undefined;
      const source = cleanText(body.source, 0, 60) || 'storefront-b2b';
      const inquiryRef = `VB-${globalThis.crypto.randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase()}`;
      const status = automationStatus();

      if (status.targetsConfigured) {
        void dispatchAutomationPayload('b2b.inquiry', {
          inquiryRef,
          channel: 'b2c',
          business,
          name,
          phone,
          area,
          dailyLitres: litres.ok ? litres.value : undefined,
          products,
          notes,
          source,
        })
          .then((logs) => {
            const failed = logs.filter((log) => log.configured && !log.ok);
            if (failed.length > 0) {
              console.warn(
                '[automation] b2b inquiry delivery incomplete',
                inquiryRef,
                failed.map((log) => `${log.target}:${log.error ?? 'failed'}`).join(', '),
              );
            }
          })
          .catch((error) => {
            console.error('[automation] b2b inquiry dispatch failed', inquiryRef, errorSummary(error));
          });
      }

      return NextResponse.json(
        {
          ok: true,
          inquiryRef,
          queued: status.targetsConfigured,
          delivery: status.targetsConfigured ? 'queued' : 'not_configured',
          message: status.targetsConfigured
            ? 'Bulk inquiry queued for the sales desk.'
            : 'Bulk inquiry received, but automation webhooks are not configured on this deployment.',
          automation: status,
        },
        { status: 202, headers: NO_STORE },
      );
    }

    // Inbound status callback from n8n or Zapier — must be signed or carry the secret.
    const auth = verifyAutomationRequest(request, rawBody);
    if (!auth.ok) {
      return NextResponse.json(
        { ok: false, error: auth.code, message: auth.error },
        {
          status: auth.code === 'webhook_secret_missing' ? 503 : 401,
          headers: NO_STORE,
        },
      );
    }

    const orderRef = cleanText(body.orderRef, 4, 40)?.toUpperCase();
    if (!orderRef || !ORDER_REF_RE.test(orderRef)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'invalid_order_ref',
          message: 'orderRef is required (4–40 letters, digits or hyphens).',
        },
        { status: 400, headers: NO_STORE },
      );
    }

    const eventName =
      cleanText(body.event, 0, 60) || cleanText(body.status, 0, 60) || 'status_update';
    const rawStatus = cleanText(body.status, 0, 40)?.toLowerCase();
    const mappedStatus =
      (rawStatus && VALID_STATUSES.has(rawStatus as OrderStatus)
        ? (rawStatus as OrderStatus)
        : undefined) ?? EVENT_TO_STATUS[eventName.toLowerCase()];

    if (!mappedStatus) {
      return NextResponse.json(
        {
          ok: false,
          error: 'invalid_status',
          message:
            'Provide a valid status or event (whatsapp_receipt_sent, route_assigned, morning_dispatch_confirmed, delivered, cancelled).',
        },
        { status: 400, headers: NO_STORE },
      );
    }

    const statusEvent: OrderStatusEvent = {
      status: mappedStatus,
      event: eventName,
      provider: cleanText(body.provider, 0, 30) || undefined,
      note: cleanText(body.note, 0, 240) || undefined,
      riderName: cleanText(body.riderName, 0, 60) || undefined,
      routeZone: cleanText(body.routeZone, 0, 60) || undefined,
      at: new Date().toISOString(),
    };

    const updated = await updateOrderFromAutomation(orderRef, statusEvent);
    if (!updated) {
      return NextResponse.json(
        { ok: false, error: 'order_not_found', message: `Order ${orderRef} was not found.` },
        { status: 404, headers: NO_STORE },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        verified: auth.verified,
        storage: updated.storage,
        orderRef: updated.order.orderRef,
        status: updated.order.status,
        updatedAt: updated.order.updatedAt,
        statusHistory: updated.order.statusHistory,
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error('[webhooks/automation] unexpected POST error', errorSummary(error));
    return NextResponse.json(
      {
        ok: false,
        error: 'server_error',
        message: 'The automation endpoint hit an unexpected error.',
      },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function GET(): Promise<NextResponse> {
  const status = automationStatus();
  return NextResponse.json(
    {
      ok: true,
      endpoint: '/api/webhooks/automation',
      automation: status,
      handling: {
        statusCallbacks: status.secretConfigured ? 'ready' : 'missing_secret',
        b2bInquiries: status.targetsConfigured ? 'queued' : 'accepted_not_configured',
      },
      supportedEvents: Object.keys(EVENT_TO_STATUS),
    },
    { headers: NO_STORE },
  );
}
