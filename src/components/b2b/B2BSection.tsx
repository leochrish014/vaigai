'use client';

/**
 * Dedicated B2B Bulk Supply section (`#b2b`) — cafes, hotels, tiffin stalls &
 * caterers across Madurai, wired to wholesale crate mode and `POST /api/webhooks/automation`.
 */

import { useState, type FormEvent } from 'react';
import { B2C_CASE_SIZE, VAIGAI_VARIANTS, casePrice, formatINR } from '@/data/vaigaiVariants';
import { useExperience } from '@/components/ExperienceProvider';
import { variantCopy } from '@/lib/i18n';

export function B2BSection() {
  const { setChannel, addToCart, openCart, copy, lang } = useExperience();
  const [form, setForm] = useState({
    business: '',
    name: '',
    phone: '',
    area: 'Goripalayam',
    dailyLitres: '24',
    notes: '',
  });
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const switchWholesale = () => {
    setChannel('b2c');
    addToCart('a2-milk', B2C_CASE_SIZE);
    openCart();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setResult(null);

    try {
      const response = await fetch('/api/webhooks/automation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'b2b_inquiry',
          business: form.business,
          name: form.name,
          phone: form.phone,
          area: form.area,
          dailyLitres: Number.parseInt(form.dailyLitres, 10) || 24,
          products: ['Farm Fresh A2 Milk', 'Pot-Set Farm Curd', 'Bilona Cow Ghee'],
          notes: form.notes || undefined,
          source: 'b2b-bulk-section',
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
        setResult(data.message ?? copy.b2b.fail);
      } else {
        const ref = data.inquiryRef ?? '';
        setResult(
          data.queued === false ? copy.b2b.received(ref) : copy.b2b.queued(ref),
        );
        setForm({
          business: '',
          name: '',
          phone: '',
          area: 'Goripalayam',
          dailyLitres: '24',
          notes: '',
        });
      }
    } catch {
      setResult(copy.b2b.network);
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="b2b" className="b2b" aria-labelledby="b2b-title">
      <div className="b2b-grid">
        <div className="b2b-copy">
          <p className="b2b-eyebrow">
            <span>05</span> {copy.b2b.eyebrow}
          </p>
          <h2 id="b2b-title" className="b2b-title">
            {copy.b2b.titleA}
            <span>{copy.b2b.titleB}</span>
          </h2>
          <p className="b2b-lead">{copy.b2b.lead}</p>

          <div className="b2b-rates">
            {VAIGAI_VARIANTS.slice(0, 4).map((v) => (
              <div key={v.id} className="b2b-rate">
                <strong>{variantCopy(v, lang).shortName}</strong>
                <span>
                  {formatINR(casePrice(v))} / {copy.b2b.perCrate}
                </span>
                <em>
                  {B2C_CASE_SIZE} × {v.unit}
                </em>
              </div>
            ))}
          </div>

          <div className="b2b-media b2b-media--single">
            <figure className="b2b-media__card">
              <img
                src="/assets/images/crate.webp"
                alt={copy.b2b.crateAlt}
                width={1376}
                height={768}
                loading="lazy"
              />
            </figure>
          </div>

          <button type="button" className="b2b-switch" onClick={switchWholesale}>
            {copy.b2b.switch} →
          </button>
        </div>

        <form className="b2b-form" onSubmit={submit}>
          <h3>{copy.b2b.formTitle}</h3>
          <p>{copy.b2b.formSub}</p>
          <label>
            {copy.b2b.business}
            <input
              required
              minLength={2}
              maxLength={120}
              placeholder={copy.b2b.businessPlaceholder}
              value={form.business}
              onChange={(e) => setForm({ ...form, business: e.target.value })}
            />
          </label>
          <div className="b2b-form__row">
            <label>
              {copy.b2b.contact}
              <input
                required
                minLength={2}
                maxLength={80}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              {copy.b2b.mobile}
              <input
                required
                type="tel"
                minLength={10}
                maxLength={14}
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value.replace(/[^\d+]/g, '') })
                }
              />
            </label>
          </div>
          <div className="b2b-form__row">
            <label>
              {copy.b2b.area}
              <input
                required
                minLength={2}
                maxLength={60}
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
              />
            </label>
            <label>
              {copy.b2b.litres}
              <input
                type="number"
                min={3}
                max={2000}
                value={form.dailyLitres}
                onChange={(e) => setForm({ ...form, dailyLitres: e.target.value })}
              />
            </label>
          </div>
          <label>
            {copy.b2b.notes}
            <textarea
              rows={2}
              maxLength={300}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </label>
          {result ? (
            <p className="b2b-form__status" role="status">
              {result}
            </p>
          ) : null}
          <button type="submit" className="b2b-form__submit" disabled={sending}>
            {sending ? copy.b2b.sending : `${copy.b2b.submit} →`}
          </button>
        </form>
      </div>
    </section>
  );
}

export default B2BSection;
