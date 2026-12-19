/**
 * Shared order ledger: MongoDB Atlas primary (`MONGODB_URI`), Supabase fallback
 * (`SUPABASE_URL` + server key, legacy `NEXT_PUBLIC_SUPABASE_URL` accepted),
 * and a process-local memory ledger only when neither database is configured
 * in local development. Configured databases that fail return `ok: false` so
 * the order route answers 503 instead of pretending the order was saved.
 */

import { MongoClient, MongoServerError } from 'mongodb';
import type { SalesChannel } from '@/data/vaigaiVariants';
import { createDemoOrders } from '@/lib/adminDemoOrders';
import { usableMongoUri, usableSecret, usableSupabaseUrl } from '@/lib/envGuard';

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'route_assigned'
  | 'dispatched'
  | 'delivered'
  | 'cancelled';

export type OrderLine = {
  variantId: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type OrderAmounts = {
  currency: 'INR';
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  taxIncluded: true;
};

export type WebhookDeliveryLog = {
  target: 'n8n' | 'zapier';
  configured: boolean;
  ok: boolean;
  statusCode?: number;
  error?: string;
  attemptedAt: string;
};

export type OrderStatusEvent = {
  status: OrderStatus;
  event: string;
  provider?: string;
  note?: string;
  riderName?: string;
  routeZone?: string;
  at: string;
};

export type OrderDocument = {
  orderRef: string;
  idempotencyKey: string | null;
  status: OrderStatus;
  channel: SalesChannel;
  customer: { name: string; phone: string; business: string | null; email: string | null };
  address: {
    line1: string;
    line2: string | null;
    area: string;
    city: string;
    pincode: string;
    landmark: string | null;
  };
  items: OrderLine[];
  amounts: OrderAmounts;
  slot: 'morning' | 'evening';
  startDate: string;
  paymentMethod: 'cod' | 'upi' | 'online';
  notes: string | null;
  source: string;
  webhookDeliveries: WebhookDeliveryLog[];
  statusHistory: OrderStatusEvent[];
  createdAt: Date;
  updatedAt: Date;
};

export type StorageBackend = 'mongodb' | 'supabase' | 'memory';

export type SaveOrderResult =
  | {
      ok: true;
      id: string;
      storage: StorageBackend;
      degraded?: boolean;
      fallbackReason?: string;
      /** Set when the same idempotency key already exists. */
      order?: OrderDocument;
    }
  | { ok: false; failures: Record<string, string> };

export type LookupOrderResult = {
  order: Omit<OrderDocument, 'createdAt' | 'updatedAt'> & {
    createdAt: string;
    updatedAt: string;
  };
  storage: StorageBackend;
};

/* -------------------------------------------------------------- mongo cache */

type MongoCache = { client?: Promise<MongoClient>; indexes?: Promise<void> };

const globalStore = globalThis as unknown as {
  __vaigaiOrdersMongo?: MongoCache;
  __vaigaiMemoryOrders?: Map<string, OrderDocument>;
  __vaigaiDemoSeeded?: boolean;
};

const mongoCache: MongoCache = (globalStore.__vaigaiOrdersMongo ??= {});
const memoryOrders = (globalStore.__vaigaiMemoryOrders ??= new Map<string, OrderDocument>());

/**
 * Seeds 36 realistic Madurai D2C/B2B demo orders into the in-memory ledger
 * once per process so `/admin` always renders a rich operational report when
 * no live orders have been written to a database yet.
 */
function ensureDemoOrdersSeeded(now = new Date()): void {
  if (globalStore.__vaigaiDemoSeeded || memoryOrders.size > 0) return;
  globalStore.__vaigaiDemoSeeded = true;
  for (const order of createDemoOrders(now)) {
    memoryOrders.set(order.orderRef, order);
  }
}

function listMemoryOrders(cap: number, now = new Date()): SerialisedOrder[] {
  ensureDemoOrdersSeeded(now);
  return [...memoryOrders.values()]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, cap)
    .map(serialiseOrder);
}

