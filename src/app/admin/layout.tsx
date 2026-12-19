import type { Metadata } from 'next';
import './admin.css';

export const metadata: Metadata = {
  title: 'Farm OS — Vaigai Milk Farm Admin',
  description: 'Private operations dashboard for Vaigai Milk Farm.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
