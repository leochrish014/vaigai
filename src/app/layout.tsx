import type { Metadata, Viewport } from 'next';
import { INTRO_SESSION_KEY } from '@/lib/intro';
import './globals.css';

export const metadata: Metadata = {
  applicationName: 'Vaigai Milk Farm',
  title: 'Vaigai Milk Farm — fresh milk, curd and ghee from Madurai',
  description:
    'A2 milk, badam milk, rose milk, pot-set curd and bilona ghee, chilled and at your door by 5:30 in the morning.',
  keywords: [
    'Vaigai Milk',
    'A2 milk Madurai',
    'badam milk',
    'rose milk',
    'pot-set curd',
    'bilona ghee',
    'milk delivery Madurai',
    'dairy farm Madurai',
  ],
  authors: [{ name: 'Vaigai Milk Farm', url: 'https://vaigaimilk.com' }],
  creator: 'Vaigai Milk Farm',
  publisher: 'Vaigai Milk Farm',
  category: 'food',
  metadataBase: new URL('https://vaigaimilk.com'),
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    url: '/',
    locale: 'en_IN',
    siteName: 'Vaigai Milk Farm',
    title: 'Vaigai Milk Farm',
    description: 'Milk, curd and ghee from the farms around Madurai.',
    images: [
      {
        url: '/og/vaigai-milk.jpg',
        width: 1200,
        height: 630,
        alt: 'Vaigai Milk Farm — fresh milk, curd and ghee from Madurai',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vaigai Milk Farm',
    description: 'Milk, curd and ghee from the farms around Madurai.',
    images: ['/og/vaigai-milk.jpg'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#faf9f5',
};

/**
 * Stamp the visitor's last language and theme on `<html>` before the first
 * paint. `ExperienceProvider` keeps them in sync afterwards; this only stops a
 * one-frame cream flash for someone who chose Dark, or an English flash for
 * someone who reads Tamil.
 */
const BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem('vaigai-theme');var l=localStorage.getItem('vaigai-lang');if(t==='dark'||t==='bright')d.dataset.theme=t;if(l==='ta'||l==='en'){d.dataset.lang=l;d.lang=l==='ta'?'ta-IN':'en-IN';}var seen=false;try{seen=sessionStorage.getItem(${JSON.stringify(INTRO_SESSION_KEY)})==='1';}catch(e){}var calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;var isAdmin=window.location&&window.location.pathname&&window.location.pathname.indexOf('/admin')===0;d.dataset.intro=(seen||calm||isAdmin)?'skip':'active';}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-theme="bright" data-lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@400;500;600;700&family=DM+Mono:wght@400;500&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
