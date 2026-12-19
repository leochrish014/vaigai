'use client';

/**
 * Admin gate. Server-rendered `/admin` decides whether to show this or the
 * dashboard; this form only exchanges the access key for an HttpOnly session
 * cookie via `POST /api/admin/auth`. The token is never stored client-side.
 */

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { BrandEmblem } from '@/components/brand/BrandEmblem';
import { useAdminPreferences } from '@/lib/adminI18n';
import { AdminVoiceControls } from './AdminVoiceControls';

export type AdminLoginProps = {
  configured: boolean;
  reason?: 'missing' | 'placeholder' | 'too_short';
};

export function AdminLogin({ configured, reason }: AdminLoginProps) {
  const router = useRouter();
  const { lang, setLang, theme, setTheme, copy } = useAdminPreferences();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !configured) return;
    if (!token.trim()) {
      setError(copy.login.enterKeyError);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim() }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; message?: string }
        | null;
      if (!response.ok || !payload?.ok) {
        setError(payload?.message ?? copy.login.verifyError);
        setBusy(false);
        return;
      }
      setToken('');
      router.refresh();
    } catch {
      setError(copy.login.networkError);
      setBusy(false);
    }
  };

  const setupHint =
    reason === 'too_short'
      ? copy.login.hintTooShort
      : reason === 'placeholder'
        ? copy.login.hintPlaceholder
        : copy.login.hintMissing;

  return (
    <main className="adm-auth" data-theme={theme} data-lang={lang}>
      <div className="adm-auth__glow" aria-hidden="true" />
      <div className="adm-auth__grain" aria-hidden="true" />

      <section className="adm-auth__card" aria-labelledby="adm-login-title">
        <div className="adm-auth__brand">
          <div className="adm-brand">
            <BrandEmblem className="adm-brand__mark" field={false} />
            <div className="adm-brand__word">
              <span>{copy.topbar.brandWord}</span>
              <em>{copy.topbar.brandAuthSub}</em>
            </div>
          </div>

          <div className="adm-auth__pitch">
            <p className="adm-kicker">{copy.login.kicker}</p>
            <h1 id="adm-login-title">
              {copy.login.titleLine1}
              <br />
              <em>{copy.login.titleEm}</em>
            </h1>
            <p className="adm-auth__lead">{copy.login.lead}</p>
          </div>

          <dl className="adm-auth__timeline">
            {copy.login.timeline.map((entry) => (
              <div key={entry.time}>
                <dt>{entry.time}</dt>
                <dd>{entry.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="adm-auth__panel">
          <div className="adm-auth__panel-bar">
            <p className="adm-kicker">{copy.login.privateAccess}</p>
            <AdminVoiceControls
              lang={lang}
              setLang={setLang}
              theme={theme}
              setTheme={setTheme}
              copy={copy}
            />
          </div>

          <div className="adm-auth__panel-head">
            <h2>{copy.login.signInTitle}</h2>
            <p>{copy.login.signInLead}</p>
          </div>

          {configured ? (
            <form className="adm-auth__form" onSubmit={submit} noValidate>
              <label className="adm-field" htmlFor="adm-token">
                <span>{copy.login.keyLabel}</span>
                <div className="adm-field__control">
                  <input
                    id="adm-token"
                    name="token"
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoFocus
                    spellCheck={false}
                    value={token}
                    onChange={(event) => setToken(event.target.value)}
                    placeholder="••••••••••••••••••••••••"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? 'adm-token-error' : undefined}
                    disabled={busy}
                  />
                  <button
                    type="button"
                    className="adm-field__toggle"
                    onClick={() => setShow((value) => !value)}
                    aria-label={show ? copy.login.hideAria : copy.login.showAria}
                  >
                    {show ? copy.login.hide : copy.login.show}
                  </button>
                </div>
              </label>

              {error ? (
                <p id="adm-token-error" className="adm-auth__error" role="alert">
                  {error}
                </p>
              ) : null}

              <button type="submit" className="adm-auth__submit" disabled={busy}>
                <span>{busy ? copy.login.checking : copy.login.submit}</span>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path
                    d="M4 10h12M11 5l5 5-5 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <p className="adm-auth__fine">{copy.login.fine}</p>
            </form>
          ) : (
            <div className="adm-auth__setup" role="status">
              <span className="adm-auth__setup-pill">{copy.login.setupPill}</span>
              <h3>{copy.login.lockedTitle}</h3>
              <p>{setupHint}</p>
              <p>
                {copy.login.setupInstructionsA}
                <code>.env.local</code>
                {copy.login.setupInstructionsB}
              </p>
              <pre>
                <code>ADMIN_TOKEN=use-a-long-random-value-of-12-plus-chars</code>
              </pre>
              <p className="adm-auth__fine">
                {copy.login.setupFineA}
                <code>NEXT_PUBLIC_</code>.
              </p>
            </div>
          )}

          <div className="adm-auth__foot">
            <a href="/">{copy.login.backHome}</a>
            <span>{copy.login.secureFoot}</span>
          </div>
        </div>
      </section>
    </main>
  );
}

export default AdminLogin;
