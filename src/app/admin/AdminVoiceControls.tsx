'use client';

/**
 * Segmented `EN | தமிழ்` language toggle and `BRIGHT | DARK` surface toggle
 * shared by the `/admin` top header and sign-in gate.
 */

import type { AdminCopy, AdminLang, AdminTheme } from '@/lib/adminI18n';

export type AdminVoiceControlsProps = {
  lang: AdminLang;
  setLang: (lang: AdminLang) => void;
  theme: AdminTheme;
  setTheme: (theme: AdminTheme) => void;
  copy: AdminCopy;
  className?: string;
};

export function AdminVoiceControls({
  lang,
  setLang,
  theme,
  setTheme,
  copy,
  className,
}: AdminVoiceControlsProps) {
  return (
    <div className={className ? `adm-voices ${className}` : 'adm-voices'}>
      <div className="adm-voice" role="group" aria-label={copy.controls.langAria}>
        <button
          type="button"
          lang="en"
          data-on={lang === 'en' ? 'true' : undefined}
          aria-pressed={lang === 'en'}
          onClick={() => setLang('en')}
        >
          EN
        </button>
        <span className="adm-voice__rule" aria-hidden="true" />
        <button
          type="button"
          lang="ta"
          data-on={lang === 'ta' ? 'true' : undefined}
          aria-pressed={lang === 'ta'}
          onClick={() => setLang('ta')}
        >
          தமிழ்
        </button>
      </div>

      <div className="adm-voice" role="group" aria-label={copy.controls.themeAria}>
        <button
          type="button"
          lang={lang}
          data-on={theme === 'bright' ? 'true' : undefined}
          aria-pressed={theme === 'bright'}
          title={copy.controls.brightTitle}
          onClick={() => setTheme('bright')}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="adm-voice__icon">
            <circle cx="8" cy="8" r="2.8" />
            <path d="M8 1.75v1.6M8 12.65v1.6M1.75 8h1.6M12.65 8h1.6M3.58 3.58l1.14 1.14M11.28 11.28l1.14 1.14M12.42 3.58l-1.14 1.14M4.72 11.28l-1.14 1.14" />
          </svg>
          <span>{copy.controls.bright}</span>
        </button>
        <span className="adm-voice__rule" aria-hidden="true" />
        <button
          type="button"
          lang={lang}
          data-on={theme === 'dark' ? 'true' : undefined}
          aria-pressed={theme === 'dark'}
          title={copy.controls.darkTitle}
          onClick={() => setTheme('dark')}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="adm-voice__icon">
            <path d="M12.7 10.15A5.15 5.15 0 0 1 5.85 3.3a5.25 5.25 0 1 0 6.85 6.85Z" />
          </svg>
          <span>{copy.controls.dark}</span>
        </button>
      </div>
    </div>
  );
}

export default AdminVoiceControls;
