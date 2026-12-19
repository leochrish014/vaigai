'use client';

/**
 * The slide-over basket and the one checkout.
 *
 * Everything the order needs lives here: the lines, the D2C/B2C order type, the
 * channel saving, the delivery slot, the address, and the confirmation. The
 * browser only ever sends ids and quantities; `/api/orders` re-prices the
 * basket from the same channel table and picks Atlas or Supabase.
 */

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  B2C_CASE_SIZE,
  DELIVERY_SLOTS,
  PACK_SAVING,
  PACK_SIZE,
  SALES_CHANNELS,
  deliverySlot,
  findVariant,
  formatINR,
  priceFor,
  unitsFor,
  type SalesChannel,
} from '@/data/vaigaiVariants';
import { useExperience } from '@/components/ExperienceProvider';
import { variantCopy } from '@/lib/i18n';

type Draft = {
  name: string;
  business: string;
  phone: string;
  line1: string;
  landmark: string;
  area: string;
  city: string;
  pincode: string;
  notes: string;
};

const EMPTY_DRAFT: Draft = {
  name: '',
  business: '',
  phone: '',
  line1: '',
  landmark: '',
  area: '',
  city: 'Madurai',
  pincode: '',
  notes: '',
};

type OrderResponse = {
  ok?: boolean;
  storage?: 'mongodb' | 'supabase' | 'memory';
  message?: string;
  errors?: string[];
  order?: {
    orderRef?: string;
    channel?: SalesChannel;
    amounts?: { subtotal?: number; discount?: number; total?: number };
  };
};

