import fs from 'node:fs';
import path from 'node:path';
import { Experience } from '@/components/Experience';
import { ALL_VARIANTS } from '@/data/vaigaiVariants';

/**
 * The route is a server component; every moving part lives in `Experience`.
 * Keeping the page itself static means the intro plate, the frame loader and
 * the canvas hydrate together, with no data fetch in the way of the first
 * paint.
 *
 * The structured data below is written once, on the server, from the same
 * catalogue the shop prices from — no second price list to drift.
 */

const ZONES = ['Anna Nagar', 'KK Nagar', 'Goripalayam', 'Teppakulam', 'Thirunagar', 'Tallakulam', 'Villapuram'];

function structuredData() {
  const business = {
    '@type': 'LocalBusiness',
    '@id': 'https://vaigaimilk.com/#farm',
    name: 'Vaigai Milk Farm',
    description:
      'A2 milk, badam milk, rose milk, pot-set curd and bilona ghee from the farms around Madurai, glass-bottled the same morning.',
    image: 'https://vaigaimilk.com/og/vaigai-milk.jpg',
    url: 'https://vaigaimilk.com/',
    telephone: '+91-98765-43210',
    priceRange: '₹32 – ₹320',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Goripalayam',
      addressLocality: 'Madurai',
      addressRegion: 'Tamil Nadu',
      postalCode: '625002',
      addressCountry: 'IN',
    },
    geo: { '@type': 'GeoCoordinates', latitude: 9.9252, longitude: 78.1198 },
    areaServed: ZONES.map((zone) => ({ '@type': 'Place', name: `${zone}, Madurai` })),
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '05:00',
        closes: '19:00',
      },
    ],
    makesOffer: ALL_VARIANTS.map((variant) => ({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Product',
        name: variant.name,
        description: variant.description,
        category: 'Dairy',
        image: `https://vaigaimilk.com${variant.cutoutImage}`,
      },
      price: variant.price,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
    })),
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [
      business,
      {
        '@type': 'WebSite',
        '@id': 'https://vaigaimilk.com/#site',
        url: 'https://vaigaimilk.com/',
        name: 'Vaigai Milk Farm',
        inLanguage: 'en-IN',
        publisher: { '@id': 'https://vaigaimilk.com/#farm' },
      },
    ],
  };
}

export default function Home() {
  const hasAmbientAudio = fs.existsSync(
    path.join(process.cwd(), 'public', 'audio', 'vaigai-ambient.mp3'),
  );

  return (
    <>
      <script
        type="application/ld+json"
        // Server-rendered from the catalogue; no user input reaches this string.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()) }}
      />
      <Experience hasAmbientAudio={hasAmbientAudio} />
    </>
  );
}
