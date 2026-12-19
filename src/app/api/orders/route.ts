/**
 * POST /api/orders — the one door an order goes through.
 *
 * Storage: MongoDB Atlas first (`MONGODB_URI`), Supabase second
 * (`SUPABASE_URL` + a server key, legacy `NEXT_PUBLIC_SUPABASE_URL` accepted),
 * with a process-local memory ledger when neither DB env var is configured in
 * local development. Configured storage failures return a clean 503 JSON error
 * instead of silently pretending an order was saved.
 *
 * On every new confirmed order, non-blocking `Promise.allSettled` webhooks are
 * dispatched to `N8N_WEBHOOK_URL` / `ZAPIER_WEBHOOK_URL` with HMAC signing.
 * Replaying the same `x-idempotency-key` returns the original order without
 * dispatching a duplicate webhook.
 *
 * GET /api/orders?orderRef=VM-... checks live order status + webhook logs.
 * GET /api/orders reports which integrations are configured (booleans only).
 */

import { NextResponse } from 'next/server';
import {
  B2C_CASE_SIZE,
  PACK_SAVING,
  findVariant,
  formatINR,
  priceFor,
  type SalesChannel,
} from '@/data/vaigaiVariants';
import {
  getOrderByRef,
  hasMongoConfigured,
  saveOrder,
  serialiseOrder,
  supabaseConfig,
  type OrderDocument,
  type OrderLine,
} from '@/lib/ordersStore';
import { automationStatus, queueOrderAutomation } from '@/lib/automation';
import {
  NO_STORE,
  cleanText,
  errorSummary,
  isRecord,
  normaliseIndianMobile,
  readJsonObject,
} from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ParseResult =
  | {
      ok: true;
      order: Omit<
        OrderDocument,
        'orderRef' | 'createdAt' | 'updatedAt' | 'webhookDeliveries' | 'statusHistory'
      >;
    }
  | { ok: false; errors: string[] };

const MAX_BODY_BYTES = 20_000;
const MAX_LINES = 12;
const PINCODE_RE = /^6\d{5}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ORDER_REF_RE = /^[A-Z0-9-]{4,40}$/;

const deliveryFee = () => toInt(process.env.DELIVERY_FEE_INR, 0, 0, 500);
const freeDeliveryFrom = () => toInt(process.env.FREE_DELIVERY_FROM_INR, 199, 0, 100_000);

function toInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

function parseQuantity(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) ? value : null;
  }
  if (typeof value === 'string' && /^\d{1,4}$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function tomorrowInMadurai(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(Date.now() + 86_400_000));
}

function orderRef(): string {
  const stamp = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .replaceAll('-', '');
  const tail = globalThis.crypto.randomUUID().replaceAll('-', '').slice(0, 5).toUpperCase();
  return `VM-${stamp}-${tail}`;
}

