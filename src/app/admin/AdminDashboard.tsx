'use client';

/**
 * Farm OS — the admin operating dashboard (`/admin`).
 *
 * Luxury editorial interface (Warm Ivory `#FAF9F6` Bright mode & Deep
 * Forest-Emerald `#0F2B1D` Dark mode, with live `EN | தமிழ்` localization)
 * wired to `/api/admin/overview` and `/api/admin/orders`.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandEmblem } from '@/components/brand/BrandEmblem';
import {
  localizeProductName,
  localizeStorageWarning,
  useAdminPreferences,
  type AdminCopy,
  type AdminLang,
} from '@/lib/adminI18n';
import {
  ADMIN_ORDER_STATUSES,
  type AdminBatch,
  type AdminOrderStatus,
  type AdminOrderUpdateResponse,
  type AdminOrderView,
  type AdminOverview,
  type AdminOverviewResponse,
  type AdminSeriesPoint,
} from '@/lib/adminTypes';
import { AdminVoiceControls } from './AdminVoiceControls';

const FLOW: AdminOrderStatus[] = ['new', 'confirmed', 'route_assigned', 'dispatched', 'delivered'];
const NAV_SECTIONS = ['overview', 'harvest', 'ledger'] as const;
type NavSection = (typeof NAV_SECTIONS)[number];

const INR_FMT = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

function inr(value: number): string {
  return `₹${INR_FMT.format(Math.max(0, Math.round(value)))}`;
}

function compactInr(value: number): string {
  if (value >= 10_000_000) return `₹${(value / 10_000_000).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (value >= 100_000) return `₹${(value / 100_000).toFixed(1).replace(/\.0$/, '')}L`;
  if (value >= 1_000) return `₹${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k`;
  return `₹${Math.round(value)}`;
}

function localeTag(lang: AdminLang): string {
  return lang === 'ta' ? 'ta-IN' : 'en-IN';
}

function formatDateTime(iso: string, lang: AdminLang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(localeTag(lang), {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

function formatBatchDate(dateKey: string, lang: AdminLang): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return new Intl.DateTimeFormat(localeTag(lang), {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

function formatShortDay(dateKey: string, fallback: string, lang: AdminLang): string {
  if (lang === 'en') return fallback;
  const date = new Date(`${dateKey}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return fallback;
  return new Intl.DateTimeFormat('ta-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

function nextStatus(status: AdminOrderStatus): AdminOrderStatus | null {
  const index = FLOW.indexOf(status);
  if (index < 0 || index >= FLOW.length - 1) return null;
  return FLOW[index + 1] ?? null;
}

function itemSummary(order: AdminOrderView, lang: AdminLang): string {
  return order.items
    .map((item) => `${localizeProductName(item.variantId, item.name, lang)} ×${item.quantity}`)
    .join(' · ');
}

type Toast = { kind: 'ok' | 'err'; text: string; id: number };

/* ------------------------------------------------------------------ chart */

