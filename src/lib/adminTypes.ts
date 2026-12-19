/**
 * Shared view types for the admin dashboard API and client components.
 * Type-only module: importing it never pulls server code into a bundle.
 */

export const ADMIN_ORDER_STATUSES = [
  'new',
  'confirmed',
  'route_assigned',
  'dispatched',
  'delivered',
  'cancelled',
] as const;

export type AdminOrderStatus = (typeof ADMIN_ORDER_STATUSES)[number];

export type AdminStatus = AdminOrderStatus;

export type AdminOrderLine = {
  variantId: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type AdminStatusEvent = {
  status: AdminOrderStatus;
  event: string;
  provider?: string;
  note?: string;
  riderName?: string;
  routeZone?: string;
  at: string;
};

export type AdminOrderView = {
  orderRef: string;
  status: AdminOrderStatus;
  channel: 'd2c' | 'b2c';
  slot: 'morning' | 'evening';
  startDate: string;
  createdAt: string;
  updatedAt: string;
  customer: {
    name: string;
    phone: string;
    business: string | null;
    email: string | null;
  };
  address: {
    line1: string;
    line2: string | null;
    area: string;
    city: string;
    pincode: string;
    landmark: string | null;
  };
  items: AdminOrderLine[];
  amounts: {
    currency: 'INR';
    subtotal: number;
    discount: number;
    delivery: number;
    total: number;
    taxIncluded: true;
  };
  paymentMethod: 'cod' | 'upi' | 'online';
  notes: string | null;
  source: string;
  statusHistory: AdminStatusEvent[];
  /** Total bottles/jars in the order. */
  units: number;
  /** Whole cafe crates (6 bottles each) for B2B/B2C orders; 0 for D2C. */
  crates: number;
  /** Most recent webhook attempt, if any, for the ledger row dot. */
  lastWebhook: {
    target: 'n8n' | 'zapier';
    configured: boolean;
    ok: boolean;
    attemptedAt: string;
  } | null;
};

export type AdminMetrics = {
  totalOrders: number;
  todayOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  netRevenue: number;
  todayRevenue: number;
  averageOrderValue: number;
  totalUnits: number;
  d2cOrders: number;
  b2cOrders: number;
  d2cRevenue: number;
  b2cRevenue: number;
  b2cCrates: number;
  dispatchReady: number;
  dispatched: number;
  morningOrders: number;
  eveningOrders: number;
  fulfillmentRate: number;
};

export type AdminSeriesPoint = {
  date: string;
  label: string;
  orders: number;
  revenue: number;
};

export type AdminProductSummary = {
  variantId: string;
  name: string;
  unit: string;
  units: number;
  revenue: number;
  orders: number;
};

export type AdminBatchProduct = {
  variantId: string;
  name: string;
  unit: string;
  units: number;
  crates: number;
};

export type AdminBatch = {
  key: string;
  date: string;
  slot: 'morning' | 'evening';
  orders: number;
  units: number;
  crates: number;
  litres: number;
  statusCounts: Record<AdminOrderStatus, number>;
  products: AdminBatchProduct[];
};

export type AdminStorageInfo = {
  backend: 'mongodb' | 'supabase' | 'memory';
  mongoConfigured: boolean;
  supabaseConfigured: boolean;
  memoryFallback: boolean;
  degraded: boolean;
  warning: string | null;
  adminConfigured: boolean;
  automation: {
    n8nConfigured: boolean;
    zapierConfigured: boolean;
    targetsConfigured: boolean;
    secretConfigured: boolean;
  };
};

export type AdminOverview = {
  generatedAt: string;
  timezone: 'Asia/Kolkata';
  storage: AdminStorageInfo;
  metrics: AdminMetrics;
  statusCounts: Record<AdminOrderStatus, number>;
  series: AdminSeriesPoint[];
  topProducts: AdminProductSummary[];
  zones: Array<{ area: string; orders: number; revenue: number }>;
  batches: AdminBatch[];
  orders: AdminOrderView[];
};

export type AdminOverviewResponse =
  | { ok: true; overview: AdminOverview }
  | { ok: false; error: string; message?: string };

export type AdminOrderUpdateResponse =
  | {
      ok: true;
      storage: string;
      order: {
        orderRef: string;
        status: AdminOrderStatus;
        updatedAt: string;
        statusHistory: AdminStatusEvent[];
      };
    }
  | { ok: false; error: string; message?: string; errors?: string[] };