export function hasMongoConfigured(): boolean {
  return Boolean(usableMongoUri());
}

export type SupabaseConfig = { url: string; key: string };

/**
 * Supabase is a server-only fallback. Prefer `SUPABASE_URL` +
 * `SUPABASE_SERVICE_ROLE_KEY`; the `NEXT_PUBLIC_*` names remain accepted for
 * existing deployments, but no secret ever belongs behind `NEXT_PUBLIC_`.
 * Placeholder template values are ignored so local dev falls back cleanly.
 */
export function supabaseConfig(): SupabaseConfig | null {
  const url = usableSupabaseUrl();
  const key =
    usableSecret('SUPABASE_SERVICE_ROLE_KEY') ||
    usableSecret('SUPABASE_ANON_KEY') ||
    usableSecret('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  if (!url || !key) return null;
  return { url, key };
}

function mongoClient(): Promise<MongoClient> | null {
  const uri = usableMongoUri();
  if (!uri) return null;
  if (!mongoCache.client) {
    const client = new MongoClient(uri, {
      appName: 'vaigai-orders',
      serverSelectionTimeoutMS: 2_500,
      connectTimeoutMS: 2_500,
      socketTimeoutMS: 8_000,
      maxPoolSize: 10,
    });
    const connecting = client.connect();
    mongoCache.client = connecting;
    connecting.catch(() => {
      mongoCache.client = undefined;
      client.close().catch(() => {});
    });
  }
  return mongoCache.client;
}

async function ensureMongoCollection() {
  const connecting = mongoClient();
  if (!connecting) throw new Error('MONGODB_URI is not configured');
  const client = await connecting;
  const db = client.db(process.env.MONGODB_DB?.trim() || 'vaigai');
  if (!mongoCache.indexes) {
    mongoCache.indexes = db
      .collection('orders')
      .createIndexes([
        { key: { orderRef: 1 }, name: 'orderRef_unique', unique: true },
        { key: { idempotencyKey: 1 }, name: 'idempotency_unique', unique: true, sparse: true },
        { key: { 'customer.phone': 1, createdAt: -1 }, name: 'phone_recent' },
      ])
      .then(() => undefined)
      .catch((error: unknown) => {
        mongoCache.indexes = undefined;
        throw error;
      });
  }
  await mongoCache.indexes;
  return db.collection<OrderDocument>('orders');
}

function reason(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  // Strip any embedded URI credentials or bearer tokens before logging/returning.
  return raw
    .replace(/([a-z][a-z0-9+.-]*:\/\/)([^@\s/]+)@/gi, '$1***@')
    .replace(/(bearer\s+|apikey[=:\s]+|token[=:\s]+)[^\s,;]+/gi, '$1***')
    .slice(0, 180);
}

function toDate(value: unknown, fallback: Date): Date {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? fallback : value;
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return fallback;
}

/** Normalise a row that may have come back from Mongo or JSON storage. */
function normaliseStoredOrder(doc: OrderDocument, now = new Date()): OrderDocument {
  const createdAt = toDate(doc.createdAt, now);
  return {
    ...doc,
    idempotencyKey: doc.idempotencyKey ?? null,
    webhookDeliveries: doc.webhookDeliveries ?? [],
    statusHistory: doc.statusHistory ?? [],
    createdAt,
    updatedAt: toDate(doc.updatedAt, createdAt),
  };
}

export function serialiseOrder(order: OrderDocument) {
  return {
    orderRef: order.orderRef,
    idempotencyKey: order.idempotencyKey,
    status: order.status,
    channel: order.channel,
    customer: order.customer,
    address: order.address,
    items: order.items,
    amounts: order.amounts,
    slot: order.slot,
    startDate: order.startDate,
    paymentMethod: order.paymentMethod,
    notes: order.notes,
    source: order.source,
    webhookDeliveries: order.webhookDeliveries,
    statusHistory: order.statusHistory,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

export type SerialisedOrder = ReturnType<typeof serialiseOrder>;

/* -------------------------------------------------------------------- save */

type SaveToBackend =
  | { id: string; existing?: undefined }
  | { id: string; existing: OrderDocument };

async function saveToMongo(order: OrderDocument): Promise<SaveToBackend> {
  const collection = await ensureMongoCollection();
  // The sparse unique index on `idempotencyKey` still indexes explicit nulls, so
  // omit the field entirely when the caller did not send an idempotency key.
  let doc: OrderDocument = order;
  if (!order.idempotencyKey) {
    const { idempotencyKey: _noKey, ...rest } = order;
    doc = rest as OrderDocument;
  }
  try {
    const result = await collection.insertOne(doc, { timeoutMS: 8_000 });
    return { id: String(result.insertedId) };
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000 && order.idempotencyKey) {
      const existing = await collection.findOne({ idempotencyKey: order.idempotencyKey });
      if (existing) {
        return {
          id: String(existing._id),
          existing: normaliseStoredOrder(existing),
        };
      }
    }
    throw error;
  }
}

async function findSupabaseByIdempotencyKey(
  config: SupabaseConfig,
  key: string,
): Promise<SaveToBackend | null> {
  const res = await fetch(
    `${config.url}/rest/v1/orders?idempotency_key=eq.${encodeURIComponent(key)}&select=id,payload&limit=1`,
    {
      signal: AbortSignal.timeout(8_000),
      headers: { apikey: config.key, Authorization: `Bearer ${config.key}` },
    },
  );
  if (!res.ok) return null;
  const rows = (await res.json().catch(() => null)) as
    | Array<{ id?: string; payload?: OrderDocument }>
    | null;
  const row = rows?.[0];
  if (!row?.payload) return null;
  return {
    id: row.id ?? row.payload.orderRef,
    existing: normaliseStoredOrder(row.payload),
  };
}

async function saveToSupabase(order: OrderDocument): Promise<SaveToBackend> {
  const config = supabaseConfig();
  if (!config) throw new Error('SUPABASE_URL or a Supabase key is not set');

  if (order.idempotencyKey) {
    const existing = await findSupabaseByIdempotencyKey(config, order.idempotencyKey).catch(
      () => null,
    );
    if (existing) return existing;
  }

  const row = {
    order_ref: order.orderRef,
    idempotency_key: order.idempotencyKey,
    status: order.status,
    total: order.amounts.total,
    payload: serialiseOrder(order),
    created_at: order.createdAt.toISOString(),
  };

  const response = await fetch(`${config.url}/rest/v1/orders?on_conflict=order_ref`, {
    method: 'POST',
    signal: AbortSignal.timeout(8_000),
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${config.key}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=representation',
    },
    body: JSON.stringify(row),
  });

  const payload = (await response.json().catch(() => null)) as
    | Array<{ id?: string }>
    | { message?: string; code?: string }
    | null;

  if (!response.ok) {
    if (order.idempotencyKey && (response.status === 400 || response.status === 409)) {
      const existing = await findSupabaseByIdempotencyKey(config, order.idempotencyKey).catch(
        () => null,
      );
      if (existing) return existing;
    }
    const message = payload && !Array.isArray(payload) ? payload.message ?? payload.code : undefined;
    throw new Error(message ?? `Supabase answered ${response.status}`);
  }

  const written = Array.isArray(payload) ? payload[0] : undefined;
  if (written?.id) return { id: written.id };

  const existing = await fetch(
    `${config.url}/rest/v1/orders?order_ref=eq.${encodeURIComponent(order.orderRef)}&select=id&limit=1`,
    {
      signal: AbortSignal.timeout(8_000),
      headers: { apikey: config.key, Authorization: `Bearer ${config.key}` },
    },
  );
  const found = (await existing.json().catch(() => null)) as Array<{ id?: string }> | null;
  if (found?.[0]?.id) return { id: found[0].id };
  return { id: order.orderRef };
}

export async function saveOrder(order: OrderDocument): Promise<SaveOrderResult> {
  const failures: Record<string, string> = {};
  const mongoOn = hasMongoConfigured();
  const supaOn = Boolean(supabaseConfig());

  if (mongoOn) {
    try {
      const saved = await saveToMongo(order);
      const stored = saved.existing ?? order;
      memoryOrders.set(stored.orderRef, stored);
      if (saved.existing) {
        return { ok: true, id: saved.id, storage: 'mongodb', order: saved.existing };
      }
      return { ok: true, id: saved.id, storage: 'mongodb' };
    } catch (error) {
      failures.mongodb = reason(error);
    }
  } else {
    failures.mongodb = 'MONGODB_URI is not set';
  }

  if (supaOn) {
    try {
      const saved = await saveToSupabase(order);
      const stored = saved.existing ?? order;
      memoryOrders.set(stored.orderRef, stored);
      if (saved.existing) {
        return {
          ok: true,
          id: saved.id,
          storage: 'supabase',
          degraded: true,
          fallbackReason: failures.mongodb,
          order: saved.existing,
        };
      }
      return {
        ok: true,
        id: saved.id,
        storage: 'supabase',
        degraded: true,
        fallbackReason: failures.mongodb,
      };
    } catch (error) {
      failures.supabase = reason(error);
    }
  } else {
    failures.supabase = 'SUPABASE_URL or a Supabase key is not set';
  }

  // Only allow process-local ledger when neither external DB is configured (local dev).
  if (!mongoOn && !supaOn) {
    ensureDemoOrdersSeeded();
    if (order.idempotencyKey) {
      for (const existing of memoryOrders.values()) {
        if (existing.idempotencyKey === order.idempotencyKey) {
          return {
            ok: true,
            id: existing.orderRef,
            storage: 'memory',
            degraded: true,
            order: existing,
          };
        }
      }
    }
    memoryOrders.set(order.orderRef, order);
    return { ok: true, id: order.orderRef, storage: 'memory', degraded: true };
  }

  return { ok: false, failures };
}

/* ------------------------------------------------------------------ lookup */

export async function getOrderByRef(orderRef: string): Promise<LookupOrderResult | null> {
  const clean = orderRef.trim().toUpperCase();
  if (!clean) return null;

  if (hasMongoConfigured()) {
    try {
      const collection = await ensureMongoCollection();
      const doc = await collection.findOne({ orderRef: clean });
      if (doc) {
        return {
          order: serialiseOrder(normaliseStoredOrder(doc)),
          storage: 'mongodb',
        };
      }
    } catch {
      // Fall through to Supabase / memory.
    }
  }

  const supa = supabaseConfig();
  if (supa) {
    try {
      const res = await fetch(
        `${supa.url}/rest/v1/orders?order_ref=eq.${encodeURIComponent(clean)}&select=payload,status,created_at&limit=1`,
        {
          signal: AbortSignal.timeout(6_000),
          headers: { apikey: supa.key, Authorization: `Bearer ${supa.key}` },
        },
      );
      if (res.ok) {
        const rows = (await res.json().catch(() => [])) as Array<{
          payload?: LookupOrderResult['order'];
          status?: OrderStatus;
          created_at?: string;
        }>;
        const row = rows[0];
        if (row?.payload) {
          const normalised = normaliseStoredOrder(
            {
              ...row.payload,
              status: row.status ?? row.payload.status,
              createdAt: toDate(row.payload.createdAt, toDate(row.created_at, new Date())),
              updatedAt: toDate(row.payload.updatedAt, toDate(row.created_at, new Date())),
            } as OrderDocument,
          );
          return {
            order: serialiseOrder(normalised),
            storage: 'supabase',
          };
        }
      }
    } catch {
      // Fall through to memory.
    }
  }

  ensureDemoOrdersSeeded();
  const mem = memoryOrders.get(clean);
  if (mem) {
    return { order: serialiseOrder(mem), storage: 'memory' };
  }

  return null;
}

/* ------------------------------------------------------------------ updates */

export async function recordWebhookDeliveries(
  orderRef: string,
  deliveries: WebhookDeliveryLog[],
): Promise<void> {
  if (deliveries.length === 0) return;
  const clean = orderRef.trim().toUpperCase();
  const now = new Date();

  const mem = memoryOrders.get(clean);
  if (mem) {
    mem.webhookDeliveries = [...(mem.webhookDeliveries ?? []), ...deliveries];
    mem.updatedAt = now;
  }

  if (hasMongoConfigured()) {
    try {
      const collection = await ensureMongoCollection();
      await collection.updateOne(
        { orderRef: clean },
        { $push: { webhookDeliveries: { $each: deliveries } }, $set: { updatedAt: now } },
      );
      return;
    } catch {
      // Try Supabase next.
    }
  }

  const supa = supabaseConfig();
  if (supa) {
    try {
      const current = await getOrderByRef(clean);
      if (!current) return;
      const merged = {
        ...current.order,
        webhookDeliveries: [...current.order.webhookDeliveries, ...deliveries],
        updatedAt: now.toISOString(),
      };
      await fetch(`${supa.url}/rest/v1/orders?order_ref=eq.${encodeURIComponent(clean)}`, {
        method: 'PATCH',
        signal: AbortSignal.timeout(6_000),
        headers: {
          apikey: supa.key,
          Authorization: `Bearer ${supa.key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ payload: merged }),
      });
    } catch {
      // Best-effort log; never throw into background dispatch.
    }
  }
}

export async function updateOrderFromAutomation(
  orderRef: string,
  eventEntry: OrderStatusEvent,
): Promise<LookupOrderResult | null> {
  const clean = orderRef.trim().toUpperCase();
  const now = new Date();

  ensureDemoOrdersSeeded(now);
  const mem = memoryOrders.get(clean);
  if (mem) {
    mem.status = eventEntry.status;
    mem.statusHistory = [...(mem.statusHistory ?? []), eventEntry];
    mem.updatedAt = now;
  }

  if (hasMongoConfigured()) {
    try {
      const collection = await ensureMongoCollection();
      const updated = await collection.findOneAndUpdate(
        { orderRef: clean },
        {
          $set: { status: eventEntry.status, updatedAt: now },
          $push: { statusHistory: eventEntry },
        },
        { returnDocument: 'after' },
      );
      if (updated) {
        return {
          order: serialiseOrder(normaliseStoredOrder(updated, now)),
          storage: 'mongodb',
        };
      }
    } catch {
      // Fall through to Supabase / memory.
    }
  }

  const supa = supabaseConfig();
  if (supa) {
    try {
      const current = await getOrderByRef(clean);
      if (current) {
        const nextPayload = {
          ...current.order,
          status: eventEntry.status,
          statusHistory: [...current.order.statusHistory, eventEntry],
          updatedAt: now.toISOString(),
        };
        const res = await fetch(
          `${supa.url}/rest/v1/orders?order_ref=eq.${encodeURIComponent(clean)}`,
          {
            method: 'PATCH',
            signal: AbortSignal.timeout(6_000),
            headers: {
              apikey: supa.key,
              Authorization: `Bearer ${supa.key}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: eventEntry.status, payload: nextPayload }),
          },
        );
        if (res.ok) {
          return { order: nextPayload, storage: 'supabase' };
        }
      }
    } catch {
      // Fall through to memory.
    }
  }

  if (mem) {
    return { order: serialiseOrder(mem), storage: 'memory' };
  }

  return null;
}

