/**
 * Deterministic demo order dataset for the Madurai Farm OS admin dashboard.
 *
 * Used strictly as a fallback when the active order ledger has zero live orders
 * yet, so KPIs, the 30-day revenue rhythm chart, status pipeline, harvest &
 * cold-chain batches, and live order drawer render a realistic Madurai dairy
 * report immediately. As soon as real orders exist in MongoDB or Supabase, the
 * live database ledger takes over automatically.
 */

import {
  B2C_CASE_SIZE,
  PACK_SAVING,
  PACK_SIZE,
  VARIANT_BY_ID,
  priceFor,
  type SalesChannel,
  type VaigaiVariantId,
} from '@/data/vaigaiVariants';
import type {
  OrderDocument,
  OrderLine,
  OrderStatus,
  OrderStatusEvent,
} from '@/lib/ordersStore';

const IST_TIMEZONE = 'Asia/Kolkata';
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

type DemoLineSpec = readonly [variantId: VaigaiVariantId, quantity: number];

type DemoOrderSpec = {
  readonly code: string;
  readonly daysAgo: number;
  readonly hourOffset: number;
  readonly startOffsetDays: number;
  readonly slot: 'morning' | 'evening';
  readonly status: OrderStatus;
  readonly channel: SalesChannel;
  readonly paymentMethod: 'upi' | 'cod' | 'online';
  readonly customerName: string;
  readonly business: string | null;
  readonly phone: string;
  readonly email: string | null;
  readonly line1: string;
  readonly area: string;
  readonly pincode: string;
  readonly landmark: string | null;
  readonly riderName?: string;
  readonly routeZone?: string;
  readonly notes?: string;
  readonly items: readonly DemoLineSpec[];
};