function smoothLine(pts: ReadonlyArray<readonly [number, number]>): string {
  if (pts.length === 0) return '';
  const first = pts[0]!;
  if (pts.length === 1) return `M ${first[0].toFixed(1)} ${first[1].toFixed(1)}`;
  let d = `M ${first[0].toFixed(1)} ${first[1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

function RevenueChart({
  data,
  copy,
  lang,
}: {
  data: AdminSeriesPoint[];
  copy: AdminCopy;
  lang: AdminLang;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const width = 780;
  const height = 272;
  const left = 56;
  const right = 20;
  const top = 24;
  const bottom = 40;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const baseline = top + plotH;

  const maxRevenue = Math.max(...data.map((point) => point.revenue), 0);
  const maxOrders = Math.max(...data.map((point) => point.orders), 0);
  const revenueScale = maxRevenue > 0 ? maxRevenue * 1.15 : 100;
  const count = Math.max(data.length, 1);
  const stepW = count > 1 ? plotW / (count - 1) : plotW;
  const xAt = (index: number) =>
    left + (count === 1 ? plotW / 2 : (index / (count - 1)) * plotW);
  const yAt = (value: number) =>
    maxRevenue > 0 ? top + plotH - (value / revenueScale) * plotH : baseline;

  const points = data.map((point, index) => [xAt(index), yAt(point.revenue)] as const);
  const line = smoothLine(points);
  const area =
    points.length > 0
      ? `${line} L ${points[points.length - 1]![0].toFixed(1)} ${baseline} L ${points[0]![0].toFixed(1)} ${baseline} Z`
      : '';
  const lastPoint = points[points.length - 1];

  const tickCount = data.length <= 7 ? data.length : data.length <= 14 ? 5 : 6;
  const tickIndices = Array.from(
    new Set(
      Array.from({ length: tickCount }, (_, index) =>
        Math.round((index * (data.length - 1)) / Math.max(1, tickCount - 1)),
      ),
    ),
  );
  const gridLevels = [0, 0.25, 0.5, 0.75, 1];
  const barWidth = Math.min(15, Math.max(5, (plotW / count) * 0.38));

  const inspectedIdx =
    activeIndex !== null && activeIndex >= 0 && activeIndex < data.length ? activeIndex : null;
  const inspectedDatum = inspectedIdx !== null ? data[inspectedIdx] : null;
  const inspectedPt = inspectedIdx !== null ? points[inspectedIdx] : null;

  return (
    <div className="adm-chart" onMouseLeave={() => setActiveIndex(null)}>
      {inspectedDatum ? (
        <div className="adm-chart__inspect" aria-live="polite">
          <span className="adm-chart__inspect-date">
            {formatShortDay(inspectedDatum.date, inspectedDatum.label, lang)}
          </span>
          <strong>{inr(inspectedDatum.revenue)}</strong>
          <em>{copy.chart.ordersCount(inspectedDatum.orders)}</em>
        </div>
      ) : null}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={copy.chart.svgAria(data.length)}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`area-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              style={{ stopColor: 'var(--adm-chart-gold)', stopOpacity: 0.3 }}
            />
            <stop
              offset="58%"
              style={{ stopColor: 'var(--adm-chart-gold)', stopOpacity: 0.08 }}
            />
            <stop
              offset="100%"
              style={{ stopColor: 'var(--adm-chart-gold)', stopOpacity: 0 }}
            />
          </linearGradient>
          <linearGradient id={`line-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" style={{ stopColor: 'var(--adm-chart-line-start)' }} />
            <stop offset="52%" style={{ stopColor: 'var(--adm-chart-line-mid)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--adm-chart-line-end)' }} />
          </linearGradient>
        </defs>

        {gridLevels.map((level) => {
          const y = baseline - level * plotH;
          const value = maxRevenue > 0 ? revenueScale * level : 0;
          return (
            <g key={level}>
              <line
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
                stroke="var(--adm-chart-grid)"
                strokeWidth="1"
                strokeDasharray={level === 0 ? undefined : '3 5'}
              />
              <text x={left - 10} y={y + 3.5} textAnchor="end" className="adm-chart__axis">
                {level === 0 ? '₹0' : compactInr(value)}
              </text>
            </g>
          );
        })}

        {inspectedPt ? (
          <line
            x1={inspectedPt[0]}
            x2={inspectedPt[0]}
            y1={top}
            y2={baseline}
            stroke="var(--adm-chart-guide)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        ) : null}

        {data.map((point, index) => {
          if (point.orders <= 0 || maxOrders <= 0) return null;
          const barH = (point.orders / maxOrders) * plotH * 0.4;
          const x = xAt(index) - barWidth / 2;
          const y = baseline - barH;
          const isHighlighted =
            inspectedIdx === index || (inspectedIdx === null && index === data.length - 1);
          return (
            <rect
              key={`bar-${point.date}`}
              x={x}
              y={y}
              width={barWidth}
              height={Math.max(3, barH)}
              rx={barWidth / 2}
              fill={isHighlighted ? 'var(--adm-chart-bar-active)' : 'var(--adm-chart-bar)'}
            >
              <title>
                {formatShortDay(point.date, point.label, lang)}:{' '}
                {copy.chart.ordersCount(point.orders)} · {inr(point.revenue)}
              </title>
            </rect>
          );
        })}

        {area ? <path d={area} fill={`url(#area-${uid})`} /> : null}
        {line && maxRevenue > 0 ? (
          <path
            d={line}
            fill="none"
            stroke="var(--adm-chart-glow)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {line ? (
          <path
            d={line}
            fill="none"
            stroke={`url(#line-${uid})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {points.map((point, index) => {
          const datum = data[index]!;
          const isLast = index === data.length - 1;
          const isActive = inspectedIdx === index;
          if (!isLast && !isActive && datum.revenue <= 0) return null;
          return (
            <g key={`dot-${datum.date}`}>
              {isLast || isActive ? (
                <circle
                  cx={point[0]}
                  cy={point[1]}
                  r={isActive ? '8.5' : '7'}
                  fill="var(--adm-chart-halo)"
                />
              ) : null}
              <circle
                cx={point[0]}
                cy={point[1]}
                r={isActive ? 4.2 : isLast ? 3.6 : 2.5}
                fill={
                  isActive || isLast
                    ? 'var(--adm-chart-dot-active)'
                    : 'var(--adm-chart-dot-fill)'
                }
                stroke="var(--adm-chart-line-mid)"
                strokeWidth="1.7"
              >
                <title>
                  {formatShortDay(datum.date, datum.label, lang)}: {inr(datum.revenue)} ·{' '}
                  {copy.chart.ordersCount(datum.orders)}
                </title>
              </circle>
            </g>
          );
        })}

        {data.map((datum, index) => {
          const x = xAt(index) - stepW / 2;
          return (
            <rect
              key={`hit-${datum.date}`}
              x={Math.max(left, x)}
              y={top}
              width={Math.max(10, stepW)}
              height={plotH}
              fill="transparent"
              className="adm-chart__hit"
              onMouseEnter={() => setActiveIndex(index)}
            />
          );
        })}

        {tickIndices.map((index) => {
          const point = data[index];
          if (!point) return null;
          return (
            <text
              key={`tick-${point.date}`}
              x={xAt(index)}
              y={height - 12}
              textAnchor={index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'middle'}
              className="adm-chart__axis adm-chart__axis--x"
            >
              {formatShortDay(point.date, point.label, lang)}
            </text>
          );
        })}

        {maxRevenue === 0 ? (
          <g>
            <line
              x1={left}
              x2={width - right}
              y1={baseline - 1}
              y2={baseline - 1}
              stroke="var(--adm-chart-zero)"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            {lastPoint ? (
              <circle
                cx={lastPoint[0]}
                cy={lastPoint[1]}
                r="3.5"
                fill="var(--adm-chart-dot-fill)"
                stroke="var(--adm-chart-line-mid)"
                strokeWidth="1.7"
              />
            ) : null}
          </g>
        ) : null}
      </svg>
      {maxRevenue === 0 ? <p className="adm-chart__empty">{copy.chart.empty}</p> : null}
    </div>
  );
}

/* ----------------------------------------------------------- channel donut */

function ChannelDonut({
  b2cShare,
  totalRevenue,
  ariaLabel,
  netLabel,
}: {
  b2cShare: number;
  totalRevenue: number;
  ariaLabel: string;
  netLabel: string;
}) {
  const size = 134;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const hasData = totalRevenue > 0;
  const b2cLen = hasData ? (b2cShare / 100) * circumference : 0;
  const d2cLen = hasData ? circumference - b2cLen : 0;

  return (
    <div className="adm-donut" role="img" aria-label={ariaLabel}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--adm-track-bg)"
          strokeWidth="12"
        />
        {hasData && d2cLen > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--adm-chart-sage)"
            strokeWidth="12"
            strokeDasharray={`${d2cLen} ${circumference}`}
            strokeDashoffset={-b2cLen}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            className="adm-donut__arc"
          />
        ) : null}
        {hasData && b2cLen > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--adm-chart-gold)"
            strokeWidth="12"
            strokeDasharray={`${b2cLen} ${circumference}`}
            strokeDashoffset="0"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            className="adm-donut__arc"
          />
        ) : null}
      </svg>
      <div className="adm-donut__hole">
        <span>{hasData ? compactInr(totalRevenue) : '—'}</span>
        <em>{netLabel}</em>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- batch board */

function BatchCard({
  batch,
  copy,
  lang,
}: {
  batch: AdminBatch;
  copy: AdminCopy;
  lang: AdminLang;
}) {
  const ready =
    batch.statusCounts.confirmed + batch.statusCounts.route_assigned + batch.statusCounts.dispatched;
  const pct = batch.orders > 0 ? Math.round((ready / batch.orders) * 100) : 0;
  const isMorning = batch.slot === 'morning';

  return (
    <article className="adm-batch" data-slot={batch.slot}>
      <header className="adm-batch__head">
        <div>
          <span className="adm-batch__slot">
            <i aria-hidden="true" />
            {isMorning ? copy.harvest.morningHarvest : copy.harvest.eveningDispatch}
          </span>
          <h4>{formatBatchDate(batch.date, lang)}</h4>
        </div>
        <span className="adm-batch__orders">{copy.harvest.ordersCount(batch.orders)}</span>
      </header>

      <div className="adm-batch__stats">
        <div>
          <strong>{batch.units}</strong>
          <span>{copy.harvest.units}</span>
        </div>
        <div>
          <strong>{batch.litres > 0 ? batch.litres : '—'}</strong>
          <span>{copy.harvest.litresToChill}</span>
        </div>
        <div>
          <strong>{batch.crates}</strong>
          <span>{copy.harvest.crates}</span>
        </div>
      </div>

      <div className="adm-batch__progress-wrap">
        <div className="adm-batch__progress-row">
          <p className="adm-batch__meta">
            {copy.harvest.batchMeta(ready, batch.statusCounts.new)}
          </p>
          <span className="adm-batch__pct">{copy.harvest.readiness(pct)}</span>
        </div>
        <div className="adm-progress" aria-hidden="true">
          <i style={{ width: `${pct}%` }} />
        </div>
      </div>

      <ul className="adm-batch__products">
        {batch.products.slice(0, 4).map((product) => (
          <li key={product.variantId}>
            <span>{localizeProductName(product.variantId, product.name, lang)}</span>
            <em>{copy.harvest.productLine(product.units, product.crates)}</em>
          </li>
        ))}
        {batch.products.length > 4 ? (
          <li className="adm-batch__more">{copy.harvest.moreLines(batch.products.length - 4)}</li>
        ) : null}
      </ul>

      <footer className="adm-batch__foot">
        <span className="adm-dot adm-dot--sage" aria-hidden="true" />
        {isMorning ? copy.harvest.coldFootMorning : copy.harvest.coldFootEvening}
      </footer>
    </article>
  );
}

/* ------------------------------------------------------------------- main */

export function AdminDashboard() {
  const router = useRouter();
  const { lang, setLang, theme, setTheme, copy } = useAdminPreferences();
  const copyRef = useRef(copy);
  copyRef.current = copy;

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [range, setRange] = useState<7 | 14 | 30>(14);
  const [channelFilter, setChannelFilter] = useState<'all' | 'd2c' | 'b2c'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminOrderStatus>('all');
  const [search, setSearch] = useState('');
  const [showAllOrders, setShowAllOrders] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');

  const fetchOverview = useCallback(
    async (mode: 'initial' | 'manual' | 'silent' = 'manual') => {
      if (mode === 'manual') setRefreshing(true);
      if (mode === 'initial') setLoading(true);
      try {
        const response = await fetch('/api/admin/overview', {
          cache: 'no-store',
          credentials: 'same-origin',
        });
        if (response.status === 401) {
          window.location.reload();
          return;
        }
        const payload = (await response.json().catch(() => null)) as AdminOverviewResponse | null;
        if (!response.ok || !payload?.ok) {
          const message =
            payload && !payload.ok
              ? payload.message ?? copyRef.current.feedback.loadError
              : `${copyRef.current.feedback.loadError} (${response.status}).`;
          setError(message);
          return;
        }
        setOverview(payload.overview);
        setError(null);
      } catch {
        setError(copyRef.current.feedback.networkLoadError);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    void fetchOverview('initial');
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void fetchOverview('silent');
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [fetchOverview]);

  /* Live active section highlight for Overview / Harvest / Ledger. */
  useEffect(() => {
    if (!overview) return;
    const elements = NAV_SECTIONS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && (NAV_SECTIONS as readonly string[]).includes(entry.target.id)) {
            setActiveSection(entry.target.id as NavSection);
          }
        }
      },
      { rootMargin: '-25% 0px -58% 0px', threshold: 0 },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [overview]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((kind: Toast['kind'], text: string) => {
    setToast({ kind, text, id: Date.now() });
  }, []);

  const updateStatus = useCallback(
    async (orderRef: string, status: AdminOrderStatus) => {
      if (busyRef) return;
      setBusyRef(orderRef);
      try {
        const response = await fetch('/api/admin/orders', {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderRef, status }),
        });
        const payload = (await response.json().catch(() => null)) as AdminOrderUpdateResponse | null;
        if (response.status === 401) {
          window.location.reload();
          return;
        }
        if (!response.ok || !payload?.ok) {
          const message =
            payload && !payload.ok
              ? payload.message ?? payload.errors?.[0] ?? copy.feedback.updateError
              : `${copy.feedback.updateError} (${response.status}).`;
          notify('err', message);
          return;
        }
        notify('ok', copy.feedback.markedToast(orderRef, copy.status[status].label));
        await fetchOverview('silent');
      } catch {
        notify('err', copy.feedback.networkUpdateError);
      } finally {
        setBusyRef(null);
      }
    },
    [
      busyRef,
      copy.feedback,
      copy.status,
      fetchOverview,
      notify,
    ],
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE', credentials: 'same-origin' });
    } catch {
      /* The cookie is cleared server-side; a refresh still re-checks the session. */
    }
    router.refresh();
  }, [router]);

  const rangeSeries = useMemo(() => {
    if (!overview) return [] as AdminSeriesPoint[];
    return overview.series.slice(-range);
  }, [overview, range]);

  const rangeRevenue = useMemo(
    () => rangeSeries.reduce((sum, point) => sum + point.revenue, 0),
    [rangeSeries],
  );
  const rangeOrders = useMemo(
    () => rangeSeries.reduce((sum, point) => sum + point.orders, 0),
    [rangeSeries],
  );
  const dailyAvgRevenue = useMemo(
    () => (rangeSeries.length > 0 ? Math.round(rangeRevenue / rangeSeries.length) : 0),
    [rangeRevenue, rangeSeries.length],
  );
  const peakDayRevenue = useMemo(
    () => Math.max(...rangeSeries.map((point) => point.revenue), 0),
    [rangeSeries],
  );

  const filteredOrders = useMemo(() => {
    if (!overview) return [] as AdminOrderView[];
    const needle = search.trim().toLowerCase();
    return overview.orders.filter((order) => {
      if (channelFilter !== 'all' && order.channel !== channelFilter) return false;
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!needle) return true;
      const haystack = [
        order.orderRef,
        order.customer.name,
        order.customer.business ?? '',
        order.customer.phone,
        order.address.area,
        order.items
          .map((item) => `${item.name} ${localizeProductName(item.variantId, item.name, lang)}`)
          .join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [overview, channelFilter, statusFilter, search, lang]);

  const visibleOrders = showAllOrders ? filteredOrders : filteredOrders.slice(0, 12);

  const crateOrders = useMemo(() => {
    const list = (overview?.orders ?? []).filter((order) => order.channel === 'b2c');
    return [
      ...list.filter((order) => order.status !== 'delivered' && order.status !== 'cancelled'),
      ...list.filter((order) => order.status === 'delivered' || order.status === 'cancelled'),
    ].slice(0, 5);
  }, [overview]);

  const hasFilters = channelFilter !== 'all' || statusFilter !== 'all' || search.trim().length > 0;
  const clearFilters = () => {
    setChannelFilter('all');
    setStatusFilter('all');
    setSearch('');
    setShowAllOrders(false);
  };

  const openCraterLedger = () => {
    setChannelFilter('b2c');
    setStatusFilter('all');
    setSearch('');
    setShowAllOrders(false);
    setActiveSection('ledger');
    document.getElementById('ledger')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const selectPipelineStatus = (status: AdminOrderStatus) => {
    const next = statusFilter === status ? 'all' : status;
    setStatusFilter(next);
    setShowAllOrders(false);
    if (next !== 'all') {
      setActiveSection('ledger');
      document.getElementById('ledger')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const metrics = overview?.metrics;
  const statusCounts = overview?.statusCounts;
  const totalStatus = metrics?.totalOrders ?? 0;
  const channelTotalRevenue = (metrics?.d2cRevenue ?? 0) + (metrics?.b2cRevenue ?? 0);
  const b2cShare =
    channelTotalRevenue > 0 && metrics
      ? Math.round((metrics.b2cRevenue / channelTotalRevenue) * 100)
      : 0;
  const d2cShare = channelTotalRevenue > 0 ? 100 - b2cShare : 0;

  const storageWarning = overview
    ? localizeStorageWarning(overview.storage.warning, copy, lang)
    : null;

  const metricCards = metrics
    ? [
        {
          id: 'revenue',
          label: copy.metrics.netRevenue,
          value: inr(metrics.netRevenue),
          sub: copy.metrics.netRevenueSub(inr(metrics.todayRevenue)),
          tone: 'gold',
          icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 4h9a3 3 0 0 1 3 3v13H8a2 2 0 0 1-2-2V4Z" />
              <path d="M9 8h5M9 12h5M9 16h3" />
            </svg>
          ),
        },
        {
          id: 'orders',
          label: copy.metrics.totalOrders,
          value: String(metrics.totalOrders),
          sub: copy.metrics.totalOrdersSub(metrics.todayOrders, metrics.activeOrders),
          tone: 'sage',
          icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 6h14M5 12h14M5 18h9" />
              <circle cx="19" cy="18" r="1.6" />
            </svg>
          ),
        },
        {
          id: 'basket',
          label: copy.metrics.avgBasket,
          value: inr(metrics.averageOrderValue),
          sub: copy.metrics.avgBasketSub(metrics.totalUnits, metrics.d2cOrders + metrics.b2cOrders),
          tone: 'cream',
          icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 9h14l-1.2 10H6.2L5 9Z" />
              <path d="M9 9a3 3 0 0 1 6 0" />
            </svg>
          ),
        },
        {
          id: 'crates',
          label: copy.metrics.cafeCrates,
          value: String(metrics.b2cCrates),
          sub: copy.metrics.cafeCratesSub(metrics.b2cOrders, inr(metrics.b2cRevenue)),
          tone: 'gold',
          icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Z" />
              <path d="M4 8.5 12 13l8-4.5M12 13v7" />
            </svg>
          ),
        },
        {
          id: 'dispatch',
          label: copy.metrics.dispatchQueue,
          value: String(metrics.dispatchReady),
          sub: copy.metrics.dispatchQueueSub(metrics.dispatched, metrics.fulfillmentRate),
          tone: 'sage',
          icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
              <circle cx="7" cy="17.5" r="1.8" />
              <circle cx="17" cy="17.5" r="1.8" />
            </svg>
          ),
        },
      ]
    : [];

  const navLinks: ReadonlyArray<{ id: NavSection; label: string }> = [
    { id: 'overview', label: copy.topbar.navOverview },
    { id: 'harvest', label: copy.topbar.navHarvest },
    { id: 'ledger', label: copy.topbar.navLedger },
  ];

  return (
    <div className="adm-shell" data-theme={theme} data-lang={lang}>
      <div className="adm-bg" aria-hidden="true">
        <span className="adm-bg__glow adm-bg__glow--gold" />
        <span className="adm-bg__glow adm-bg__glow--sage" />
        <span className="adm-bg__lines" />
      </div>

      <header className="adm-topbar">
        <a className="adm-topbar__brand" href="/admin" aria-label={copy.topbar.brandAria}>
          <BrandEmblem className="adm-brand__mark adm-brand__mark--sm" field={false} />
          <span className="adm-brand__word">
            <span>{copy.topbar.brandWord}</span>
            <em>{copy.topbar.brandSub}</em>
          </span>
        </a>

        <nav className="adm-topbar__nav" aria-label={copy.topbar.navAria}>
          {navLinks.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              data-on={activeSection === item.id ? 'true' : undefined}
              aria-current={activeSection === item.id ? 'true' : undefined}
              onClick={() => setActiveSection(item.id)}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="adm-topbar__actions">
          <AdminVoiceControls
            lang={lang}
            setLang={setLang}
            theme={theme}
            setTheme={setTheme}
            copy={copy}
          />

          {overview ? (
            <>
              <span className="adm-sync" data-error={error ? 'true' : undefined}>
                <i aria-hidden="true" />
                {refreshing
                  ? copy.topbar.syncing
                  : copy.topbar.syncedAt(formatTime(overview.generatedAt))}
              </span>
              <span className="adm-backend" data-backend={overview.storage.backend}>
                {copy.topbar.backend[overview.storage.backend]}
              </span>
            </>
          ) : null}

          <button
            type="button"
            className="adm-icon-btn"
            onClick={() => void fetchOverview('manual')}
            disabled={refreshing || loading}
            aria-label={copy.topbar.refreshAria}
            title={copy.topbar.refreshAria}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" data-spin={refreshing ? 'true' : undefined}>
              <path d="M20 11a8 8 0 0 0-14.6-4.4M4 5v4h4M4 13a8 8 0 0 0 14.6 4.4M20 19v-4h-4" />
            </svg>
          </button>
          <button
            type="button"
            className="adm-icon-btn"
            onClick={() => void logout()}
            aria-label={copy.topbar.signOutAria}
            title={copy.topbar.signOutTitle}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9" />
            </svg>
          </button>
        </div>
      </header>

      <nav className="adm-subnav" aria-label={copy.topbar.navAria}>
        {navLinks.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            data-on={activeSection === item.id ? 'true' : undefined}
            aria-current={activeSection === item.id ? 'true' : undefined}
            onClick={() => setActiveSection(item.id)}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <main className="adm-main">
        {loading && !overview ? (
          <div className="adm-loading" role="status" aria-live="polite">
            <span className="adm-loading__ring" aria-hidden="true" />
            <p>{copy.feedback.loading}</p>
          </div>
        ) : null}

        {!loading && error && !overview ? (
          <section className="adm-error-card" role="alert">
            <p className="adm-kicker">{copy.feedback.unavailableKicker}</p>
            <h1>{copy.feedback.unavailableTitle}</h1>
            <p>{error}</p>
            <button
              type="button"
              className="adm-btn adm-btn--gold"
              onClick={() => void fetchOverview('manual')}
            >
              {copy.feedback.tryAgain}
            </button>
          </section>
        ) : null}

        {overview && metrics && statusCounts ? (
          <>
            <section className="adm-hero" id="overview" aria-labelledby="adm-title">
              <div className="adm-hero__copy">
                <p className="adm-kicker adm-kicker--live">
                  <span className="adm-kicker__dot" aria-hidden="true" />
                  {copy.hero.kicker(overview.timezone.replace('_', ' '))}
                </p>
                <h1 id="adm-title">
                  {copy.hero.titleLine1}
                  <br />
                  <em>{copy.hero.titleEm}</em>
                </h1>
                <p className="adm-hero__sub">{copy.hero.sub}</p>
              </div>
              <div className="adm-hero__rhythm" aria-label={copy.hero.rhythmAria}>
                {copy.hero.rhythm.map((step) => (
                  <div key={step.time}>
                    <span>{step.time}</span>
                    <em>{step.label}</em>
                  </div>
                ))}
              </div>
            </section>

            {storageWarning ? (
              <div className="adm-banner" role="status">
                <span className="adm-banner__dot" aria-hidden="true" />
                <p>{storageWarning}</p>
              </div>
            ) : null}
            {error ? (
              <div className="adm-banner adm-banner--error" role="alert">
                <span className="adm-banner__dot" aria-hidden="true" />
                <p>
                  {error} {copy.feedback.showingLastSynced}
                </p>
              </div>
            ) : null}

            <section className="adm-metrics" aria-label={copy.metrics.aria}>
              {metricCards.map((card) => (
                <article className="adm-metric" key={card.id} data-tone={card.tone}>
                  <div className="adm-metric__top">
                    <span className="adm-metric__label">{card.label}</span>
                    <span className="adm-metric__icon" aria-hidden="true">
                      {card.icon}
                    </span>
                  </div>
                  <strong className="adm-metric__value">{card.value}</strong>
                  <span className="adm-metric__sub">{card.sub}</span>
                </article>
              ))}
            </section>

            <section className="adm-grid adm-grid--charts" aria-label={copy.chart.sectionAria}>
              <article className="adm-panel adm-panel--chart">
                <header className="adm-panel__head">
                  <div>
                    <p className="adm-kicker">{copy.chart.kicker}</p>
                    <h2>{compactInr(rangeRevenue)}</h2>
                    <p className="adm-panel__sub">
                      {copy.chart.sub(range, rangeOrders, overview.metrics.totalOrders)}
                    </p>
                  </div>
                  <div className="adm-panel__tools">
                    <div className="adm-chart__kpis">
                      <div>
                        <span>{copy.chart.dailyAvg}</span>
                        <strong>{compactInr(dailyAvgRevenue)}</strong>
                      </div>
                      <div>
                        <span>{copy.chart.peakDay}</span>
                        <strong>{compactInr(peakDayRevenue)}</strong>
                      </div>
                    </div>
                    <div className="adm-seg" role="group" aria-label={copy.chart.rangeAria}>
                      {([7, 14, 30] as const).map((value) => (
                        <button
                          key={value}
                          type="button"
                          data-on={range === value ? 'true' : undefined}
                          aria-pressed={range === value}
                          onClick={() => setRange(value)}
                        >
                          {copy.chart.rangeLabel(value)}
                        </button>
                      ))}
                    </div>
                  </div>
                </header>
                <RevenueChart data={rangeSeries} copy={copy} lang={lang} />
                <div className="adm-chart__legend">
                  <span>
                    <i data-swatch="gold" aria-hidden="true" /> {copy.chart.legendRevenue}
                  </span>
                  <span>
                    <i data-swatch="sage" aria-hidden="true" /> {copy.chart.legendOrders}
                  </span>
                </div>
              </article>

              <div className="adm-side">
                <article className="adm-panel">
                  <header className="adm-panel__head adm-panel__head--tight">
                    <div>
                      <p className="adm-kicker">{copy.pipeline.kicker}</p>
                      <h2>{copy.pipeline.title}</h2>
                    </div>
                    <span className="adm-panel__note">{copy.pipeline.total(totalStatus)}</span>
                  </header>
                  <ul className="adm-pipeline">
                    {[...FLOW, 'cancelled' as const].map((status) => {
                      const count = statusCounts[status];
                      const width = totalStatus > 0 ? (count / totalStatus) * 100 : 0;
                      const pct = Math.round(width);
                      const isSelected = statusFilter === status;
                      return (
                        <li
                          key={status}
                          data-status={status}
                          data-selected={isSelected ? 'true' : undefined}
                        >
                          <button
                            type="button"
                            className="adm-pipeline__btn"
                            aria-pressed={isSelected}
                            onClick={() => selectPipelineStatus(status)}
                          >
                            <div className="adm-pipeline__row">
                              <span className="adm-pipeline__name">
                                <i className="adm-pipeline__dot" aria-hidden="true" />
                                {copy.status[status].label}
                              </span>
                              <span className="adm-pipeline__nums">
                                {totalStatus > 0 ? <em>{pct}%</em> : null}
                                <strong>{count}</strong>
                              </span>
                            </div>
                            <div className="adm-pipeline__track" aria-hidden="true">
                              <i style={{ width: `${width}%` }} />
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </article>

                <article className="adm-panel">
                  <header className="adm-panel__head adm-panel__head--tight">
                    <div>
                      <p className="adm-kicker">{copy.mix.kicker}</p>
                      <h2>{copy.mix.title}</h2>
                    </div>
                  </header>
                  <div className="adm-mix">
                    <ChannelDonut
                      b2cShare={b2cShare}
                      totalRevenue={channelTotalRevenue}
                      ariaLabel={copy.mix.aria(b2cShare, d2cShare)}
                      netLabel={copy.mix.netRevenue}
                    />
                    <ul className="adm-mix__legend">
                      <li>
                        <i data-swatch="sage" aria-hidden="true" />
                        <div>
                          <div className="adm-mix__label-row">
                            <span>{copy.mix.homeD2c}</span>
                            {channelTotalRevenue > 0 ? <b>{d2cShare}%</b> : null}
                          </div>
                          <strong>
                            {inr(metrics.d2cRevenue)}{' '}
                            <em>{copy.mix.ordersCount(metrics.d2cOrders)}</em>
                          </strong>
                        </div>
                      </li>
                      <li>
                        <i data-swatch="gold" aria-hidden="true" />
                        <div>
                          <div className="adm-mix__label-row">
                            <span>{copy.mix.cafeB2b}</span>
                            {channelTotalRevenue > 0 ? <b>{b2cShare}%</b> : null}
                          </div>
                          <strong>
                            {inr(metrics.b2cRevenue)}{' '}
                            <em>{copy.mix.ordersCount(metrics.b2cOrders)}</em>
                          </strong>
                        </div>
                      </li>
                    </ul>
                  </div>
                </article>
              </div>
            </section>

            <section
              className="adm-grid adm-grid--ops"
              id="harvest"
              aria-label={copy.harvest.sectionAria}
            >
              <article className="adm-panel adm-panel--harvest">
                <header className="adm-panel__head">
                  <div>
                    <p className="adm-kicker">{copy.harvest.kicker}</p>
                    <h2>{copy.harvest.title}</h2>
                    <p className="adm-panel__sub">{copy.harvest.sub}</p>
                  </div>
                  <span className="adm-panel__note">
                    {copy.harvest.planned(overview.batches.length)}
                  </span>
                </header>

                <ol className="adm-coldchain" aria-label={copy.harvest.scheduleAria}>
                  <li data-on={overview.batches.length > 0 ? 'true' : undefined}>
                    <span>{copy.harvest.stages[0].time}</span>
                    <em>{copy.harvest.stages[0].label}</em>
                  </li>
                  <li data-on={overview.batches.length > 0 ? 'true' : undefined}>
                    <span>{copy.harvest.stages[1].time}</span>
                    <em>{copy.harvest.stages[1].label}</em>
                  </li>
                  <li data-on={metrics.dispatchReady + metrics.dispatched > 0 ? 'true' : undefined}>
                    <span>{copy.harvest.stages[2].time}</span>
                    <em>{copy.harvest.stages[2].label}</em>
                  </li>
                  <li data-on={metrics.deliveredOrders > 0 ? 'true' : undefined}>
                    <span>{copy.harvest.stages[3].time}</span>
                    <em>{copy.harvest.stages[3].label}</em>
                  </li>
                </ol>

                {overview.batches.length > 0 ? (
                  <div className="adm-batches">
                    {overview.batches.map((batch) => (
                      <BatchCard key={batch.key} batch={batch} copy={copy} lang={lang} />
                    ))}
                  </div>
                ) : (
                  <div className="adm-empty adm-empty--inline">
                    <span className="adm-empty__mark" aria-hidden="true">
                      ☘
                    </span>
                    <div>
                      <h3>{copy.harvest.emptyTitle}</h3>
                      <p>{copy.harvest.emptyBody}</p>
                    </div>
                  </div>
                )}
              </article>

              <article className="adm-panel adm-panel--crates">
                <header className="adm-panel__head">
                  <div>
                    <p className="adm-kicker">{copy.crates.kicker}</p>
                    <h2>{copy.crates.title}</h2>
                    <p className="adm-panel__sub">{copy.crates.sub}</p>
                  </div>
                </header>

                {crateOrders.length > 0 ? (
                  <ul className="adm-crates">
                    {crateOrders.map((order) => {
                      const busy = busyRef === order.orderRef;
                      const next = nextStatus(order.status);
                      return (
                        <li key={order.orderRef} className="adm-crate">
                          <div className="adm-crate__top">
                            <div>
                              <span className="adm-mono">{order.orderRef}</span>
                              <strong>{order.customer.business || order.customer.name}</strong>
                              <em>
                                {order.address.area} · {formatBatchDate(order.startDate, lang)} ·{' '}
                                {order.slot === 'morning' ? copy.crates.slotAm : copy.crates.slotPm}
                              </em>
                            </div>
                            <div className="adm-crate__count">
                              <strong>{order.crates}</strong>
                              <span>{copy.crates.crateUnit(order.crates)}</span>
                            </div>
                          </div>
                          <div className="adm-crate__foot">
                            <select
                              className="adm-status adm-status--sm"
                              data-status={order.status}
                              value={order.status}
                              aria-label={copy.crates.statusAria(order.orderRef)}
                              disabled={busy}
                              onChange={(event) => {
                                const value = event.target.value as AdminOrderStatus;
                                if (value !== order.status) void updateStatus(order.orderRef, value);
                              }}
                            >
                              {ADMIN_ORDER_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {copy.status[status].label}
                                </option>
                              ))}
                            </select>
                            {next ? (
                              <button
                                type="button"
                                className="adm-advance adm-advance--sm"
                                disabled={busy}
                                onClick={() => void updateStatus(order.orderRef, next)}
                              >
                                {busy ? copy.ledger.saving : copy.status[next].short}
                                <svg viewBox="0 0 16 16" aria-hidden="true">
                                  <path d="M3 8h9M8.5 4 12.5 8l-4 4" />
                                </svg>
                              </button>
                            ) : (
                              <span className="adm-crate__value">{inr(order.amounts.total)}</span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="adm-empty adm-empty--inline">
                    <span className="adm-empty__mark" aria-hidden="true">
                      ▦
                    </span>
                    <div>
                      <h3>{copy.crates.emptyTitle}</h3>
                      <p>{copy.crates.emptyBody}</p>
                    </div>
                  </div>
                )}

                <button type="button" className="adm-link-btn" onClick={openCraterLedger}>
                  {copy.crates.openLedger}
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 8h9M8.5 4 12.5 8l-4 4" />
                  </svg>
                </button>
              </article>
            </section>

            <section className="adm-panel adm-ledger" id="ledger" aria-labelledby="adm-ledger-title">
              <header className="adm-ledger__head">
                <div>
                  <p className="adm-kicker">{copy.ledger.kicker}</p>
                  <h2 id="adm-ledger-title">{copy.ledger.title}</h2>
                  <p className="adm-panel__sub">{copy.ledger.sub(overview.orders.length)}</p>
                </div>
                <div className="adm-ledger__controls">
                  <label className="adm-search">
                    <span className="sr-only">{copy.ledger.searchLabel}</span>
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <circle cx="9" cy="9" r="5.5" />
                      <path d="m13.5 13.5 4 4" />
                    </svg>
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setShowAllOrders(false);
                      }}
                      placeholder={copy.ledger.searchPlaceholder}
                    />
                  </label>
                  <label className="adm-select-wrap">
                    <span className="sr-only">{copy.ledger.filterStatusLabel}</span>
                    <select
                      value={statusFilter}
                      onChange={(event) => {
                        setStatusFilter(event.target.value as 'all' | AdminOrderStatus);
                        setShowAllOrders(false);
                      }}
                    >
                      <option value="all">{copy.ledger.allStatuses}</option>
                      {ADMIN_ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {copy.status[status].label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </header>

              <div className="adm-ledger__bar">
                <div className="adm-tabs" role="tablist" aria-label={copy.ledger.channelTabsAria}>
                  {(
                    [
                      ['all', copy.ledger.tabAll, overview.orders.length],
                      [
                        'd2c',
                        copy.ledger.tabD2c,
                        overview.orders.filter((o) => o.channel === 'd2c').length,
                      ],
                      [
                        'b2c',
                        copy.ledger.tabB2b,
                        overview.orders.filter((o) => o.channel === 'b2c').length,
                      ],
                    ] as const
                  ).map(([value, label, count]) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={channelFilter === value}
                      data-on={channelFilter === value ? 'true' : undefined}
                      onClick={() => {
                        setChannelFilter(value);
                        setShowAllOrders(false);
                      }}
                    >
                      {label}
                      <span>{count}</span>
                    </button>
                  ))}
                </div>
                <div className="adm-ledger__meta">
                  {hasFilters ? (
                    <button type="button" className="adm-clear" onClick={clearFilters}>
                      {copy.ledger.clearFilters}
                    </button>
                  ) : null}
                  <span>{copy.ledger.showing(visibleOrders.length, filteredOrders.length)}</span>
                </div>
              </div>

              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th scope="col">{copy.ledger.cols.order}</th>
                      <th scope="col">{copy.ledger.cols.customer}</th>
                      <th scope="col">{copy.ledger.cols.delivery}</th>
                      <th scope="col">{copy.ledger.cols.basket}</th>
                      <th scope="col">{copy.ledger.cols.value}</th>
                      <th scope="col">{copy.ledger.cols.status}</th>
                      <th scope="col" className="adm-table__action-head">
                        {copy.ledger.cols.move}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleOrders.map((order) => {
                      const busy = busyRef === order.orderRef;
                      const next = nextStatus(order.status);
                      const summary = itemSummary(order, lang);
                      return (
                        <tr key={order.orderRef} data-status={order.status}>
                          <td>
                            <div className="adm-order-ref">
                              <span className="adm-mono">{order.orderRef}</span>
                              <span className="adm-tag" data-channel={order.channel}>
                                {order.channel === 'b2c'
                                  ? copy.ledger.tagB2b(order.crates)
                                  : copy.ledger.tagD2c}
                              </span>
                              <em>{formatDateTime(order.createdAt, lang)}</em>
                            </div>
                          </td>
                          <td>
                            <div className="adm-customer">
                              <strong>{order.customer.name}</strong>
                              {order.customer.business ? (
                                <span className="adm-customer__biz">{order.customer.business}</span>
                              ) : null}
                              <em>{order.customer.phone}</em>
                            </div>
                          </td>
                          <td>
                            <div className="adm-delivery">
                              <strong>{order.address.area}</strong>
                              <span>
                                {order.slot === 'morning'
                                  ? copy.ledger.morning
                                  : copy.ledger.evening}{' '}
                                · {formatBatchDate(order.startDate, lang)}
                              </span>
                              <em>{order.address.pincode}</em>
                            </div>
                          </td>
                          <td>
                            <div className="adm-basket" title={summary}>
                              <strong>{summary}</strong>
                              <span>{copy.ledger.basketUnits(order.units, order.crates)}</span>
                            </div>
                          </td>
                          <td>
                            <div className="adm-value">
                              <strong>{inr(order.amounts.total)}</strong>
                              <span>{order.paymentMethod.toUpperCase()}</span>
                            </div>
                          </td>
                          <td>
                            <div className="adm-status-cell">
                              <select
                                className="adm-status"
                                data-status={order.status}
                                value={order.status}
                                aria-label={copy.ledger.statusAria(order.orderRef)}
                                disabled={busy}
                                onChange={(event) => {
                                  const value = event.target.value as AdminOrderStatus;
                                  if (value !== order.status)
                                    void updateStatus(order.orderRef, value);
                                }}
                              >
                                {ADMIN_ORDER_STATUSES.map((status) => (
                                  <option key={status} value={status}>
                                    {copy.status[status].label}
                                  </option>
                                ))}
                              </select>
                              {busy ? <span className="adm-saving">{copy.ledger.saving}</span> : null}
                            </div>
                          </td>
                          <td className="adm-table__action">
                            {next ? (
                              <button
                                type="button"
                                className="adm-advance"
                                disabled={busy}
                                onClick={() => void updateStatus(order.orderRef, next)}
                                title={copy.ledger.markTitle(copy.status[next].label)}
                              >
                                <span>{copy.status[next].short}</span>
                                <svg viewBox="0 0 16 16" aria-hidden="true">
                                  <path d="M3 8h9M8.5 4l4 4-4 4" />
                                </svg>
                              </button>
                            ) : (
                              <span className="adm-row-end" aria-label={copy.ledger.noActionAria}>
                                ✓
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {visibleOrders.length === 0 ? (
                      <tr className="adm-table__empty">
                        <td colSpan={7}>
                          <div className="adm-empty adm-empty--table">
                            <h3>
                              {overview.orders.length === 0
                                ? copy.ledger.emptyQuietTitle
                                : copy.ledger.emptyFilterTitle}
                            </h3>
                            <p>
                              {overview.orders.length === 0
                                ? copy.ledger.emptyQuietBody
                                : copy.ledger.emptyFilterBody}
                            </p>
                            {hasFilters ? (
                              <button
                                type="button"
                                className="adm-btn adm-btn--ghost"
                                onClick={clearFilters}
                              >
                                {copy.ledger.clearFilters}
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>

              {filteredOrders.length > 12 ? (
                <div className="adm-ledger__foot">
                  <button
                    type="button"
                    className="adm-btn adm-btn--ghost"
                    onClick={() => setShowAllOrders((value) => !value)}
                  >
                    {showAllOrders
                      ? copy.ledger.showFewer
                      : copy.ledger.showAll(filteredOrders.length)}
                  </button>
                </div>
              ) : null}
            </section>

            <footer className="adm-foot">
              <p>
                {overview.storage.adminConfigured ? copy.foot.guardActive : copy.foot.guardOff}
              </p>
              <p>
                {copy.foot.storage(
                  copy.topbar.backend[overview.storage.backend],
                  overview.storage.automation.targetsConfigured,
                )}
              </p>
            </footer>
          </>
        ) : null}
      </main>

      {toast ? (
        <div
          key={toast.id}
          className="adm-toast"
          data-kind={toast.kind}
          role={toast.kind === 'err' ? 'alert' : 'status'}
          aria-live="polite"
        >
          <i aria-hidden="true" />
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label={copy.feedback.dismissToast}
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default AdminDashboard;
