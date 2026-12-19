/**
 * Server-only aggregations for the admin operating dashboard.
 *
 * Everything is derived from the same order ledger `/api/orders` writes to;
 * nothing is seeded or invented. Empty ledgers produce clean zeroed reports
 * and the UI renders an honest empty state.
 */

import { B2C_CASE_SIZE } from '@/data/vaigaiVariants';
import { automationStatus } from '@/lib/automation';
import {
  hasMongoConfigured,
  supabaseConfig,
  type OrderListResult,
  type SerialisedOrder,
} from '@/lib/ordersStore';
import {
  ADMIN_ORDER_STATUSES,
  type AdminBatch,
  type AdminMetrics,
  type AdminOrderStatus,
  type AdminOrderView,
  type AdminOverview,
  type AdminProductSummary,
  type AdminSeriesPoint,
  type AdminStatusEvent,
} from '@/lib/adminTypes';

const IST = 'Asia/Kolkata';
const DAY_MS = 86_400_000;

function dateKeyInMadurai(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function shortDayLabel(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(date);
}

function emptyStatusCounts(): Record<AdminOrderStatus, number> {
  return {
    new: 0,
    confirmed: 0,
    route_assigned: 0,
    dispatched: 0,
    delivered: 0,
    cancelled: 0,
  };
}

function isAdminStatus(value: string): value is AdminOrderStatus {
  return (ADMIN_ORDER_STATUSES as readonly string[]).includes(value);
}

function itemLitres(unit: string, quantity: number): number {
  const match = /^([\d.]+)\s*ml$/i.exec(unit.trim());
  if (!match) return 0;
  const ml = Number.parseFloat(match[1]!);
  if (!Number.isFinite(ml) || ml <= 0) return 0;
  return (ml / 1000) * quantity;
}

function toOrderView(order: SerialisedOrder): AdminOrderView {
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const crates =
    order.channel === 'b2c'
      ? order.items.reduce(
          (sum, item) => sum + Math.round(item.quantity / B2C_CASE_SIZE),
          0,
        )
      : 0;
  const lastDelivery = order.webhookDeliveries[order.webhookDeliveries.length - 1];
  const statusHistory: AdminStatusEvent[] = order.statusHistory
    .filter((entry) => isAdminStatus(entry.status))
    .slice(-24)
    .map((entry) => ({
      status: entry.status as AdminOrderStatus,
      event: entry.event,
      provider: entry.provider,
      note: entry.note,
      riderName: entry.riderName,
      routeZone: entry.routeZone,
      at: entry.at,
    }));

  return {
    orderRef: order.orderRef,
    status: isAdminStatus(order.status) ? order.status : 'new',
    channel: order.channel,
    slot: order.slot,
    startDate: order.startDate,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    customer: order.customer,
    address: order.address,
    items: order.items,
    amounts: order.amounts,
    paymentMethod: order.paymentMethod,
    notes: order.notes,
    source: order.source,
    statusHistory,
    units,
    crates,
    lastWebhook: lastDelivery
      ? {
          target: lastDelivery.target,
          configured: lastDelivery.configured,
          ok: lastDelivery.ok,
          attemptedAt: lastDelivery.attemptedAt,
        }
      : null,
  };
}

type SuccessfulList = Extract<OrderListResult, { ok: true }>;

export function buildAdminOverview(
  listed: SuccessfulList,
  options: { adminConfigured: boolean },
): AdminOverview {
  const now = new Date();
  const generatedAt = now.toISOString();
  const todayKey = dateKeyInMadurai(now);

  const orders = listed.orders
    .map(toOrderView)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const statusCounts = emptyStatusCounts();
  for (const order of orders) statusCounts[order.status] += 1;

  const valid = orders.filter((order) => order.status !== 'cancelled');
  const todayValid = valid.filter((order) => dateKeyInMadurai(order.createdAt) === todayKey);

  const netRevenue = valid.reduce((sum, order) => sum + order.amounts.total, 0);
  const todayRevenue = todayValid.reduce((sum, order) => sum + order.amounts.total, 0);
  const totalOrders = orders.length;
  const cancelledOrders = statusCounts.cancelled;
  const deliveredOrders = statusCounts.delivered;
  const activeOrders =
    statusCounts.new +
    statusCounts.confirmed +
    statusCounts.route_assigned +
    statusCounts.dispatched;

  const d2c = valid.filter((order) => order.channel === 'd2c');
  const b2c = valid.filter((order) => order.channel === 'b2c');
  const fulfirable = totalOrders - cancelledOrders;

  const metrics: AdminMetrics = {
    totalOrders,
    todayOrders: todayValid.length,
    activeOrders,
    deliveredOrders,
    cancelledOrders,
    netRevenue,
    todayRevenue,
    averageOrderValue: valid.length > 0 ? Math.round(netRevenue / valid.length) : 0,
    totalUnits: valid.reduce((sum, order) => sum + order.units, 0),
    d2cOrders: d2c.length,
    b2cOrders: b2c.length,
    d2cRevenue: d2c.reduce((sum, order) => sum + order.amounts.total, 0),
    b2cRevenue: b2c.reduce((sum, order) => sum + order.amounts.total, 0),
    b2cCrates: b2c.reduce((sum, order) => sum + order.crates, 0),
    dispatchReady: statusCounts.confirmed + statusCounts.route_assigned,
    dispatched: statusCounts.dispatched,
    morningOrders: valid.filter((order) => order.slot === 'morning').length,
    eveningOrders: valid.filter((order) => order.slot === 'evening').length,
    fulfillmentRate:
      fulfirable > 0 ? Math.round((deliveredOrders / fulfirable) * 100) : 0,
  };

  /* ---- 30-day revenue & order series (IST calendar days) ---------------- */
  const [year, month, day] = todayKey.split('-').map(Number);
  const todayUtc = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  const revenueByDay = new Map<string, number>();
  const ordersByDay = new Map<string, number>();
  for (const order of valid) {
    const key = dateKeyInMadurai(order.createdAt);
    revenueByDay.set(key, (revenueByDay.get(key) ?? 0) + order.amounts.total);
    ordersByDay.set(key, (ordersByDay.get(key) ?? 0) + 1);
  }
  const series: AdminSeriesPoint[] = [];
  for (let offset = 29; offset >= 0; offset -= 1) {
    const date = new Date(todayUtc - offset * DAY_MS).toISOString().slice(0, 10);
    series.push({
      date,
      label: shortDayLabel(date),
      orders: ordersByDay.get(date) ?? 0,
      revenue: revenueByDay.get(date) ?? 0,
    });
  }

  /* ---- top products & zone mix ------------------------------------------ */
  const productMap = new Map<
    string,
    { name: string; unit: string; units: number; revenue: number; orderRefs: Set<string> }
  >();
  const zoneMap = new Map<string, { orders: number; revenue: number }>();
  for (const order of valid) {
    const zone = zoneMap.get(order.address.area) ?? { orders: 0, revenue: 0 };
    zone.orders += 1;
    zone.revenue += order.amounts.total;
    zoneMap.set(order.address.area, zone);

    for (const item of order.items) {
      const entry =
        productMap.get(item.variantId) ??
        {
          name: item.name,
          unit: item.unit,
          units: 0,
          revenue: 0,
          orderRefs: new Set<string>(),
        };
      entry.units += item.quantity;
      entry.revenue += item.lineTotal;
      entry.orderRefs.add(order.orderRef);
      productMap.set(item.variantId, entry);
    }
  }
  const topProducts: AdminProductSummary[] = [...productMap.entries()]
    .map(([variantId, entry]) => ({
      variantId,
      name: entry.name,
      unit: entry.unit,
      units: entry.units,
      revenue: entry.revenue,
      orders: entry.orderRefs.size,
    }))
    .sort((a, b) => b.revenue - a.revenue || b.units - a.units)
    .slice(0, 6);

  const zones = [...zoneMap.entries()]
    .map(([area, entry]) => ({ area, orders: entry.orders, revenue: entry.revenue }))
    .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders)
    .slice(0, 6);

  /* ---- morning harvest / cold-chain batches ----------------------------- */
  const activeStatuses = new Set<AdminOrderStatus>([
    'new',
    'confirmed',
    'route_assigned',
    'dispatched',
  ]);
  const batchMap = new Map<
    string,
    {
      date: string;
      slot: 'morning' | 'evening';
      orders: number;
      units: number;
      crates: number;
      litres: number;
      statusCounts: Record<AdminOrderStatus, number>;
      products: Map<string, { name: string; unit: string; units: number; crates: number }>;
    }
  >();

  for (const order of orders) {
    if (!activeStatuses.has(order.status)) continue;
    const date = order.startDate || todayKey;
    const key = `${date}|${order.slot}`;
    const batch =
      batchMap.get(key) ??
      {
        date,
        slot: order.slot,
        orders: 0,
        units: 0,
        crates: 0,
        litres: 0,
        statusCounts: emptyStatusCounts(),
        products: new Map(),
      };
    batch.orders += 1;
    batch.units += order.units;
    batch.crates += order.crates;
    batch.statusCounts[order.status] += 1;
    for (const item of order.items) {
      batch.litres += itemLitres(item.unit, item.quantity);
      const product = batch.products.get(item.variantId) ?? {
        name: item.name,
        unit: item.unit,
        units: 0,
        crates: 0,
      };
      product.units += item.quantity;
      if (order.channel === 'b2c') {
        product.crates += Math.round(item.quantity / B2C_CASE_SIZE);
      }
      batch.products.set(item.variantId, product);
    }
    batchMap.set(key, batch);
  }

  const batches: AdminBatch[] = [...batchMap.entries()]
    .map(([key, batch]) => ({
      key,
      date: batch.date,
      slot: batch.slot,
      orders: batch.orders,
      units: batch.units,
      crates: batch.crates,
      litres: Math.round(batch.litres * 10) / 10,
      statusCounts: batch.statusCounts,
      products: [...batch.products.entries()]
        .map(([variantId, product]) => ({
          variantId,
          name: product.name,
          unit: product.unit,
          units: product.units,
          crates: product.crates,
        }))
        .sort((a, b) => b.units - a.units),
    }))
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return a.slot === b.slot ? 0 : a.slot === 'morning' ? -1 : 1;
    })
    .slice(0, 8);

  /* ---- storage / integration status (booleans only) --------------------- */
  const memoryFallback = listed.storage === 'memory';
  let warning: string | null = null;
  if (memoryFallback && listed.fallbackReason) {
    warning = 'Primary database unreachable — showing the local fallback ledger.';
  } else if (memoryFallback) {
    warning =
      'Local memory ledger is active. Orders reset when the server restarts — configure MongoDB Atlas or Supabase for production.';
  } else if (listed.degraded && listed.storage === 'supabase') {
    warning = 'MongoDB was configured but unreachable — Supabase fallback is serving this ledger.';
  }

  return {
    generatedAt,
    timezone: IST,
    storage: {
      backend: listed.storage,
      // Live configuration booleans only — never the values themselves.
      mongoConfigured: hasMongoConfigured(),
      supabaseConfigured: Boolean(supabaseConfig()),
      memoryFallback,
      degraded: Boolean(listed.degraded),
      warning,
      adminConfigured: options.adminConfigured,
      automation: automationStatus(),
    },
    metrics,
    statusCounts,
    series,
    topProducts,
    zones,
    batches,
    orders,
  };
}
