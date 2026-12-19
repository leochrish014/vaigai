'use client';

/**
 * Bilingual dictionary (English & தமிழ்) and persisted voice/theme preferences
 * for `/admin` (Farm OS).
 *
 * Language shares `vaigai-lang` with the storefront so switching to Tamil or
 * English stays unified across the domain. Theme uses `vaigai-admin-theme`
 * (defaulting to the deep forest-emerald `'dark'` luxury surface, switching
 * cleanly to `'bright'` Warm Ivory `#FAF9F6`) so visiting the bright storefront
 * never unexpectedly overwrites the operator's desk theme.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { VARIANT_BY_ID, type VaigaiVariantId } from '@/data/vaigaiVariants';
import type { AdminOrderStatus, AdminOverview } from '@/lib/adminTypes';
import type { Lang, Theme } from '@/lib/i18n';

export type AdminLang = Lang;
export type AdminTheme = Theme;

const ADMIN_LANG_KEY = 'vaigai-lang';
const ADMIN_THEME_KEY = 'vaigai-admin-theme';

const en = {
  controls: {
    langAria: 'Language',
    themeAria: 'Admin surface theme',
    bright: 'Bright',
    dark: 'Dark',
    brightTitle: 'Switch to Warm Ivory bright surface',
    darkTitle: 'Switch to Forest Emerald dark surface',
  },

  topbar: {
    brandAria: 'Vaigai Farm OS',
    brandWord: 'VAIGAI',
    brandSub: 'Farm OS',
    brandAuthSub: 'Milk Farm · Farm OS',
    navAria: 'Admin sections',
    navOverview: 'Overview',
    navHarvest: 'Harvest',
    navLedger: 'Ledger',
    syncing: 'Syncing…',
    syncedAt: (time: string) => `Synced ${time} IST`,
    refreshAria: 'Refresh ledger',
    signOutAria: 'Sign out of admin',
    signOutTitle: 'Sign out',
    backend: {
      mongodb: 'MongoDB ledger',
      supabase: 'Supabase ledger',
      memory: 'Memory ledger',
    } as Record<AdminOverview['storage']['backend'], string>,
  },

  status: {
    new: { label: 'New', short: 'Confirm' },
    confirmed: { label: 'Confirmed', short: 'Route' },
    route_assigned: { label: 'Route assigned', short: 'Dispatch' },
    dispatched: { label: 'Dispatched', short: 'Deliver' },
    delivered: { label: 'Delivered', short: 'Delivered' },
    cancelled: { label: 'Cancelled', short: 'Cancelled' },
  } as Record<AdminOrderStatus, { label: string; short: string }>,

  hero: {
    kicker: (tz: string) => `Madurai · Daily operations · ${tz}`,
    titleLine1: 'The morning,',
    titleEm: 'in full view.',
    sub: 'Live orders, cafe crates and the cold chain across Madurai — updated from the same ledger the storefront writes to.',
    rhythmAria: 'Farm rhythm',
    rhythm: [
      { time: '04:10', label: 'Harvest & chill' },
      { time: '05:00', label: 'Seal & load' },
      { time: '05:30', label: 'Doorstep' },
    ] as ReadonlyArray<{ time: string; label: string }>,
  },

  metrics: {
    aria: 'Key metrics',
    netRevenue: 'Net revenue',
    netRevenueSub: (today: string) => `Today ${today}`,
    totalOrders: 'Total orders',
    totalOrdersSub: (today: number, active: number) => `${today} today · ${active} active`,
    avgBasket: 'Average basket',
    avgBasketSub: (units: number, orders: number) =>
      `${units} unit${units === 1 ? '' : 's'} across ${orders} order${orders === 1 ? '' : 's'}`,
    cafeCrates: 'Cafe crates · B2B',
    cafeCratesSub: (orders: number, rev: string) =>
      `${orders} crate order${orders === 1 ? '' : 's'} · ${rev}`,
    dispatchQueue: 'Dispatch queue',
    dispatchQueueSub: (onRoad: number, rate: number) =>
      `${onRoad} on road · ${rate}% delivered`,
  },

  chart: {
    sectionAria: 'Revenue and order summaries',
    kicker: 'Revenue rhythm',
    sub: (days: number, orders: number, total: number) =>
      `Last ${days} days · ${orders} order${orders === 1 ? '' : 's'} · ${total} in ledger`,
    rangeAria: 'Chart range',
    rangeLabel: (days: number) => `${days}D`,
    svgAria: (days: number) => `Revenue and order rhythm for the last ${days} days`,
    ordersCount: (count: number) => `${count} order${count === 1 ? '' : 's'}`,
    empty: 'Awaiting the first order — the rhythm appears here.',
    legendRevenue: 'Net revenue (₹)',
    legendOrders: 'Orders per day',
    dailyAvg: 'Daily avg',
    peakDay: 'Peak day',
  },

  pipeline: {
    kicker: 'Order pipeline',
    title: 'Status flow',
    total: (n: number) => `${n} total`,
  },

  mix: {
    kicker: 'Channel mix',
    title: 'Cafe crates vs home',
    aria: (b2cPct: number, d2cPct: number) =>
      `Cafe crates ${b2cPct}% and home bottles ${d2cPct}% of net revenue`,
    netRevenue: 'net revenue',
    homeD2c: 'Home · D2C',
    cafeB2b: 'Cafe crates · B2B',
    ordersCount: (n: number) => `${n} order${n === 1 ? '' : 's'}`,
  },

  harvest: {
    sectionAria: 'Harvest, cold chain and cafe crates',
    kicker: 'Harvest & cold chain',
    title: 'Upcoming batches',
    sub: 'Grouped from active orders by delivery date and slot — chilled to 4°C before loading.',
    planned: (n: number) => `${n} batch${n === 1 ? '' : 'es'} planned`,
    scheduleAria: 'Cold chain schedule',
    stages: [
      { time: '04:10', label: 'Harvest' },
      { time: '04:40', label: 'Lab & seal' },
      { time: '05:00', label: 'Load routes' },
      { time: '05:30', label: 'Doorstep' },
    ] as ReadonlyArray<{ time: string; label: string }>,
    morningHarvest: 'Morning harvest',
    eveningDispatch: 'Evening dispatch',
    ordersCount: (n: number) => `${n} order${n === 1 ? '' : 's'}`,
    units: 'units',
    litresToChill: 'L to chill',
    crates: 'crates',
    readiness: (pct: number) => `${pct}% ready`,
    batchMeta: (ready: number, waiting: number) =>
      `${ready} confirmed / routed · ${waiting} awaiting`,
    productLine: (units: number, crates: number) =>
      `${units} units${crates > 0 ? ` · ${crates} cr` : ''}`,
    moreLines: (n: number) => `+${n} more lines`,
    coldFootMorning: 'Cold chain 4°C · sealed 05:00 AM',
    coldFootEvening: 'Cold chain 4°C · sealed 04:00 PM',
    emptyTitle: 'No active batches yet',
    emptyBody:
      'New orders appear here grouped by delivery date and morning/evening slot. Orders marked delivered or cancelled leave the harvest board automatically.',
  },

  crates: {
    kicker: 'B2B cafe crates',
    title: 'Crate board',
    sub: 'Six-bottle crates for cafes, hotels & caterers.',
    slotAm: 'AM',
    slotPm: 'PM',
    crateUnit: (n: number) => `crate${n === 1 ? '' : 's'}`,
    statusAria: (ref: string) => `Status for crate order ${ref}`,
    emptyTitle: 'No crate orders yet',
    emptyBody:
      'When a cafe or hotel checks out on the B2B channel, their six-bottle crate orders land here for status management.',
    openLedger: 'Open all cafe crates in the ledger',
  },

  ledger: {
    kicker: 'Live order ledger',
    title: 'Orders & status',
    sub: (n: number) =>
      `${n} order${n === 1 ? '' : 's'} in this ledger · updates are written to the shared order store.`,
    searchLabel: 'Search orders',
    searchPlaceholder: 'Search ref, name, phone, area…',
    filterStatusLabel: 'Filter by status',
    allStatuses: 'All statuses',
    channelTabsAria: 'Filter orders by channel',
    tabAll: 'All orders',
    tabD2c: 'Home · D2C',
    tabB2b: 'Cafe crates · B2B',
    clearFilters: 'Clear filters',
    showing: (vis: number, total: number) => `Showing ${vis} of ${total}`,
    cols: {
      order: 'Order',
      customer: 'Customer',
      delivery: 'Delivery',
      basket: 'Basket',
      value: 'Value',
      status: 'Status',
      move: 'Move',
    },
    tagB2b: (crates: number) => `B2B · ${crates} crate${crates === 1 ? '' : 's'}`,
    tagD2c: 'Home · D2C',
    morning: 'Morning',
    evening: 'Evening',
    basketUnits: (units: number, crates: number) =>
      `${units} unit${units === 1 ? '' : 's'}${crates > 0 ? ` · ${crates} crate${crates === 1 ? '' : 's'}` : ''}`,
    statusAria: (ref: string) => `Status for order ${ref}`,
    saving: 'Saving…',
    markTitle: (statusLabel: string) => `Mark ${statusLabel.toLowerCase()}`,
    noActionAria: 'No further action',
    emptyQuietTitle: 'The ledger is quiet',
    emptyQuietBody:
      'Orders placed through the storefront will appear here with full status control.',
    emptyFilterTitle: 'No orders match these filters',
    emptyFilterBody: 'Try another channel, status, or search term.',
    showFewer: 'Show fewer orders',
    showAll: (n: number) => `Show all ${n} orders`,
  },

  foot: {
    guardActive: 'Vaigai Milk Farm · Farm OS · Admin guard active',
    guardOff: 'Vaigai Milk Farm · Farm OS · Admin guard off',
    storage: (backend: string, webhooks: boolean) =>
      `Storage: ${backend} · ${webhooks ? 'automation webhooks configured' : 'automation webhooks not configured'}`,
  },

  feedback: {
    loading: 'Opening the farm ledger…',
    unavailableKicker: 'Ledger unavailable',
    unavailableTitle: 'The farm desk could not read the ledger.',
    tryAgain: 'Try again',
    showingLastSynced: 'Showing the last synced ledger.',
    loadError: 'Could not load the operations ledger.',
    networkLoadError:
      'Network error while reading the operations ledger. Check the connection and retry.',
    updateError: 'Could not update that order.',
    networkUpdateError: 'Network error while updating the order.',
    markedToast: (ref: string, label: string) => `${ref} marked ${label.toLowerCase()}.`,
    dismissToast: 'Dismiss notification',
    memoryWarning:
      'Local memory ledger is active. Orders reset when the server restarts — configure MongoDB Atlas or Supabase for production.',
    fallbackWarning: 'Primary database unreachable — showing the local fallback ledger.',
    supabaseFallbackWarning:
      'MongoDB was configured but unreachable — Supabase fallback is serving this ledger.',
  },

  login: {
    kicker: 'Madurai · Operations ledger',
    titleLine1: 'Every morning,',
    titleEm: 'in full view.',
    lead: 'Orders, cafe crates, harvest batches and the cold chain — one quiet room for the whole farm desk.',
    timeline: [
      { time: '04:10', label: 'Morning harvest & chill' },
      { time: '05:00', label: 'Crates sealed & loaded' },
      { time: '05:30', label: 'Doorstep across Madurai' },
    ] as ReadonlyArray<{ time: string; label: string }>,
    privateAccess: 'Private access',
    signInTitle: 'Farm desk sign in',
    signInLead: 'Enter the admin access key configured for this deployment.',
    keyLabel: 'Admin access key',
    show: 'Show',
    hide: 'Hide',
    showAria: 'Show access key',
    hideAria: 'Hide access key',
    enterKeyError: 'Enter the farm admin access key.',
    verifyError: 'Could not verify that access key.',
    networkError: 'Network error while reaching the farm desk. Please try again.',
    checking: 'Checking the ledger…',
    submit: 'Enter Farm OS',
    fine: 'Sessions are signed, HttpOnly and expire after 12 hours. Repeated wrong attempts pause sign-in for a few minutes.',
    setupPill: 'Setup needed',
    lockedTitle: 'Admin is locked',
    hintTooShort: 'ADMIN_TOKEN is set but too short. Use at least 12 characters.',
    hintPlaceholder: 'ADMIN_TOKEN still holds the example placeholder.',
    hintMissing: 'ADMIN_TOKEN is not set on this deployment.',
    setupInstructionsA: 'Add a strong server-side token to ',
    setupInstructionsB:
      ' (or your hosting provider’s environment settings), then restart the server:',
    setupFineA:
      'The dashboard fails closed until a non-placeholder token is present. Never prefix it with ',
    backHome: '← Back to vaigaimilk.com',
    secureFoot: 'Secure admin · noindex',
  },
};

export type AdminCopy = typeof en;

const ta: AdminCopy = {
  controls: {
    langAria: 'மொழி',
    themeAria: 'நிர்வாகத் தள நிறம்',
    bright: 'ஒளி',
    dark: 'இருள்',
    brightTitle: 'வெண் தந்த ஒளித் தோற்றத்திற்கு மாற்று',
    darkTitle: 'மரகத இருள் தோற்றத்திற்கு மாற்று',
  },

  topbar: {
    brandAria: 'வைகை பண்ணை தளம்',
    brandWord: 'VAIGAI',
    brandSub: 'பண்ணை OS',
    brandAuthSub: 'பால் பண்ணை · பண்ணை OS',
    navAria: 'நிர்வாகப் பிரிவுகள்',
    navOverview: 'மேலோட்டம்',
    navHarvest: 'அறுவடை',
    navLedger: 'பேரேடு',
    syncing: 'ஒத்திசைக்கிறது…',
    syncedAt: (time: string) => `${time} IST ஒத்திசைவு`,
    refreshAria: 'பேரேட்டைப் புதுப்பி',
    signOutAria: 'நிர்வாகத்திலிருந்து வெளியேறு',
    signOutTitle: 'வெளியேறு',
    backend: {
      mongodb: 'MongoDB பேரேடு',
      supabase: 'Supabase பேரேடு',
      memory: 'நினைவகப் பேரேடு',
    },
  },

  status: {
    new: { label: 'புதியது', short: 'உறுதி செய்' },
    confirmed: { label: 'உறுதி செய்யப்பட்டது', short: 'வழி அமை' },
    route_assigned: { label: 'வழி ஒதுக்கப்பட்டது', short: 'அனுப்பு' },
    dispatched: { label: 'அனுப்பப்பட்டது', short: 'டெலிவரி' },
    delivered: { label: 'டெலிவரி ஆனது', short: 'முடிந்தது' },
    cancelled: { label: 'ரத்து செய்யப்பட்டது', short: 'ரத்து' },
  },

  hero: {
    kicker: (tz: string) => `மதுரை · தினசரி செயல்பாடு · ${tz}`,
    titleLine1: 'காலைப் பண்ணை,',
    titleEm: 'முழுப் பார்வையில்.',
    sub: 'மதுரை முழுவதும் நேரடி ஆர்டர்கள், கஃபே கிரேட்கள் மற்றும் குளிர் சங்கிலி — கடையின் அதே பேரேட்டிலிருந்து உடனுக்குடன்.',
    rhythmAria: 'பண்ணை தாளம்',
    rhythm: [
      { time: '04:10', label: 'அறுவடை & குளிர்' },
      { time: '05:00', label: 'முத்திரை & ஏற்றம்' },
      { time: '05:30', label: 'வாசலில் டெலிவரி' },
    ],
  },

  metrics: {
    aria: 'முக்கிய குறியீடுகள்',
    netRevenue: 'நிகர வருவாய்',
    netRevenueSub: (today: string) => `இன்று ${today}`,
    totalOrders: 'மொத்த ஆர்டர்கள்',
    totalOrdersSub: (today: number, active: number) =>
      `இன்று ${today} · செயலில் ${active}`,
    avgBasket: 'சராசரி கூடை',
    avgBasketSub: (units: number, orders: number) =>
      `${orders} ஆர்டர்களில் ${units} பாட்டில்`,
    cafeCrates: 'கஃபே கிரேட் · B2B',
    cafeCratesSub: (orders: number, rev: string) =>
      `${orders} கிரேட் ஆர்டர் · ${rev}`,
    dispatchQueue: 'அனுப்பல் வரிசை',
    dispatchQueueSub: (onRoad: number, rate: number) =>
      `வழியில் ${onRoad} · ${rate}% டெலிவரி`,
  },

  chart: {
    sectionAria: 'வருவாய் மற்றும் ஆர்டர் சுருக்கம்',
    kicker: 'வருவாய் தாளம்',
    sub: (days: number, orders: number, total: number) =>
      `கடந்த ${days} நாட்கள் · ${orders} ஆர்டர்கள் · பேரேட்டில் ${total}`,
    rangeAria: 'வரைபட காலம்',
    rangeLabel: (days: number) => `${days}நா`,
    svgAria: (days: number) => `கடந்த ${days} நாட்களின் வருவாய் மற்றும் ஆர்டர் தாளம்`,
    ordersCount: (count: number) => `${count} ஆர்டர்கள்`,
    empty: 'முதல் ஆர்டருக்காக காத்திருக்கிறது — வருவாய் தாளம் இங்கே தோன்றும்.',
    legendRevenue: 'நிகர வருவாய் (₹)',
    legendOrders: 'தினசரி ஆர்டர்கள்',
    dailyAvg: 'தினசரி சராசரி',
    peakDay: 'உச்ச நாள்',
  },

  pipeline: {
    kicker: 'ஆர்டர் வரிசை',
    title: 'நிலை ஓட்டம்',
    total: (n: number) => `மொத்தம் ${n}`,
  },

  mix: {
    kicker: 'விற்பனைப் பகிர்வு',
    title: 'கஃபே கிரேட் & வீடு',
    aria: (b2cPct: number, d2cPct: number) =>
      `நிகர வருவாயில் கஃபே கிரேட் ${b2cPct}% மற்றும் வீட்டு பாட்டில் ${d2cPct}%`,
    netRevenue: 'நிகர வருவாய்',
    homeD2c: 'வீடு · D2C',
    cafeB2b: 'கஃபே கிரேட் · B2B',
    ordersCount: (n: number) => `${n} ஆர்டர்கள்`,
  },

  harvest: {
    sectionAria: 'அறுவடை, குளிர் சங்கிலி மற்றும் கஃபே கிரேட்கள்',
    kicker: 'அறுவடை & குளிர் சங்கிலி',
    title: 'வரவிருக்கும் தொகுதிகள்',
    sub: 'செயலில் உள்ள ஆர்டர்கள் தேதி மற்றும் நேரப்படி தொகுக்கப்பட்டு — ஏற்றுவதற்கு முன் 4°C-ல் குளிர்விக்கப்படுகின்றன.',
    planned: (n: number) => `${n} தொகுதிகள் திட்டத்தில்`,
    scheduleAria: 'குளிர் சங்கிலி அட்டவணை',
    stages: [
      { time: '04:10', label: 'அறுவடை' },
      { time: '04:40', label: 'ஆய்வு & முத்திரை' },
      { time: '05:00', label: 'வழித்தட ஏற்றம்' },
      { time: '05:30', label: 'வாசலில் டெலிவரி' },
    ],
    morningHarvest: 'காலை அறுவடை',
    eveningDispatch: 'மாலை அனுப்பல்',
    ordersCount: (n: number) => `${n} ஆர்டர்கள்`,
    units: 'பாட்டில்',
    litresToChill: 'லி. குளிர்',
    crates: 'கிரேட்',
    readiness: (pct: number) => `${pct}% தயார்`,
    batchMeta: (ready: number, waiting: number) =>
      `${ready} உறுதி / வழியில் · ${waiting} காத்திருப்பு`,
    productLine: (units: number, crates: number) =>
      `${units} பாட்டில்${crates > 0 ? ` · ${crates} கிரேட்` : ''}`,
    moreLines: (n: number) => `மேலும் +${n} பொருட்கள்`,
    coldFootMorning: 'குளிர் சங்கிலி 4°C · 05:00 AM முத்திரை',
    coldFootEvening: 'குளிர் சங்கிலி 4°C · 04:00 PM முத்திரை',
    emptyTitle: 'செயலில் தொகுதிகள் இல்லை',
    emptyBody:
      'புதிய ஆர்டர்கள் டெலிவரி தேதி மற்றும் காலை/மாலை நேரப்படி இங்கே தோன்றும். டெலிவரி அல்லது ரத்து செய்யப்பட்ட ஆர்டர்கள் தானாக நீங்கும்.',
  },

  crates: {
    kicker: 'B2B கஃபே கிரேட்கள்',
    title: 'கிரேட் பலகை',
    sub: 'கஃபே, ஹோட்டல் மற்றும் கேட்டரர்களுக்கான ஆறு பாட்டில் கிரேட்கள்.',
    slotAm: 'காலை',
    slotPm: 'மாலை',
    crateUnit: () => 'கிரேட்',
    statusAria: (ref: string) => `கிரேட் ஆர்டர் ${ref} நிலை`,
    emptyTitle: 'இன்னும் கிரேட் ஆர்டர்கள் இல்லை',
    emptyBody:
      'B2B முறையில் கஃபே அல்லது ஹோட்டல் ஆர்டர் செய்யும்போது, ஆறு பாட்டில் கிரேட் ஆர்டர்கள் நிலை நிர்வாகத்திற்காக இங்கே தோன்றும்.',
    openLedger: 'பேரேட்டில் அனைத்து கஃபே கிரேட்களையும் திற',
  },

  ledger: {
    kicker: 'நேரடி ஆர்டர் பேரேடு',
    title: 'ஆர்டர்கள் & நிலை',
    sub: (n: number) =>
      `இந்தப் பேரேட்டில் ${n} ஆர்டர்கள் · மாற்றங்கள் பகிரப்பட்ட ஆர்டர் சேமிப்பில் எழுதப்படும்.`,
    searchLabel: 'ஆர்டர்களைத் தேடு',
    searchPlaceholder: 'குறிப்பு எண், பெயர், போன், பகுதி…',
    filterStatusLabel: 'நிலை வாரியாக வடிகட்டு',
    allStatuses: 'அனைத்து நிலைகளும்',
    channelTabsAria: 'விற்பனை முறை வாரியாக வடிகட்டு',
    tabAll: 'அனைத்து ஆர்டர்கள்',
    tabD2c: 'வீடு · D2C',
    tabB2b: 'கஃபே கிரேட் · B2B',
    clearFilters: 'வடிகட்டிகளை நீக்கு',
    showing: (vis: number, total: number) => `${total}-ல் ${vis} காட்டப்படுகிறது`,
    cols: {
      order: 'ஆர்டர்',
      customer: 'வாடிக்கையாளர்',
      delivery: 'டெலிவரி',
      basket: 'கூடை',
      value: 'மதிப்பு',
      status: 'நிலை',
      move: 'நகர்த்து',
    },
    tagB2b: (crates: number) => `B2B · ${crates} கிரேட்`,
    tagD2c: 'வீடு · D2C',
    morning: 'காலை',
    evening: 'மாலை',
    basketUnits: (units: number, crates: number) =>
      `${units} பாட்டில்${crates > 0 ? ` · ${crates} கிரேட்` : ''}`,
    statusAria: (ref: string) => `ஆர்டர் ${ref} நிலை`,
    saving: 'சேமிக்கிறது…',
    markTitle: (statusLabel: string) => `'${statusLabel}' என மாற்று`,
    noActionAria: 'மேலும் செயல் இல்லை',
    emptyQuietTitle: 'பேரேடு அமைதியாக உள்ளது',
    emptyQuietBody:
      'கடையின் மூலம் செய்யப்படும் ஆர்டர்கள் முழு நிலை கட்டுப்பாட்டுடன் இங்கே தோன்றும்.',
    emptyFilterTitle: 'வடிகட்டிகளுக்குப் பொருந்தும் ஆர்டர்கள் இல்லை',
    emptyFilterBody: 'வேறு விற்பனை முறை, நிலை அல்லது தேடல் சொல்லை முயலுங்கள்.',
    showFewer: 'குறைவான ஆர்டர்களைக் காட்டு',
    showAll: (n: number) => `அனைத்து ${n} ஆர்டர்களையும் காட்டு`,
  },

  foot: {
    guardActive: 'வைகை பால் பண்ணை · பண்ணை OS · நிர்வாகப் பாதுகாப்பு செயலில்',
    guardOff: 'வைகை பால் பண்ணை · பண்ணை OS · நிர்வாகப் பாதுகாப்பு அணைப்பில்',
    storage: (backend: string, webhooks: boolean) =>
      `சேமிப்பகம்: ${backend} · ${webhooks ? 'தானியங்கி வெப்ஹூக் அமைக்கப்பட்டுள்ளது' : 'தானியங்கி வெப்ஹூக் அமைக்கப்படவில்லை'}`,
  },

  feedback: {
    loading: 'பண்ணைப் பேரேட்டைத் திறக்கிறது…',
    unavailableKicker: 'பேரேடு கிடைக்கவில்லை',
    unavailableTitle: 'பண்ணை மேசையால் பேரேட்டைப் படிக்க முடியவில்லை.',
    tryAgain: 'மீண்டும் முயலுங்கள்',
    showingLastSynced: 'கடைசியாக ஒத்திசைக்கப்பட்ட பேரேடு காட்டப்படுகிறது.',
    loadError: 'செயல்பாட்டுப் பேரேட்டை ஏற்ற முடியவில்லை.',
    networkLoadError:
      'செயல்பாட்டுப் பேரேட்டைப் படிப்பதில் நெட்வொர்க் பிழை. இணைப்பைச் சரிபார்த்து மீண்டும் முயலுங்கள்.',
    updateError: 'அந்த ஆர்டரைப் புதுப்பிக்க முடியவில்லை.',
    networkUpdateError: 'ஆர்டரைப் புதுப்பிப்பதில் நெட்வொர்க் பிழை.',
    markedToast: (ref: string, label: string) => `${ref} '${label}' என மாற்றப்பட்டது.`,
    dismissToast: 'அறிவிப்பை மூடு',
    memoryWarning:
      'உள்ளூர் நினைவகப் பேரேடு செயலில் உள்ளது. சர்வர் மறுதொடக்கம் செய்யும்போது ஆர்டர்கள் மீட்டமைக்கப்படும் — தயாரிப்பிற்கு MongoDB Atlas அல்லது Supabase அமைக்கவும்.',
    fallbackWarning:
      'முதன்மை தரவுத்தளத்தை அணுக முடியவில்லை — உள்ளூர் காப்புப் பேரேடு காட்டப்படுகிறது.',
    supabaseFallbackWarning:
      'MongoDB அணுக முடியாததால் — Supabase காப்புப் பேரேடு செயல்படுகிறது.',
  },

  login: {
    kicker: 'மதுரை · செயல்பாட்டுப் பேரேடு',
    titleLine1: 'ஒவ்வொரு காலையும்,',
    titleEm: 'முழுப் பார்வையில்.',
    lead: 'ஆர்டர்கள், கஃபே கிரேட்கள், அறுவடைத் தொகுதிகள் மற்றும் குளிர் சங்கிலி — முழு பண்ணை மேசைக்கும் ஒரே அமைதியான அறை.',
    timeline: [
      { time: '04:10', label: 'காலை அறுவடை & குளிர்விப்பு' },
      { time: '05:00', label: 'கிரேட் முத்திரை & ஏற்றம்' },
      { time: '05:30', label: 'மதுரை முழுவதும் வாசலில்' },
    ],
    privateAccess: 'தனிப்பட்ட அணுகல்',
    signInTitle: 'பண்ணை மேசை உள்நுழைவு',
    signInLead: 'இந்தத் தளத்திற்கு அமைக்கப்பட்ட நிர்வாக அணுகல் விசையை உள்ளிடவும்.',
    keyLabel: 'நிர்வாக அணுகல் விசை',
    show: 'காட்டு',
    hide: 'மறை',
    showAria: 'அணுகல் விசையைக் காட்டு',
    hideAria: 'அணுகல் விசையை மறை',
    enterKeyError: 'பண்ணை நிர்வாக அணுகல் விசையை உள்ளிடவும்.',
    verifyError: 'அந்த அணுகல் விசையைச் சரிபார்க்க முடியவில்லை.',
    networkError: 'பண்ணை மேசையை இணைப்பதில் பிழை. மீண்டும் முயலுங்கள்.',
    checking: 'பேரேட்டைச் சரிபார்க்கிறது…',
    submit: 'பண்ணை OS-ல் நுழைக',
    fine: 'அமர்வுகள் கையொப்பமிடப்பட்டு 12 மணி நேரத்தில் காலாவதியாகும். தொடர் தவறான முயற்சிகள் உள்நுழைவைச் சற்று நேரம் நிறுத்தும்.',
    setupPill: 'அமைப்பு தேவை',
    lockedTitle: 'நிர்வாகப் பகுதி பூட்டப்பட்டுள்ளது',
    hintTooShort: 'ADMIN_TOKEN மிகச் சிறியதாக உள்ளது. குறைந்தது 12 எழுத்துகளைப் பயன்படுத்தவும்.',
    hintPlaceholder: 'ADMIN_TOKEN இன்னும் எடுத்துக்காட்டு மதிப்பிலேயே உள்ளது.',
    hintMissing: 'இந்தத் தளத்தில் ADMIN_TOKEN அமைக்கப்படவில்லை.',
    setupInstructionsA: 'வலுவான சர்வர் விசையை ',
    setupInstructionsB: ' கோப்பில் சேர்த்து சர்வரை மறுதொடக்கம் செய்யவும்:',
    setupFineA:
      'சரியான விசை அமைக்கப்படும் வரை நிர்வாகப் பலகை பாதுகாப்பாக மூடியிருக்கும். ஒருபோதும் ',
    backHome: '← vaigaimilk.com முகப்புக்குத் திரும்பு',
    secureFoot: 'பாதுகாப்பான நிர்வாகம் · noindex',
  },
};

export const ADMIN_DICTIONARIES: Record<AdminLang, AdminCopy> = { en, ta };

/** Translate known Vaigai catalog items into Tamil while preserving custom names. */
export function localizeProductName(variantId: string, fallbackName: string, lang: AdminLang): string {
  if (lang !== 'ta') return fallbackName;
  if (Object.prototype.hasOwnProperty.call(VARIANT_BY_ID, variantId)) {
    const found = VARIANT_BY_ID[variantId as VaigaiVariantId];
    if (found?.nameTa) return found.nameTa;
  }
  return fallbackName;
}

