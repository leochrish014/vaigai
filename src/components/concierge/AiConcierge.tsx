'use client';

/**
 * Floating Vaigai AI Concierge — understated bottom-right corporate pill and
 * slide-up drawer backed by `POST /api/assistant`.
 *
 * Supports live Order ID status lookups, D2C family plans, B2C cafe crate quotes,
 * A2 & Bilona lab specs, B2B inquiry dispatch, and one-click cart injection.
 */

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ConciergeEmblem } from '@/components/brand/BrandEmblem';
import { useExperience } from '@/components/ExperienceProvider';
import { variantCopy } from '@/lib/i18n';
import {
  VAIGAI_VARIANTS,
  formatINR,
  type SalesChannel,
  type VaigaiVariantId,
} from '@/data/vaigaiVariants';
import type { AssistantAction } from '@/app/api/assistant/route';

type OrderSnapshot = {
  orderRef: string;
  status: string;
  channel: SalesChannel;
  slot: string;
  startDate: string;
  total: number;
  area: string;
  itemsSummary: string;
};

type Message = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: AssistantAction[];
  orderStatus?: OrderSnapshot | null;
  mode?: string;
};

export function AiConcierge({ dark = false }: { dark?: boolean }) {
  const { channel, setChannel, addToCart, openCart, copy, lang } = useExperience();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [b2bMode, setB2bMode] = useState(false);
  const [b2bDone, setB2bDone] = useState<string | null>(null);
  const [b2bForm, setB2bForm] = useState({
    business: '',
    name: '',
    phone: '',
    area: 'Anna Nagar',
    dailyLitres: '20',
  });
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: copy.concierge.welcome,
    },
  ]);

  /** The greeting follows the language switch; a real conversation is left alone. */
  useEffect(() => {
    setMessages((prev) =>
      prev.map((msg) => (msg.id === 'welcome' ? { ...msg, text: copy.concierge.welcome } : msg)),
    );
  }, [copy.concierge.welcome]);

  const logRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    const node = logRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, busy, open]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;

    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', text: clean };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setBusy(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          channel,
          lang,
          history: nextMessages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        reply?: string;
        actions?: AssistantAction[];
        orderStatus?: OrderSnapshot | null;
        mode?: string;
      };

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || copy.concierge.fallback,
          actions: data.actions,
          orderStatus: data.orderStatus,
          mode: data.mode,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: copy.concierge.network,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const runAction = (action: AssistantAction) => {
    if (action.type === 'switch_channel') {
      setChannel(action.channel);
      return;
    }
    if (action.type === 'open_cart') {
      setOpen(false);
      openCart();
      return;
    }
    if (action.type === 'add_items') {
      if (action.channel !== channel) setChannel(action.channel);
      action.items.forEach((item) => addToCart(item.variantId, item.quantity));
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          role: 'assistant',
          text: copy.concierge.added(copy.channels[action.channel].title),
          actions: [{ type: 'open_cart', label: copy.concierge.openBasket }],
        },
      ]);
      return;
    }
    if (action.type === 'add_pack') {
      if (channel !== 'd2c') setChannel('d2c');
      action.variantIds.forEach((id: VaigaiVariantId) => addToCart(id, 1));
      const names = action.variantIds
        .map((id) => {
          const found = VAIGAI_VARIANTS.find((v) => v.id === id);
          return found ? variantCopy(found, lang).shortName : id;
        })
        .join(' + ');
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          role: 'assistant',
          text: copy.concierge.packAdded(names),
          actions: [{ type: 'open_cart', label: copy.concierge.openBasket }],
        },
      ]);
    }
  };

  const submitB2B = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setB2bDone(null);
    try {
      const response = await fetch('/api/webhooks/automation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'b2b_inquiry',
          business: b2bForm.business,
          name: b2bForm.name,
          phone: b2bForm.phone,
          area: b2bForm.area,
          dailyLitres: Number.parseInt(b2bForm.dailyLitres, 10) || 20,
          products: ['Farm Fresh A2 Milk', 'Pot-Set Farm Curd'],
          source: 'ai-concierge-b2b',
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        inquiryRef?: string;
        queued?: boolean;
        delivery?: string;
        message?: string;
      };
      if (!response.ok || !data.ok) {
        setB2bDone(data.message ?? copy.concierge.b2bFail);
      } else {
        const ref = data.inquiryRef ?? '';
        setB2bDone(
          data.queued === false
            ? copy.concierge.b2bReceived(ref)
            : copy.concierge.b2bQueued(ref),
        );
        setB2bForm({ business: '', name: '', phone: '', area: 'Anna Nagar', dailyLitres: '20' });
      }
    } catch {
      setB2bDone(copy.concierge.b2bNetwork);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="concierge-root" data-tone={dark ? 'dark' : undefined}>
      {!open ? (
        <button
          type="button"
          className="concierge-pill"
          aria-expanded={false}
          aria-controls="vaigai-concierge"
          onClick={() => setOpen(true)}
        >
          <span className="concierge-pill__ring" aria-hidden="true">
            <ConciergeEmblem className="concierge-pill__mark" />
          </span>
          <span className="concierge-pill__text">
            <span className="concierge-pill__label">{copy.concierge.pill}</span>
            <em className="concierge-pill__sub">{copy.concierge.pillSub}</em>
          </span>
        </button>
      ) : null}

      {open ? (
        <aside
          id="vaigai-concierge"
          className="concierge-drawer"
          role="dialog"
          aria-modal="false"
          aria-label={copy.concierge.title}
        >
          <header className="concierge-head">
            <div className="concierge-head__id">
              <ConciergeEmblem className="concierge-head__mark" />
              <div>
                <p className="concierge-head__title">{copy.concierge.title}</p>
                <p className="concierge-head__sub">
                  {copy.concierge.sub(channel.toUpperCase())}
                </p>
              </div>
            </div>
            <div className="concierge-head__acts">
              <button
                type="button"
                className="concierge-tab"
                data-on={b2bMode ? 'true' : undefined}
                onClick={() => setB2bMode((v) => !v)}
              >
                {b2bMode ? copy.concierge.tabChat : copy.concierge.tabQuote}
              </button>
              <button
                type="button"
                className="concierge-close"
                aria-label={copy.concierge.close}
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
          </header>

          {b2bMode ? (
            <form className="concierge-b2b" onSubmit={submitB2B}>
              <p className="concierge-b2b__lead">{copy.concierge.b2bLead}</p>
              <label>
                {copy.concierge.business}
                <input
                  required
                  minLength={2}
                  value={b2bForm.business}
                  onChange={(e) => setB2bForm({ ...b2bForm, business: e.target.value })}
                />
              </label>
              <label>
                {copy.concierge.contact}
                <input
                  required
                  minLength={2}
                  value={b2bForm.name}
                  onChange={(e) => setB2bForm({ ...b2bForm, name: e.target.value })}
                />
              </label>
              <div className="concierge-b2b__row">
                <label>
                  {copy.concierge.phone}
                  <input
                    required
                    type="tel"
                    minLength={10}
                    maxLength={14}
                    value={b2bForm.phone}
                    onChange={(e) =>
                      setB2bForm({ ...b2bForm, phone: e.target.value.replace(/[^\d+]/g, '') })
                    }
                  />
                </label>
                <label>
                  {copy.concierge.litres}
                  <input
                    type="number"
                    min={3}
                    max={1000}
                    value={b2bForm.dailyLitres}
                    onChange={(e) => setB2bForm({ ...b2bForm, dailyLitres: e.target.value })}
                  />
                </label>
              </div>
              <label>
                {copy.concierge.area}
                <input
                  required
                  value={b2bForm.area}
                  onChange={(e) => setB2bForm({ ...b2bForm, area: e.target.value })}
                />
              </label>
              {b2bDone ? (
                <p className="concierge-b2b__status" role="status">
                  {b2bDone}
                </p>
              ) : null}
              <button type="submit" className="concierge-submit" disabled={busy}>
                {busy ? copy.concierge.sending : `${copy.concierge.submit} →`}
              </button>
            </form>
          ) : (
            <>
              <div className="concierge-log" ref={logRef} aria-live="polite">
                {messages.map((msg) => (
                  <div key={msg.id} className="concierge-turn" data-role={msg.role}>
                    <p className="concierge-bubble">{msg.text}</p>
                    {msg.orderStatus ? (
                      <div className="concierge-order">
                        <strong>
                          {msg.orderStatus.orderRef} · {msg.orderStatus.status.replaceAll('_', ' ')}
                        </strong>
                        <span>
                          {msg.orderStatus.slot} crate · {msg.orderStatus.startDate} ·{' '}
                          {msg.orderStatus.area}
                        </span>
                        <span>
                          {msg.orderStatus.itemsSummary} · {formatINR(msg.orderStatus.total)}
                        </span>
                      </div>
                    ) : null}
                    {msg.actions && msg.actions.length > 0 ? (
                      <div className="concierge-actions">
                        {msg.actions.map((action, idx) => (
                          <button
                            key={`${msg.id}-act-${idx}`}
                            type="button"
                            className="concierge-action"
                            onClick={() => runAction(action)}
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
                {busy ? (
                  <div className="concierge-turn" data-role="assistant">
                    <p className="concierge-bubble concierge-bubble--busy">{copy.concierge.busy}</p>
                  </div>
                ) : null}
              </div>

              <div className="concierge-starters">
                {copy.concierge.starters.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="concierge-chip"
                    onClick={() => void sendMessage(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form
                className="concierge-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(input);
                }}
              >
                <input
                  ref={inputRef}
                  type="text"
                  maxLength={500}
                  placeholder={copy.concierge.placeholder}
                  aria-label={copy.concierge.ask}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  aria-label={copy.concierge.send}
                >
                  →
                </button>
              </form>
            </>
          )}
        </aside>
      ) : null}
    </div>
  );
}

export default AiConcierge;