const DEMO_SPECS: readonly DemoOrderSpec[] = [
  /* --------------------------- Today (6 orders) -------------------------- */
  {
    code: 'VG-MDU-2436',
    daysAgo: 0,
    hourOffset: 1,
    startOffsetDays: 1,
    slot: 'morning',
    status: 'new',
    channel: 'b2c',
    paymentMethod: 'upi',
    customerName: 'Karthik Sundaram',
    business: 'Meenakshi Filter Coffee Bar',
    phone: '+91 98421 00136',
    email: 'orders@meenakshibrew.in',
    line1: '18 West Tower Street',
    area: 'Tallakulam',
    pincode: '625002',
    landmark: 'Near Tamukkam Ground',
    notes: 'Deliver chilled crates before 5:15 AM opening prep.',
    items: [
      ['a2-milk', 4 * B2C_CASE_SIZE],
      ['badam-milk', 2 * B2C_CASE_SIZE],
      ['farm-curd', 1 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2435',
    daysAgo: 0,
    hourOffset: 2,
    startOffsetDays: 1,
    slot: 'morning',
    status: 'new',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Revathi Balasubramanian',
    business: null,
    phone: '+91 98421 00135',
    email: 'revathi.bala@example.in',
    line1: '42 HIG Main Road',
    area: 'Anna Nagar',
    pincode: '625020',
    landmark: 'Opposite Ambiga Theatre',
    notes: 'Leave glass bottles inside the shaded gate box.',
    items: [
      ['a2-milk', 2],
      ['farm-curd', 1],
      ['cow-ghee', 1],
    ],
  },
  {
    code: 'VG-MDU-2434',
    daysAgo: 0,
    hourOffset: 3,
    startOffsetDays: 0,
    slot: 'evening',
    status: 'confirmed',
    channel: 'd2c',
    paymentMethod: 'online',
    customerName: 'Prakash Narayanan',
    business: null,
    phone: '+91 98421 00134',
    email: 'prakash.n@example.in',
    line1: '14 Lake View Avenue',
    area: 'KK Nagar',
    pincode: '625020',
    landmark: 'Near Vandiyur Park Gate',
    items: [
      ['badam-milk', 2],
      ['rose-milk', 2],
      ['fresh-butter', 1],
    ],
  },
  {
    code: 'VG-MDU-2433',
    daysAgo: 0,
    hourOffset: 4,
    startOffsetDays: 1,
    slot: 'morning',
    status: 'confirmed',
    channel: 'b2c',
    paymentMethod: 'online',
    customerName: 'Senthil Murugan',
    business: 'Vaigai Brew House',
    phone: '+91 98421 00133',
    email: 'supply@vaigaibrew.in',
    line1: '77 Alagar Kovil Main Rd',
    area: 'Goripalayam',
    pincode: '625002',
    landmark: 'Beside American College Gate',
    notes: 'Collect 5 empty return crates from rear kitchen.',
    items: [
      ['a2-milk', 3 * B2C_CASE_SIZE],
      ['rose-milk', 2 * B2C_CASE_SIZE],
      ['fresh-butter', 1 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2432',
    daysAgo: 0,
    hourOffset: 5,
    startOffsetDays: 0,
    slot: 'evening',
    status: 'route_assigned',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Anitha Rajendran',
    business: null,
    phone: '+91 98421 00132',
    email: null,
    line1: '9 East Masi Street',
    area: 'Teppakulam',
    pincode: '625009',
    landmark: 'Near Mariamman Tank North',
    riderName: 'Muthuvel P.',
    routeZone: 'Teppakulam Loop',
    items: [
      ['a2-milk', 3],
      ['badam-milk', 2],
    ],
  },
  {
    code: 'VG-MDU-2431',
    daysAgo: 0,
    hourOffset: 6,
    startOffsetDays: 0,
    slot: 'morning',
    status: 'dispatched',
    channel: 'd2c',
    paymentMethod: 'cod',
    customerName: 'Vigneshwaran K.',
    business: null,
    phone: '+91 98421 00131',
    email: null,
    line1: '108 3rd Stop, GST Road',
    area: 'Thirunagar',
    pincode: '625006',
    landmark: 'Near Pandian Park',
    riderName: 'Saravanan R.',
    routeZone: 'Thirunagar South',
    items: [
      ['a2-milk', 2],
      ['fresh-carton', 2],
      ['farm-curd', 1],
    ],
  },

  /* ------------------------- Yesterday (4 orders) ------------------------ */
  {
    code: 'VG-MDU-2430',
    daysAgo: 1,
    hourOffset: 3,
    startOffsetDays: 1,
    slot: 'morning',
    status: 'new',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Deepa Krishnan',
    business: null,
    phone: '+91 98421 00130',
    email: 'deepa.k@example.in',
    line1: '27 80 Feet Road',
    area: 'Anna Nagar',
    pincode: '625020',
    landmark: 'Near Suguna Store',
    items: [
      ['cow-ghee', 2],
      ['a2-milk', 2],
    ],
  },
  {
    code: 'VG-MDU-2429',
    daysAgo: 1,
    hourOffset: 5,
    startOffsetDays: 1,
    slot: 'morning',
    status: 'route_assigned',
    channel: 'b2c',
    paymentMethod: 'online',
    customerName: 'Meenakshi Sundaram',
    business: 'Madurai Heritage Tiffin',
    phone: '+91 98421 00129',
    email: 'kitchen@heritagetiffin.in',
    line1: '54 Gokhale Road',
    area: 'Tallakulam',
    pincode: '625002',
    landmark: 'Next to Gandhi Museum',
    riderName: 'Selvam K.',
    routeZone: 'Tallakulam Commercial',
    notes: 'Needs bilona ghee jars sealed for pongal counter.',
    items: [
      ['a2-milk', 3 * B2C_CASE_SIZE],
      ['farm-curd', 2 * B2C_CASE_SIZE],
      ['cow-ghee', 1 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2428',
    daysAgo: 1,
    hourOffset: 8,
    startOffsetDays: 0,
    slot: 'morning',
    status: 'dispatched',
    channel: 'b2c',
    paymentMethod: 'upi',
    customerName: 'Aravindhan S.',
    business: 'Anna Nagar Bake & Brew',
    phone: '+91 98421 00128',
    email: 'bakebrew@example.in',
    line1: '63 LIG Colony Cross',
    area: 'Anna Nagar',
    pincode: '625020',
    landmark: 'Near Apollo Signal',
    riderName: 'Balamurugan T.',
    routeZone: 'Anna Nagar North',
    items: [
      ['a2-milk', 2 * B2C_CASE_SIZE],
      ['fresh-butter', 2 * B2C_CASE_SIZE],
      ['badam-milk', 1 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2427',
    daysAgo: 1,
    hourOffset: 11,
    startOffsetDays: 1,
    slot: 'evening',
    status: 'confirmed',
    channel: 'd2c',
    paymentMethod: 'cod',
    customerName: 'Lakshmi Priya M.',
    business: null,
    phone: '+91 98421 00127',
    email: null,
    line1: '19 Kamarajar Salai',
    area: 'Teppakulam',
    pincode: '625009',
    landmark: 'Opposite Sourashtra High School',
    items: [
      ['rose-milk', 3],
      ['badam-milk', 2],
    ],
  },

  /* -------------------------- 2 Days Ago (3 orders) ---------------------- */
  {
    code: 'VG-MDU-2426',
    daysAgo: 2,
    hourOffset: 2,
    startOffsetDays: 1,
    slot: 'morning',
    status: 'confirmed',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Ramesh Kannan',
    business: null,
    phone: '+91 98421 00126',
    email: 'ramesh.kannan@example.in',
    line1: '81 Anna Bus Stand Link',
    area: 'KK Nagar',
    pincode: '625020',
    landmark: 'Near Mattuthavani Arch',
    items: [
      ['a2-milk', 3],
      ['farm-curd', 2],
      ['fresh-butter', 1],
    ],
  },
  {
    code: 'VG-MDU-2425',
    daysAgo: 2,
    hourOffset: 6,
    startOffsetDays: 1,
    slot: 'evening',
    status: 'route_assigned',
    channel: 'b2c',
    paymentMethod: 'online',
    customerName: 'Natarajan V.',
    business: 'Temple City Roasters',
    phone: '+91 98421 00125',
    email: 'purchasing@templecityroasters.in',
    line1: '31 Bypass Service Lane',
    area: 'Goripalayam',
    pincode: '625002',
    landmark: 'Near Vaigai North Bank',
    riderName: 'Selvam K.',
    routeZone: 'Goripalayam Express',
    items: [
      ['a2-milk', 4 * B2C_CASE_SIZE],
      ['fresh-carton', 2 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2424',
    daysAgo: 2,
    hourOffset: 9,
    startOffsetDays: 0,
    slot: 'evening',
    status: 'dispatched',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Subhashini Devi',
    business: null,
    phone: '+91 98421 00124',
    email: null,
    line1: '11 Pandikoil Ring Road',
    area: 'KK Nagar',
    pincode: '625020',
    landmark: 'Near Milanem Mall',
    riderName: 'Balamurugan T.',
    routeZone: 'KK Nagar East',
    items: [
      ['cow-ghee', 1],
      ['badam-milk', 2],
      ['farm-curd', 1],
    ],
  },

  /* -------------------------- 3 Days Ago (3 orders) ---------------------- */
  {
    code: 'VG-MDU-2423',
    daysAgo: 3,
    hourOffset: 3,
    startOffsetDays: 2,
    slot: 'morning',
    status: 'new',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Sivakumar P.',
    business: null,
    phone: '+91 98421 00123',
    email: null,
    line1: '52 Nehru Nagar 2nd St',
    area: 'Thirunagar',
    pincode: '625006',
    landmark: 'Near Anna Park',
    items: [
      ['a2-milk', 2],
      ['rose-milk', 2],
      ['fresh-carton', 2],
    ],
  },
  {
    code: 'VG-MDU-2422',
    daysAgo: 3,
    hourOffset: 7,
    startOffsetDays: 2,
    slot: 'morning',
    status: 'confirmed',
    channel: 'b2c',
    paymentMethod: 'online',
    customerName: 'Ganesan Pillai',
    business: 'Koodal Coffee Works',
    phone: '+91 98421 00122',
    email: 'koodalcoffee@example.in',
    line1: '104 South Avani Moola St',
    area: 'Teppakulam',
    pincode: '625009',
    landmark: 'Near Vilakkuthoon',
    items: [
      ['a2-milk', 3 * B2C_CASE_SIZE],
      ['badam-milk', 2 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2421',
    daysAgo: 3,
    hourOffset: 10,
    startOffsetDays: -1,
    slot: 'morning',
    status: 'delivered',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Gayathri Venkat',
    business: null,
    phone: '+91 98421 00121',
    email: 'gayathri.v@example.in',
    line1: '15 Sathamangalam Main Rd',
    area: 'Anna Nagar',
    pincode: '625020',
    landmark: 'Near Cinipriya Complex',
    riderName: 'Balamurugan T.',
    routeZone: 'Anna Nagar North',
    items: [
      ['a2-milk', 3],
      ['cow-ghee', 1],
    ],
  },

  /* ------------------------- 4–5 Days Ago (4 orders) --------------------- */
  {
    code: 'VG-MDU-2420',
    daysAgo: 4,
    hourOffset: 2,
    startOffsetDays: 1,
    slot: 'morning',
    status: 'route_assigned',
    channel: 'd2c',
    paymentMethod: 'online',
    customerName: 'Harishankar B.',
    business: null,
    phone: '+91 98421 00120',
    email: null,
    line1: '38 Reserve Line Road',
    area: 'Tallakulam',
    pincode: '625002',
    landmark: 'Near Race Course Colony',
    riderName: 'Selvam K.',
    routeZone: 'Tallakulam North',
    items: [
      ['a2-milk', 2],
      ['farm-curd', 2],
      ['fresh-butter', 1],
    ],
  },
  {
    code: 'VG-MDU-2419',
    daysAgo: 4,
    hourOffset: 6,
    startOffsetDays: -2,
    slot: 'morning',
    status: 'delivered',
    channel: 'b2c',
    paymentMethod: 'online',
    customerName: 'Murugesan T.',
    business: 'Sree Murugan Mess & Tiffin',
    phone: '+91 98421 00119',
    email: 'muruganmess@example.in',
    line1: '89 Panagal Road',
    area: 'Goripalayam',
    pincode: '625002',
    landmark: 'Near Rajaji Hospital Gate',
    riderName: 'Selvam K.',
    routeZone: 'Goripalayam Express',
    items: [
      ['a2-milk', 3 * B2C_CASE_SIZE],
      ['farm-curd', 3 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2418',
    daysAgo: 5,
    hourOffset: 4,
    startOffsetDays: 0,
    slot: 'morning',
    status: 'dispatched',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Kavitha Selvaraj',
    business: null,
    phone: '+91 98421 00118',
    email: 'kavitha.s@example.in',
    line1: '24 Sundaram Park Lane',
    area: 'KK Nagar',
    pincode: '625020',
    landmark: 'Near Wakf Board College',
    riderName: 'Balamurugan T.',
    routeZone: 'KK Nagar East',
    items: [
      ['badam-milk', 3],
      ['rose-milk', 3],
    ],
  },
  {
    code: 'VG-MDU-2417',
    daysAgo: 5,
    hourOffset: 9,
    startOffsetDays: -3,
    slot: 'evening',
    status: 'cancelled',
    channel: 'd2c',
    paymentMethod: 'cod',
    customerName: 'Arjun Prakash',
    business: null,
    phone: '+91 98421 00117',
    email: null,
    line1: '72 Bharathi Ula Road',
    area: 'Tallakulam',
    pincode: '625002',
    landmark: 'Near Vishal De Mall',
    notes: 'Customer travelled out of Madurai; paused until next Monday.',
    items: [
      ['a2-milk', 2],
      ['farm-curd', 1],
    ],
  },

  /* ------------------------- 6–8 Days Ago (5 orders) --------------------- */
  {
    code: 'VG-MDU-2416',
    daysAgo: 6,
    hourOffset: 3,
    startOffsetDays: 2,
    slot: 'morning',
    status: 'new',
    channel: 'b2c',
    paymentMethod: 'online',
    customerName: 'Rajaraman C.',
    business: 'Lotus Courtyard Hotel',
    phone: '+91 98421 00116',
    email: 'fnb@lotuscourtyard.in',
    line1: '120 Ring Road Junction',
    area: 'KK Nagar',
    pincode: '625020',
    landmark: 'Near High Court Bench',
    notes: 'Breakfast buffet A2 milk & butter replenishment.',
    items: [
      ['a2-milk', 4 * B2C_CASE_SIZE],
      ['fresh-butter', 2 * B2C_CASE_SIZE],
      ['cow-ghee', 1 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2415',
    daysAgo: 6,
    hourOffset: 7,
    startOffsetDays: -4,
    slot: 'morning',
    status: 'delivered',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Nandhini Moorthy',
    business: null,
    phone: '+91 98421 00115',
    email: null,
    line1: '6 West Cross Street',
    area: 'Anna Nagar',
    pincode: '625020',
    landmark: 'Near Kuruvikaran Salai',
    riderName: 'Balamurugan T.',
    routeZone: 'Anna Nagar North',
    items: [
      ['a2-milk', 3],
      ['fresh-butter', 1],
      ['farm-curd', 1],
    ],
  },
  {
    code: 'VG-MDU-2414',
    daysAgo: 7,
    hourOffset: 2,
    startOffsetDays: 1,
    slot: 'evening',
    status: 'confirmed',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Saravanan Natarajan',
    business: null,
    phone: '+91 98421 00114',
    email: null,
    line1: '45 Subramaniapuram 4th St',
    area: 'Thirunagar',
    pincode: '625006',
    landmark: 'Near Vasantha Nagar Bus Stop',
    items: [
      ['cow-ghee', 1],
      ['a2-milk', 2],
      ['rose-milk', 2],
    ],
  },
  {
    code: 'VG-MDU-2413',
    daysAgo: 7,
    hourOffset: 8,
    startOffsetDays: -5,
    slot: 'morning',
    status: 'delivered',
    channel: 'b2c',
    paymentMethod: 'online',
    customerName: 'Jeyakumar R.',
    business: 'Goripalayam Chai & Milk Bar',
    phone: '+91 98421 00113',
    email: 'chai@goripalayam.in',
    line1: '29 Albert Victor Bridge Rd',
    area: 'Goripalayam',
    pincode: '625002',
    landmark: 'Near Thevar Statue',
    riderName: 'Selvam K.',
    routeZone: 'Goripalayam Express',
    items: [
      ['a2-milk', 3 * B2C_CASE_SIZE],
      ['badam-milk', 2 * B2C_CASE_SIZE],
      ['rose-milk', 2 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2412',
    daysAgo: 8,
    hourOffset: 5,
    startOffsetDays: -6,
    slot: 'morning',
    status: 'delivered',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Meera Chandrasekar',
    business: null,
    phone: '+91 98421 00112',
    email: 'meera.c@example.in',
    line1: '33 Chokkikulam Main Rd',
    area: 'Tallakulam',
    pincode: '625002',
    landmark: 'Near Lady Doak College',
    riderName: 'Selvam K.',
    routeZone: 'Tallakulam North',
    items: [
      ['a2-milk', 2],
      ['cow-ghee', 1],
      ['badam-milk', 1],
    ],
  },

  /* ------------------------ 9–12 Days Ago (5 orders) --------------------- */
  {
    code: 'VG-MDU-2411',
    daysAgo: 9,
    hourOffset: 3,
    startOffsetDays: 2,
    slot: 'morning',
    status: 'route_assigned',
    channel: 'd2c',
    paymentMethod: 'online',
    customerName: 'Balaji Sundar',
    business: null,
    phone: '+91 98421 00111',
    email: null,
    line1: '17 Vandiyur Main Road',
    area: 'Anna Nagar',
    pincode: '625020',
    landmark: 'Near Sivagangai Ring Road',
    riderName: 'Balamurugan T.',
    routeZone: 'Anna Nagar East',
    items: [
      ['a2-milk', 3],
      ['farm-curd', 2],
    ],
  },
  {
    code: 'VG-MDU-2410',
    daysAgo: 9,
    hourOffset: 7,
    startOffsetDays: -7,
    slot: 'morning',
    status: 'delivered',
    channel: 'b2c',
    paymentMethod: 'online',
    customerName: 'Sangeetha Mohan',
    business: 'KK Nagar Bakery Studio',
    phone: '+91 98421 00110',
    email: 'studio@kknagarbakery.in',
    line1: '91 80 Feet Link Road',
    area: 'KK Nagar',
    pincode: '625020',
    landmark: 'Opposite Aravind Eye Clinic',
    riderName: 'Balamurugan T.',
    routeZone: 'KK Nagar East',
    items: [
      ['fresh-butter', 2 * B2C_CASE_SIZE],
      ['a2-milk', 2 * B2C_CASE_SIZE],
      ['fresh-carton', 2 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2409',
    daysAgo: 10,
    hourOffset: 4,
    startOffsetDays: -8,
    slot: 'evening',
    status: 'delivered',
    channel: 'd2c',
    paymentMethod: 'cod',
    customerName: 'Thirumalai V.',
    business: null,
    phone: '+91 98421 00109',
    email: null,
    line1: '8 Teppakulam South Street',
    area: 'Teppakulam',
    pincode: '625009',
    landmark: 'Near Thiagarajar College Road',
    riderName: 'Muthuvel P.',
    routeZone: 'Teppakulam Loop',
    items: [
      ['badam-milk', 2],
      ['rose-milk', 2],
      ['fresh-carton', 2],
    ],
  },
  {
    code: 'VG-MDU-2408',
    daysAgo: 11,
    hourOffset: 6,
    startOffsetDays: -9,
    slot: 'morning',
    status: 'delivered',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Divya Bharathi S.',
    business: null,
    phone: '+91 98421 00108',
    email: 'divya.b@example.in',
    line1: '58 Pasumalai Foot Hills',
    area: 'Thirunagar',
    pincode: '625006',
    landmark: 'Near Thiagarajar Engg Gate',
    riderName: 'Saravanan R.',
    routeZone: 'Thirunagar South',
    items: [
      ['cow-ghee', 2],
      ['farm-curd', 2],
    ],
  },
  {
    code: 'VG-MDU-2407',
    daysAgo: 12,
    hourOffset: 5,
    startOffsetDays: -10,
    slot: 'morning',
    status: 'delivered',
    channel: 'b2c',
    paymentMethod: 'online',
    customerName: 'Pandiarajan K.',
    business: 'Thirunagar Sweets & Dairy',
    phone: '+91 98421 00107',
    email: 'orders@thirunagarsweets.in',
    line1: '122 2nd Stop Main Road',
    area: 'Thirunagar',
    pincode: '625006',
    landmark: 'Near Bank of Baroda',
    riderName: 'Saravanan R.',
    routeZone: 'Thirunagar South',
    items: [
      ['a2-milk', 3 * B2C_CASE_SIZE],
      ['cow-ghee', 1 * B2C_CASE_SIZE],
      ['badam-milk', 1 * B2C_CASE_SIZE],
    ],
  },

  /* ----------------------- 13–18 Days Ago (6 orders) --------------------- */
  {
    code: 'VG-MDU-2406',
    daysAgo: 13,
    hourOffset: 4,
    startOffsetDays: -11,
    slot: 'morning',
    status: 'delivered',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Uma Maheswari',
    business: null,
    phone: '+91 98421 00106',
    email: null,
    line1: '22 K.K. Nagar West 3rd St',
    area: 'KK Nagar',
    pincode: '625020',
    landmark: 'Near Sundaram Theatre',
    riderName: 'Balamurugan T.',
    routeZone: 'KK Nagar West',
    items: [
      ['a2-milk', 3],
      ['badam-milk', 1],
      ['farm-curd', 1],
    ],
  },
  {
    code: 'VG-MDU-2405',
    daysAgo: 14,
    hourOffset: 7,
    startOffsetDays: -12,
    slot: 'evening',
    status: 'cancelled',
    channel: 'd2c',
    paymentMethod: 'cod',
    customerName: 'Dinesh Kumar R.',
    business: null,
    phone: '+91 98421 00105',
    email: null,
    line1: '40 Alagappan Nagar',
    area: 'Teppakulam',
    pincode: '625009',
    landmark: 'Near Munichalai Junction',
    notes: 'Duplicate order placed by mistake; consolidated into family pack.',
    items: [
      ['fresh-carton', 2],
      ['rose-milk', 1],
    ],
  },
  {
    code: 'VG-MDU-2404',
    daysAgo: 15,
    hourOffset: 3,
    startOffsetDays: -13,
    slot: 'morning',
    status: 'delivered',
    channel: 'b2c',
    paymentMethod: 'online',
    customerName: 'Velmurugan A.',
    business: 'Tallakulam Estate Cafe',
    phone: '+91 98421 00104',
    email: 'estatecafe@example.in',
    line1: '11 Outpost Main Road',
    area: 'Tallakulam',
    pincode: '625002',
    landmark: 'Near Periyar Statue',
    riderName: 'Selvam K.',
    routeZone: 'Tallakulam Commercial',
    items: [
      ['a2-milk', 3 * B2C_CASE_SIZE],
      ['rose-milk', 1 * B2C_CASE_SIZE],
      ['fresh-butter', 1 * B2C_CASE_SIZE],
    ],
  },
  {
    code: 'VG-MDU-2403',
    daysAgo: 16,
    hourOffset: 5,
    startOffsetDays: -14,
    slot: 'morning',
    status: 'delivered',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Padmavathi R.',
    business: null,
    phone: '+91 98421 00103',
    email: null,
    line1: '67 Anna Nagar 4th Main',
    area: 'Anna Nagar',
    pincode: '625020',
    landmark: 'Near Vikram Hospital',
    riderName: 'Balamurugan T.',
    routeZone: 'Anna Nagar North',
    items: [
      ['cow-ghee', 1],
      ['a2-milk', 2],
      ['fresh-butter', 1],
    ],
  },
  {
    code: 'VG-MDU-2402',
    daysAgo: 17,
    hourOffset: 6,
    startOffsetDays: -15,
    slot: 'evening',
    status: 'delivered',
    channel: 'd2c',
    paymentMethod: 'upi',
    customerName: 'Manikandan S.',
    business: null,
    phone: '+91 98421 00102',
    email: null,
    line1: '16 Narimedu Cross Street',
    area: 'Goripalayam',
    pincode: '625002',
    landmark: 'Near BB Kulam Park',
    riderName: 'Selvam K.',
    routeZone: 'Goripalayam Express',
    items: [
      ['badam-milk', 3],
      ['farm-curd', 2],
    ],
  },
  {
    code: 'VG-MDU-2401',
    daysAgo: 18,
    hourOffset: 4,
    startOffsetDays: -16,
    slot: 'morning',
    status: 'delivered',
    channel: 'd2c',
    paymentMethod: 'online',
    customerName: 'Shanmugapriya N.',
    business: null,
    phone: '+91 98421 00101',
    email: 'priya.shanmugam@example.in',
    line1: '29 Meenakshi Nagar',
    area: 'Anna Nagar',
    pincode: '625020',
    landmark: 'Near Mattuthavani Lake',
    riderName: 'Balamurugan T.',
    routeZone: 'Anna Nagar East',
    items: [
      ['a2-milk', 3],
      ['rose-milk', 2],
      ['cow-ghee', 1],
    ],
  },
];

function maduraiDateKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function shiftDateKey(baseKey: string, deltaDays: number): string {
  const [y, m, d] = baseKey.split('-').map(Number);
  const utc = Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1) + deltaDays * DAY_MS;
  return new Date(utc).toISOString().slice(0, 10);
}

function maduraiDayStartMs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  // IST is UTC+05:30 (19,800,000 ms ahead of UTC).
  return Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1) - 19_800_000;
}

function buildStatusHistory(
  spec: DemoOrderSpec,
  createdAt: Date,
  now: Date,
): { history: OrderStatusEvent[]; updatedAt: Date } {
  const history: OrderStatusEvent[] = [
    {
      status: 'new',
      event: 'order.created',
      provider: 'storefront',
      note:
        spec.channel === 'b2c'
          ? 'Wholesale crate order received at Vaigai Farm desk.'
          : 'Home doorstep order received at Vaigai Farm desk.',
      at: createdAt.toISOString(),
    },
  ];

  const stepAt = (minutesAfter: number) =>
    new Date(Math.min(now.getTime(), createdAt.getTime() + minutesAfter * 60_000));

  if (spec.status === 'cancelled') {
    const cancelledAt = stepAt(42);
    history.push({
      status: 'cancelled',
      event: 'admin.status_update',
      provider: 'admin',
      note: spec.notes ?? 'Order cancelled at customer request.',
      at: cancelledAt.toISOString(),
    });
    return { history, updatedAt: cancelledAt };
  }

  const progression: readonly OrderStatus[] = [
    'new',
    'confirmed',
    'route_assigned',
    'dispatched',
    'delivered',
  ];
  const targetIndex = progression.indexOf(spec.status);
  let lastAt = createdAt;

  if (targetIndex >= 1) {
    lastAt = stepAt(28);
    history.push({
      status: 'confirmed',
      event: 'admin.status_update',
      provider: 'admin',
      note: 'Batch confirmed for 4°C cold-chain bottling.',
      at: lastAt.toISOString(),
    });
  }

  if (targetIndex >= 2) {
    lastAt = stepAt(75);
    history.push({
      status: 'route_assigned',
      event: 'admin.status_update',
      provider: 'admin',
      note: `Assigned to ${spec.routeZone ?? `${spec.area} Route`}.`,
      riderName: spec.riderName ?? 'Balamurugan T.',
      routeZone: spec.routeZone ?? `${spec.area} Loop`,
      at: lastAt.toISOString(),
    });
  }

  if (targetIndex >= 3) {
    lastAt = stepAt(155);
    history.push({
      status: 'dispatched',
      event: 'automation.dispatched',
      provider: 'dispatch',
      note: 'Insulated crates sealed at 4°C and departed farm dock.',
      riderName: spec.riderName ?? 'Balamurugan T.',
      routeZone: spec.routeZone ?? `${spec.area} Loop`,
      at: lastAt.toISOString(),
    });
  }

  if (targetIndex >= 4) {
    lastAt = stepAt(240);
    history.push({
      status: 'delivered',
      event: 'automation.delivered',
      provider: 'dispatch',
      note: 'Delivered chilled at doorstep; empty glass crates verified.',
      riderName: spec.riderName ?? 'Balamurugan T.',
      routeZone: spec.routeZone ?? `${spec.area} Loop`,
      at: lastAt.toISOString(),
    });
  }

  return { history, updatedAt: lastAt };
}

/**
 * Generates 36 realistic Madurai D2C & B2B orders relative to `now`, using the
 * exact `vaigaiVariants` pricing table and valid `OrderDocument` schema.
 */
export function createDemoOrders(now = new Date()): OrderDocument[] {
  const todayKey = maduraiDateKey(now);
  const todayStartMs = maduraiDayStartMs(todayKey);

  return DEMO_SPECS.map((spec) => {
    let createdMs: number;
    if (spec.daysAgo === 0) {
      const elapsedToday = Math.max(30 * 60_000, now.getTime() - todayStartMs);
      const stepFraction = Math.min(0.92, spec.hourOffset / 7);
      createdMs = Math.max(
        todayStartMs + 5 * 60_000,
        Math.min(now.getTime() - 2 * 60_000, now.getTime() - Math.round(elapsedToday * stepFraction)),
      );
    } else {
      const dayKey = shiftDateKey(todayKey, -spec.daysAgo);
      const dayStart = maduraiDayStartMs(dayKey);
      // Place historical orders between 05:30 AM and 06:30 PM IST on their exact day.
      createdMs = dayStart + (5.5 + (spec.hourOffset % 12)) * HOUR_MS;
    }
    const createdAt = new Date(createdMs);

    const items: OrderLine[] = spec.items.map(([variantId, quantity]) => {
      const variant = VARIANT_BY_ID[variantId];
      const unitPrice = priceFor(variant, spec.channel);
      return {
        variantId,
        name: variant.name,
        unit: variant.unit,
        quantity,
        unitPrice,
        lineTotal: unitPrice * quantity,
      };
    });

    const subtotal = items.reduce((sum, line) => sum + line.lineTotal, 0);
    const totalUnits = items.reduce((sum, line) => sum + line.quantity, 0);
    const discount =
      spec.channel === 'd2c' && totalUnits >= PACK_SIZE ? PACK_SAVING : 0;
    const total = Math.max(0, subtotal - discount);
    const { history, updatedAt } = buildStatusHistory(spec, createdAt, now);

    return {
      orderRef: spec.code,
      idempotencyKey: null,
      status: spec.status,
      channel: spec.channel,
      customer: {
        name: spec.customerName,
        phone: spec.phone,
        business: spec.business,
        email: spec.email,
      },
      address: {
        line1: spec.line1,
        line2: null,
        area: spec.area,
        city: 'Madurai',
        pincode: spec.pincode,
        landmark: spec.landmark,
      },
      items,
      amounts: {
        currency: 'INR',
        subtotal,
        discount,
        delivery: 0,
        total,
        taxIncluded: true,
      },
      slot: spec.slot,
      startDate: shiftDateKey(todayKey, spec.startOffsetDays),
      paymentMethod: spec.paymentMethod,
      notes: spec.notes ?? null,
      source: spec.channel === 'b2c' ? 'vaigai-b2b-desk' : 'vaigai-storefront',
      webhookDeliveries: [],
      statusHistory: history,
      createdAt,
      updatedAt,
    };
  });
}