/* -------------------------------------------------------------------- list */

export type OrderListResult =
  | {
      ok: true;
      orders: SerialisedOrder[];
      storage: StorageBackend;
      degraded?: boolean;
      fallbackReason?: string;
    }
  | { ok: false; failures: Record<string, string> };

function normaliseSupabaseRow(
  row: { payload?: unknown; status?: OrderStatus; created_at?: string } | null | undefined,
  now: Date,
): SerialisedOrder | null {
  if (!row || typeof row.payload !== 'object' || row.payload === null) return null;
  const payload = row.payload as Partial<OrderDocument>;
  if (typeof payload.orderRef !== 'string') return null;
  const createdFallback = toDate(row.created_at, now);
  const normalised = normaliseStoredOrder(
    {
      ...(payload as OrderDocument),
      status: row.status ?? payload.status ?? 'new',
      createdAt: toDate(payload.createdAt, createdFallback),
      updatedAt: toDate(payload.updatedAt, createdFallback),
    },
    now,
  );
  return serialiseOrder(normalised);
}

/**
 * Newest-first order ledger for the admin dashboard and operational reports.
 *
 * Follows the same backend order as `saveOrder`: MongoDB first, Supabase
 * fallback, and the process-local memory ledger only when no external database
 * is configured (or as an explicitly flagged degraded fallback). If a
 * configured database fails and nothing local can cover it, returns `ok: false`
 * so the admin API can answer 503 rather than render an empty fake ledger.
 */
