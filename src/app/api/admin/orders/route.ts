/**
 * PATCH /api/admin/orders — authenticated order & B2B crate status management.
 *
 * Body: { orderRef, status, note?, riderName?, routeZone? }
 * Uses the same ledger update path as signed automation callbacks so status
 * history stays consistent across WhatsApp/n8n/admin updates.
 */

import { NextResponse } from 'next/server';
import { adminAuthFailure, authorizeAdminRequest } from '@/lib/adminAuth';
import { updateOrderFromAutomation } from '@/lib/ordersStore';
import {
  NO_STORE,
  cleanText,
  errorSummary,
  readJsonObject,
} from '@/lib/api';
import { ADMIN_ORDER_STATUSES, type AdminOrderStatus } from '@/lib/adminTypes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 4_096;
const ORDER_REF_RE = /^[A-Z0-9-]{4,40}$/;
const VALID_STATUSES = new Set<string>(ADMIN_ORDER_STATUSES);

function optionalNote(
  value: unknown,
  max: number,
  label: string,
  errors: string[],
): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const clean = cleanText(value, 1, max);
  if (!clean) {
    errors.push(`${label}: 1–${max} characters.`);
    return undefined;
  }
  return clean;
}

export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const auth = authorizeAdminRequest(request);
    if (!auth.ok) return adminAuthFailure(auth.code);

    const parsed = await readJsonObject(request, MAX_BODY_BYTES, {
      tooLarge: 'Status update payload is too large.',
      invalidJson: 'Send the status update as JSON.',
      invalidObject: 'Send a JSON object.',
    });
    if (!parsed.ok) return parsed.response;

    const errors: string[] = [];
    const orderRef = cleanText(parsed.body.orderRef, 4, 40)?.toUpperCase();
    if (!orderRef || !ORDER_REF_RE.test(orderRef)) {
      errors.push('orderRef: 4–40 letters, digits or hyphens.');
    }

    const rawStatus =
      typeof parsed.body.status === 'string' ? parsed.body.status.trim().toLowerCase() : '';
    if (!VALID_STATUSES.has(rawStatus)) {
      errors.push(`status: one of ${ADMIN_ORDER_STATUSES.join(', ')}.`);
    }

    const note = optionalNote(parsed.body.note, 240, 'note', errors);
    const riderName = optionalNote(parsed.body.riderName, 60, 'riderName', errors);
    const routeZone = optionalNote(parsed.body.routeZone, 60, 'routeZone', errors);

    if (errors.length > 0) {
      return NextResponse.json(
        { ok: false, error: 'invalid_status_update', errors },
        { status: 400, headers: NO_STORE },
      );
    }

    const status = rawStatus as AdminOrderStatus;
    const updated = await updateOrderFromAutomation(orderRef as string, {
      status,
      event: 'admin.status_update',
      provider: 'admin',
      note: note ?? `Marked ${status} from the farm admin`,
      ...(riderName ? { riderName } : {}),
      ...(routeZone ? { routeZone } : {}),
      at: new Date().toISOString(),
    });

    if (!updated) {
      return NextResponse.json(
        {
          ok: false,
          error: 'order_not_found',
          message: `Order ${orderRef} was not found in the ledger.`,
        },
        { status: 404, headers: NO_STORE },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        storage: updated.storage,
        order: {
          orderRef: updated.order.orderRef,
          status: updated.order.status,
          updatedAt: updated.order.updatedAt,
          statusHistory: updated.order.statusHistory,
        },
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error('[admin/orders] unexpected PATCH error', errorSummary(error));
    return NextResponse.json(
      { ok: false, error: 'server_error', message: 'The status update could not be saved.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