function parseOrder(input: unknown): ParseResult {
  const errors: string[] = [];
  if (!isRecord(input)) {
    return { ok: false, errors: ['Send a JSON object.'] };
  }
  const body = input;

  let customerIn: Record<string, unknown> = {};
  if (body.customer !== undefined && body.customer !== null) {
    if (isRecord(body.customer)) customerIn = body.customer;
    else errors.push('customer: send a customer object.');
  }
  let addressIn: Record<string, unknown> = {};
  if (body.address !== undefined && body.address !== null) {
    if (isRecord(body.address)) addressIn = body.address;
    else errors.push('address: send an address object.');
  }

  const name = cleanText(customerIn.name, 2, 80);
  if (!name) errors.push('customer.name: 2–80 characters.');

  const phone = normaliseIndianMobile(customerIn.phone);
  if (!phone) errors.push('customer.phone: a 10-digit Indian mobile number.');

  const emailIn = customerIn.email;
  let email: string | null = null;
  if (emailIn !== undefined && emailIn !== null && emailIn !== '') {
    email = cleanText(emailIn, 5, 120);
    if (!email || !EMAIL_RE.test(email)) errors.push('customer.email: enter a valid email address.');
  }

  const businessIn = customerIn.business;
  let business: string | null = null;
  if (businessIn !== undefined && businessIn !== null && businessIn !== '') {
    business = cleanText(businessIn, 2, 120);
    if (!business) errors.push('customer.business: 2–120 characters.');
  }

  const channelIn = body.channel;
  const channel: SalesChannel = channelIn === 'b2c' ? 'b2c' : 'd2c';
  if (channelIn !== undefined && channelIn !== 'd2c' && channelIn !== 'b2c') {
    errors.push('channel: d2c or b2c.');
  }
  const maxQuantity = channel === 'b2c' ? 120 : 24;

  const line1 = cleanText(addressIn.line1, 4, 120);
  if (!line1) errors.push('address.line1: door number and street.');
  const area = cleanText(addressIn.area, 2, 60);
  if (!area) errors.push('address.area: the area in Madurai.');
  let city: string | null = 'Madurai';
  if (addressIn.city !== undefined && addressIn.city !== null && addressIn.city !== '') {
    city = cleanText(addressIn.city, 2, 60);
    if (!city) errors.push('address.city: 2–60 characters.');
  }
  const pincodeRaw =
    typeof addressIn.pincode === 'string'
      ? addressIn.pincode.trim()
      : typeof addressIn.pincode === 'number'
        ? String(addressIn.pincode)
        : '';
  if (!PINCODE_RE.test(pincodeRaw)) errors.push('address.pincode: a 6-digit Madurai pincode.');

  const itemsIn = Array.isArray(body.items) ? body.items : [];
  if (itemsIn.length === 0) errors.push('items: at least one product.');
  if (itemsIn.length > MAX_LINES) errors.push(`items: ${MAX_LINES} lines at most.`);

  const items: OrderLine[] = [];
  const seenVariants = new Set<string>();
  for (const raw of itemsIn.slice(0, MAX_LINES)) {
    if (!isRecord(raw)) {
      errors.push('items: each line must be an object.');
      continue;
    }
    const variant = findVariant(raw.variantId);
    if (!variant) {
      errors.push(`items: unknown product "${String(raw.variantId)}".`);
      continue;
    }
    if (seenVariants.has(variant.id)) {
      errors.push(`items: ${variant.name} is listed twice.`);
      continue;
    }
    seenVariants.add(variant.id);
    const quantity = parseQuantity(raw.quantity);
    if (quantity === null || quantity < 1 || quantity > maxQuantity) {
      errors.push(`items: ${variant.name} needs a quantity of 1–${maxQuantity}.`);
      continue;
    }
    if (channel === 'b2c' && quantity % B2C_CASE_SIZE !== 0) {
      errors.push(`items: ${variant.name} is sold in ${B2C_CASE_SIZE}-bottle cafe crates.`);
      continue;
    }
    const unitPrice = priceFor(variant, channel);
    items.push({
      variantId: variant.id,
      name: variant.name,
      unit: variant.unit,
      quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
    });
  }

  const slotIn = body.slot;
  let slot: 'morning' | 'evening' = 'morning';
  if (slotIn === 'evening') slot = 'evening';
  else if (slotIn !== undefined && slotIn !== null && slotIn !== '' && slotIn !== 'morning') {
    errors.push('slot: morning or evening.');
  }

  const startDateIn = typeof body.startDate === 'string' ? body.startDate.trim() : '';
  const earliestDate = tomorrowInMadurai();
  let startDate = earliestDate;
  if (startDateIn !== '') {
    if (!isValidIsoDate(startDateIn)) {
      errors.push('startDate: a valid YYYY-MM-DD date.');
    } else if (startDateIn < earliestDate) {
      errors.push('startDate: the next delivery morning or later.');
    } else {
      startDate = startDateIn;
    }
  } else if (body.startDate !== undefined && body.startDate !== null && body.startDate !== '') {
    errors.push('startDate: a valid YYYY-MM-DD date.');
  }

  const paymentIn = body.paymentMethod;
  let paymentMethod: 'cod' | 'upi' | 'online' = 'cod';
  if (paymentIn === 'upi' || paymentIn === 'online') paymentMethod = paymentIn;
  else if (
    paymentIn !== undefined &&
    paymentIn !== null &&
    paymentIn !== '' &&
    paymentIn !== 'cod'
  ) {
    errors.push('paymentMethod: cod, upi or online.');
  }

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

  const source = cleanText(body.source, 0, 60) ?? 'website';

  if (errors.length > 0) return { ok: false, errors };

  const subtotal = items.reduce((sum, line) => sum + line.lineTotal, 0);
  const fee = subtotal >= freeDeliveryFrom() ? 0 : deliveryFee();
  const totalQuantity = items.reduce((sum, line) => sum + line.quantity, 0);
  const discount =
    channel === 'd2c' && body.pack === true && totalQuantity >= 3 ? PACK_SAVING : 0;

  return {
    ok: true,
    order: {
      idempotencyKey: null,
      status: 'new',
      channel,
      customer: { name: name as string, phone: phone as string, business, email },
      address: {
        line1: line1 as string,
        line2: cleanText(addressIn.line2, 0, 120),
        area: area as string,
        city: city as string,
        pincode: pincodeRaw,
        landmark: cleanText(addressIn.landmark, 0, 120),
      },
      items,
      amounts: {
        currency: 'INR',
        subtotal,
        discount,
        delivery: fee,
        total: Math.max(0, subtotal - discount + fee),
        taxIncluded: true,
      },
      slot,
      startDate,
      paymentMethod,
      notes,
      source,
    },
  };
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsedBody = await readJsonObject(request, MAX_BODY_BYTES, {
      tooLarge: 'That order is unexpectedly large.',
      invalidJson: 'Send the order as JSON.',
      invalidObject: 'Send the order as a JSON object.',
    });
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = parseOrder(parsedBody.body);
    if (!parsed.ok) {
      return NextResponse.json(
        { ok: false, error: 'invalid_order', errors: parsed.errors },
        { status: 400, headers: NO_STORE },
      );
    }

    const now = new Date();
    const order: OrderDocument = {
      ...parsed.order,
      orderRef: orderRef(),
      idempotencyKey: cleanText(request.headers.get('x-idempotency-key'), 8, 80),
      webhookDeliveries: [],
      statusHistory: [
        {
          status: 'new',
          event: 'order.created',
          note: 'Order received from storefront',
          at: now.toISOString(),
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    const saved = await saveOrder(order);
    if (!saved.ok) {
      console.error('[orders] storage unavailable', order.orderRef, saved.failures);
      return NextResponse.json(
        {
          ok: false,
          error: 'storage_unavailable',
          message: `We could not save order ${order.orderRef}. Call or message us and quote it.`,
          orderRef: order.orderRef,
        },
        { status: 503, headers: NO_STORE },
      );
    }

    // An idempotent replay returns the original stored order and does not
    // dispatch a second order.created webhook.
    const finalOrder = saved.order ?? order;
    const replayed = Boolean(saved.order);
    if (!replayed) queueOrderAutomation(finalOrder, saved.storage);

    return NextResponse.json(
      {
        ok: true,
        storage: saved.storage,
        ...(saved.degraded ? { degraded: true } : {}),
        ...(replayed ? { replayed: true } : {}),
        automation: automationStatus(),
        order: { ...serialiseOrder(finalOrder), id: saved.id },
      },
      { status: replayed ? 200 : 201, headers: NO_STORE },
    );
  } catch (error) {
    console.error('[orders] unexpected POST error', errorSummary(error));
    return NextResponse.json(
      {
        ok: false,
        error: 'server_error',
        message: 'The order desk hit an unexpected error. Please try again or call us.',
      },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const rawRef = searchParams.get('orderRef')?.trim();
    const ref = rawRef?.toUpperCase();

    if (rawRef) {
      if (!ref || !ORDER_REF_RE.test(ref)) {
        return NextResponse.json(
          {
            ok: false,
            error: 'invalid_order_ref',
            message: 'Order reference must be 4–40 letters, digits or hyphens.',
          },
          { status: 400, headers: NO_STORE },
        );
      }
      const found = await getOrderByRef(ref);
      if (!found) {
        return NextResponse.json(
          { ok: false, error: 'not_found', message: `No order found for ${ref}.` },
          { status: 404, headers: NO_STORE },
        );
      }
      return NextResponse.json(
        {
          ok: true,
          storage: found.storage,
          order: {
            orderRef: found.order.orderRef,
            status: found.order.status,
            channel: found.order.channel,
            slot: found.order.slot,
            startDate: found.order.startDate,
            area: found.order.address.area,
            items: found.order.items,
            amounts: found.order.amounts,
            statusHistory: found.order.statusHistory,
            webhookDeliveries: found.order.webhookDeliveries,
            createdAt: found.order.createdAt,
            updatedAt: found.order.updatedAt,
          },
        },
        { headers: NO_STORE },
      );
    }

    const mongoOn = hasMongoConfigured();
    const supaOn = Boolean(supabaseConfig());

    return NextResponse.json(
      {
        ok: true,
        endpoint: '/api/orders',
        storage: {
          mongodb: mongoOn,
          supabase: supaOn,
          memoryFallback: !mongoOn && !supaOn,
        },
        automation: automationStatus(),
        delivery: {
          fee: formatINR(deliveryFee()),
          freeFrom: formatINR(freeDeliveryFrom()),
        },
        channels: {
          d2c: { label: 'Home daily', unit: 'bottle', packSaving: formatINR(PACK_SAVING) },
          b2c: { label: 'Cafe / hotel', unit: `${B2C_CASE_SIZE}-bottle crate`, packSaving: null },
        },
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error('[orders] unexpected GET error', errorSummary(error));
    return NextResponse.json(
      { ok: false, error: 'server_error', message: 'Could not read the order status right now.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