type Receipt = {
  ref: string;
  total: number;
  storage: string;
  slot: string;
  channel: SalesChannel;
  bottles: number;
};

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartTotal,
    channel,
    setChannel,
    setQuantity,
    clearCart,
    cartOpen,
    closeCart,
    copy,
    lang,
  } = useExperience();

  const [slot, setSlot] = useState<(typeof DELIVERY_SLOTS)[number]['id']>('morning');
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const idempotency = useRef<string | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const lines = useMemo(
    () =>
      (Object.entries(cart) as [string, number | undefined][]).flatMap(([id, quantity]) => {
        const variant = findVariant(id);
        if (!variant || !quantity) return [];
        return [{ variant, quantity }];
      }),
    [cart],
  );

  const retail = channel === 'd2c';
  const step = unitsFor(channel);
  const crateCount = Math.floor(cartCount / B2C_CASE_SIZE);
  const saving = retail && cartCount >= PACK_SIZE ? PACK_SAVING : 0;
  const payable = Math.max(0, cartTotal - saving);

  /* Escape closes; the page behind stops scrolling while the drawer is up. */
  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCart();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => closeRef.current?.focus(), 60);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
  }, [cartOpen, closeCart]);

  /* A new bottle after a confirmed order starts a new basket, not a stale receipt. */
  useEffect(() => {
    if (cartCount > 0 && receipt) setReceipt(null);
  }, [cartCount, receipt]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending || cartCount === 0) return;
    setError(null);

    const items = (Object.entries(cart) as [string, number | undefined][])
      .filter(([, quantity]) => (quantity ?? 0) > 0)
      .map(([variantId, quantity]) => ({ variantId, quantity }));

    if (!idempotency.current) {
      idempotency.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `vaigai-${Date.now()}`;
    }

    setSending(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-idempotency-key': idempotency.current,
        },
        body: JSON.stringify({
          customer: {
            name: draft.name,
            phone: draft.phone,
            business: draft.business || undefined,
          },
          address: {
            line1: draft.line1,
            landmark: draft.landmark || undefined,
            area: draft.area,
            city: draft.city,
            pincode: draft.pincode,
          },
          items,
          channel,
          pack: retail && cartCount >= PACK_SIZE,
          slot,
          source: `next-cart-drawer-${channel}`,
          notes: draft.notes || undefined,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as OrderResponse;

      if (!response.ok || !payload.ok || !payload.order?.orderRef) {
        const detail =
          payload.errors && payload.errors.length > 0
            ? payload.errors.slice(0, 2).join(' ')
            : payload.message ?? copy.cart.fail;
        setError(detail);
        return;
      }

      setReceipt({
        ref: payload.order.orderRef,
        total: payload.order.amounts?.total ?? payable,
        storage: payload.storage ?? 'mongodb',
        slot,
        channel,
        bottles: cartCount,
      });
      setDraft(EMPTY_DRAFT);
      clearCart();
      idempotency.current = null;
    } catch {
      setError(copy.cart.network);
    } finally {
      setSending(false);
    }
  };

  const done = () => {
    setReceipt(null);
    setError(null);
    closeCart();
  };

  const confirmed = receipt ? deliverySlot(receipt.slot) : DELIVERY_SLOTS[0];
  const receiptRetail = receipt ? receipt.channel === 'd2c' : retail;

  return (
    <>
      <div
        className="cart-scrim"
        data-open={cartOpen ? 'true' : undefined}
        onClick={closeCart}
        aria-hidden="true"
      />
      <aside
        id="basket"
        className="cart-drawer"
        data-open={cartOpen ? 'true' : undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby="basket-title"
        aria-hidden={cartOpen ? undefined : 'true'}
      >
        <header className="cart-drawer__head">
          <div>
            <p className="cart-drawer__kicker">
              {copy.nav.basket} · {retail ? copy.cart.kickerD2c : copy.cart.kickerB2c}
            </p>
            <h2 id="basket-title" className="cart-drawer__title">
              {receipt
                ? copy.cart.titleDone
                : cartCount === 0
                  ? copy.cart.titleEmpty
                  : retail
                    ? copy.cart.titleBottles(cartCount)
                    : copy.cart.titleCrates(crateCount, cartCount)}
            </h2>
          </div>
          <button
            type="button"
            className="cart-drawer__close"
            onClick={closeCart}
            aria-label={copy.cart.close}
            ref={closeRef}
          >
            ×
          </button>
        </header>

        <div className="cart-drawer__body">
          {receipt ? (
            <div className="order-done" role="status">
              <span className="order-done__tick" aria-hidden="true">
                ✓
              </span>
              <p className="order-done__ref">{receipt.ref}</p>
              <p className="order-done__lead">
                {copy.cart.doneLead(
                  (confirmed.id === 'morning' ? copy.foot.morning : copy.foot.evening).toLowerCase(),
                  confirmed.window,
                )}
              </p>
              <dl className="order-done__facts">
                <div>
                  <dt>{copy.cart.orderType}</dt>
                  <dd>{receiptRetail ? copy.cart.orderTypeD2c : copy.cart.orderTypeB2c}</dd>
                </div>
                <div>
                  <dt>{receiptRetail ? copy.cart.bottlesLabel : copy.cart.cratesLabel}</dt>
                  <dd>
                    {receiptRetail
                      ? receipt.bottles
                      : copy.cart.cratesValue(
                          Math.floor(receipt.bottles / B2C_CASE_SIZE),
                          receipt.bottles,
                        )}
                  </dd>
                </div>
                <div>
                  <dt>{copy.cart.payable}</dt>
                  <dd>{formatINR(receipt.total)}</dd>
                </div>
                <div>
                  <dt>{copy.cart.savedIn}</dt>
                  <dd>{receipt.storage === 'supabase' ? copy.cart.ledger : copy.cart.orderBook}</dd>
                </div>
              </dl>
              <p className="order-done__note">{copy.cart.keepRef}</p>
              <button type="button" className="cart-primary" onClick={done}>
                {copy.cart.done} <span aria-hidden="true">→</span>
              </button>
            </div>
          ) : lines.length === 0 ? (
            <div className="cart-empty">
              <p>{copy.cart.emptyBody}</p>
              <a className="cart-primary" href="#shop" onClick={closeCart}>
                {copy.cart.goShop} <span aria-hidden="true">↓</span>
              </a>
            </div>
          ) : (
            <>
              <ul className="cart-lines">
                {lines.map(({ variant, quantity }) => {
                  const product = variantCopy(variant, lang);
                  return (
                    <li className="cart-line" key={variant.id}>
                      <img
                        src={variant.cutoutImage}
                        alt=""
                        width={variant.cutoutWidth}
                        height={variant.cutoutHeight}
                        loading="lazy"
                        style={{ filter: variant.cardFilter, objectFit: 'contain' }}
                      />
                      <span className="cart-line__name">
                        {product.shortName}
                        <em>
                          {retail
                            ? variant.unit
                            : copy.cart.crateLine(quantity / B2C_CASE_SIZE, variant.unit)}
                        </em>
                      </span>
                      <span className="cart-qty">
                        <button
                          type="button"
                          aria-label={
                            retail
                              ? copy.cart.removeOne(product.name)
                              : copy.cart.removeCrate(product.name)
                          }
                          onClick={() => setQuantity(variant.id, quantity - step)}
                        >
                          −
                        </button>
                        <span>{quantity}</span>
                        <button
                          type="button"
                          aria-label={
                            retail ? copy.cart.addOne(product.name) : copy.cart.addCrate(product.name)
                          }
                          onClick={() => setQuantity(variant.id, quantity + step)}
                        >
                          +
                        </button>
                      </span>
                      <span className="cart-line__price">
                        {formatINR(priceFor(variant, channel) * quantity)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <dl className="cart-totals">
                <div>
                  <dt>
                    {retail ? copy.cart.bottlesTotal : copy.cart.bottlesPerCrate(B2C_CASE_SIZE)}
                  </dt>
                  <dd>{formatINR(cartTotal)}</dd>
                </div>
                {saving > 0 ? (
                  <div data-saving="true">
                    <dt>{copy.cart.saving}</dt>
                    <dd>− {formatINR(saving)}</dd>
                  </div>
                ) : null}
                {!retail ? (
                  <div>
                    <dt>{copy.cart.cafeRate}</dt>
                    <dd>{copy.cart.cafeApplied}</dd>
                  </div>
                ) : null}
                <div className="cart-totals__total">
                  <dt>{copy.cart.total}</dt>
                  <dd>{formatINR(payable)}</dd>
                </div>
              </dl>

              <form className="checkout" onSubmit={submit}>
                <fieldset className="checkout__channels">
                  <legend>{copy.cart.orderTypeLegend}</legend>
                  <div className="checkout__channel-row">
                    {SALES_CHANNELS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="channel-pill"
                        data-on={channel === item.id ? 'true' : undefined}
                        aria-pressed={channel === item.id}
                        onClick={() => setChannel(item.id)}
                      >
                        <strong>{item.label}</strong>
                        <span>{copy.channels[item.id].title}</span>
                        <em>{copy.channels[item.id].note}</em>
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="checkout__slots">
                  <legend>{copy.cart.slotLegend}</legend>
                  <div className="checkout__slot-row">
                    {DELIVERY_SLOTS.map((item) => (
                      <label
                        key={item.id}
                        className="slot-pill"
                        data-on={slot === item.id ? 'true' : undefined}
                      >
                        <input
                          type="radio"
                          name="delivery-slot"
                          value={item.id}
                          checked={slot === item.id}
                          onChange={() => setSlot(item.id)}
                        />
                        <span>{item.id === 'morning' ? copy.foot.morning : copy.foot.evening}</span>
                        <em>{item.short}</em>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="checkout__row">
                  <label>
                    {retail ? copy.cart.customerName : copy.cart.contactName}
                    <input
                      required
                      minLength={2}
                      maxLength={80}
                      autoComplete="name"
                      value={draft.name}
                      onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    />
                  </label>
                  <label>
                    {copy.cart.mobile}
                    <input
                      required
                      type="tel"
                      inputMode="tel"
                      minLength={10}
                      maxLength={14}
                      autoComplete="tel"
                      value={draft.phone}
                      onChange={(event) =>
                        setDraft({ ...draft, phone: event.target.value.replace(/[^\d+]/g, '') })
                      }
                    />
                  </label>
                </div>

                {!retail ? (
                  <label>
                    {copy.cart.business}
                    <input
                      minLength={2}
                      maxLength={120}
                      autoComplete="organization"
                      value={draft.business}
                      onChange={(event) => setDraft({ ...draft, business: event.target.value })}
                    />
                  </label>
                ) : null}

                <label>
                  {copy.cart.line1}
                  <input
                    required
                    minLength={4}
                    maxLength={120}
                    autoComplete="address-line1"
                    value={draft.line1}
                    onChange={(event) => setDraft({ ...draft, line1: event.target.value })}
                  />
                </label>

                <div className="checkout__row">
                  <label>
                    {copy.cart.area}
                    <input
                      required
                      minLength={2}
                      maxLength={60}
                      autoComplete="address-level2"
                      value={draft.area}
                      onChange={(event) => setDraft({ ...draft, area: event.target.value })}
                    />
                  </label>
                  <label>
                    {copy.cart.landmark}
                    <input
                      maxLength={120}
                      autoComplete="address-line2"
                      value={draft.landmark}
                      onChange={(event) => setDraft({ ...draft, landmark: event.target.value })}
                    />
                  </label>
                </div>

                <div className="checkout__row">
                  <label>
                    {copy.cart.city}
                    <input
                      required
                      minLength={2}
                      maxLength={60}
                      autoComplete="address-level1"
                      value={draft.city}
                      onChange={(event) => setDraft({ ...draft, city: event.target.value })}
                    />
                  </label>
                  <label>
                    {copy.cart.pincode}
                    <input
                      required
                      inputMode="numeric"
                      pattern="6[0-9]{5}"
                      maxLength={6}
                      autoComplete="postal-code"
                      value={draft.pincode}
                      onChange={(event) => setDraft({ ...draft, pincode: event.target.value })}
                    />
                  </label>
                </div>

                <label>
                  {copy.cart.notes}
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={draft.notes}
                    onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
                  />
                </label>

                {error ? (
                  <p className="checkout__error" role="alert">
                    {error}
                  </p>
                ) : null}

                <button type="submit" className="cart-primary" disabled={sending}>
                  {sending
                    ? copy.cart.sending
                    : `${copy.cart.placeOrder} · ${formatINR(payable)}`}
                  <span aria-hidden="true">{sending ? '·' : '→'}</span>
                </button>
                <p className="checkout__note">{copy.cart.note}</p>
              </form>

              <button type="button" className="cart-clear" onClick={clearCart}>
                {copy.cart.clear}
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

export default CartDrawer;