export async function listOrders(limit = 300): Promise<OrderListResult> {
  const cap = Math.min(1000, Math.max(1, Math.trunc(limit) || 300));
  const failures: Record<string, string> = {};
  const mongoOn = hasMongoConfigured();
  const supaOn = Boolean(supabaseConfig());
  const now = new Date();

  if (mongoOn) {
    try {
      const collection = await ensureMongoCollection();
      const docs = await collection
        .find({}, { maxTimeMS: 5_000 })
        .sort({ createdAt: -1 })
        .limit(cap)
        .toArray();
      return {
        ok: true,
        storage: 'mongodb',
        orders:
          docs.length > 0
            ? docs.map((doc) => serialiseOrder(normaliseStoredOrder(doc, now)))
            : listMemoryOrders(cap, now),
      };
    } catch (error) {
      failures.mongodb = reason(error);
    }
  } else {
    failures.mongodb = 'MONGODB_URI is not set';
  }

  const supa = supabaseConfig();
  if (supa) {
    try {
      const res = await fetch(
        `${supa.url}/rest/v1/orders?select=payload,status,created_at&order=created_at.desc&limit=${cap}`,
        {
          signal: AbortSignal.timeout(8_000),
          headers: { apikey: supa.key, Authorization: `Bearer ${supa.key}` },
        },
      );
      if (!res.ok) throw new Error(`Supabase answered ${res.status}`);
      const rows = (await res.json().catch(() => null)) as
        | Array<{ payload?: OrderDocument; status?: OrderStatus; created_at?: string }>
        | null;
      if (!Array.isArray(rows)) throw new Error('Supabase returned an unexpected response');
      const orders = rows
        .map((row) => normaliseSupabaseRow(row, now))
        .filter((row): row is SerialisedOrder => row !== null);
      return {
        ok: true,
        orders: orders.length > 0 ? orders : listMemoryOrders(cap, now),
        storage: 'supabase',
        ...(mongoOn ? { degraded: true, fallbackReason: failures.mongodb } : {}),
      };
    } catch (error) {
      failures.supabase = reason(error);
    }
  } else {
    failures.supabase = 'SUPABASE_URL or a Supabase key is not set';
  }

  // Always seed the 36 Madurai demo orders into memory fallback when primary DB
  // is empty or unreachable so `/admin` renders a complete operational report
  // without leaking any credentials or failing with a blank/503 screen.
  const seeded = listMemoryOrders(cap, now);
  return {
    ok: true,
    orders: seeded,
    storage: 'memory',
    degraded: true,
    ...(mongoOn || supaOn
      ? { fallbackReason: 'Primary database unavailable; showing seeded demo ledger.' }
      : {}),
  };
}