/** Localize known storage warning strings returned by `/api/admin/overview`. */
export function localizeStorageWarning(
  warning: string | null,
  copy: AdminCopy,
  lang: AdminLang,
): string | null {
  if (!warning || lang !== 'ta') return warning;
  if (warning.startsWith('Local memory ledger is active')) return copy.feedback.memoryWarning;
  if (warning.startsWith('Primary database unreachable')) return copy.feedback.fallbackWarning;
  if (warning.startsWith('MongoDB was configured')) return copy.feedback.supabaseFallbackWarning;
  return warning;
}

export function useAdminPreferences() {
  const [lang, setLangState] = useState<AdminLang>('en');
  const [theme, setThemeState] = useState<AdminTheme>('dark');
  const hydratedRef = useRef(false);

  useEffect(() => {
    try {
      const storedLang = window.localStorage.getItem(ADMIN_LANG_KEY);
      if (storedLang === 'ta' || storedLang === 'en') setLangState(storedLang);
      const storedTheme = window.localStorage.getItem(ADMIN_THEME_KEY);
      if (storedTheme === 'bright' || storedTheme === 'dark') setThemeState(storedTheme);
    } catch {
      /* Private browsing or restricted storage: defaults remain active. */
    }
    hydratedRef.current = true;
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.lang = lang;
    root.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';

    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'bright' ? '#FAF9F6' : '#0F2B1D';

    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(ADMIN_LANG_KEY, lang);
      window.localStorage.setItem(ADMIN_THEME_KEY, theme);
    } catch {
      /* Session state still switches cleanly in memory. */
    }
  }, [lang, theme]);

  const setLang = useCallback((next: AdminLang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(ADMIN_LANG_KEY, next);
    } catch {
      /* Ignore storage quota/privacy restrictions. */
    }
  }, []);

  const setTheme = useCallback((next: AdminTheme) => {
    setThemeState(next);
    try {
      window.localStorage.setItem(ADMIN_THEME_KEY, next);
    } catch {
      /* Ignore storage quota/privacy restrictions. */
    }
  }, []);

  return {
    lang,
    setLang,
    theme,
    setTheme,
    copy: ADMIN_DICTIONARIES[lang],
  };
}
