import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Vaigai Milk Farm',
    short_name: 'Vaigai Milk',
    description:
      'A2 milk, badam milk, rose milk, pot-set curd and bilona ghee from Madurai, at your door by 5:30 in the morning.',
    lang: 'en-IN',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#FAF9F6',
    theme_color: '#0F2B1D',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
