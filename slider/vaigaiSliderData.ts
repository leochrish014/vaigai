/**
 * Vaigai Milk: temporary slider artwork and art direction.
 *
 * These SVGs are stand-ins for the final photographed cut-outs. Every file is
 * authored at a fixed aspect ratio so a .webp can replace it without touching
 * layout:
 *
 *   product    -> 4 / 5 portrait (800 x 1000)
 *   ingredient -> 1 / 1 square   (240 x 240, a few at 120 x 160)
 *
 * Swap rules are in frontend/slider/README.md.
 */

export const SLIDER_ASSET_BASE = '/images/vaigai-slider/';

export const PRODUCT_ASPECT = 4 / 5;
export const INGREDIENT_ASPECT = 1;

export type SliderIngredient = {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  /** Centre position, percent of the stage. */
  readonly x: number;
  readonly y: number;
  /** Width, percent of the stage. */
  readonly size: number;
  /** Pointer-parallax strength in px at full tilt. */
  readonly depth: number;
  readonly rotate: number;
  readonly delay?: number;
  /** Drawn behind the product plate instead of in front of it. */
  readonly behind?: boolean;
};

export type SliderTone = {
  readonly bg: string;
  readonly surface: string;
  readonly ink: string;
  readonly muted: string;
  readonly accent: string;
  readonly line: string;
};

export type SliderVariant = {
  readonly id: 'milk' | 'badam' | 'rose' | 'curd';
  readonly tab: string;
  readonly kicker: string;
  readonly name: string;
  readonly nameTa: string;
  readonly tagline: string;
  readonly taglineTa: string;
  readonly note: string;
  readonly price: string;
  readonly unit: string;
  readonly priceNote?: string;
  /** Copy not yet in the live price list. */
  readonly temporary?: boolean;
  readonly tone: SliderTone;
  readonly product: { readonly src: string; readonly alt: string };
  readonly ingredients: readonly SliderIngredient[];
};

const product = (file: string, alt: string) => ({
  src: `${SLIDER_ASSET_BASE}${file}`,
  alt,
});

const ingredient = (
  id: string,
  file: string,
  alt: string,
  x: number,
  y: number,
  size: number,
  depth: number,
  rotate: number,
  delay = 0,
): SliderIngredient => ({
  id,
  src: `${SLIDER_ASSET_BASE}${file}`,
  alt,
  x,
  y,
  size,
  depth,
  rotate,
  delay,
});

export const vaigaiSliderData: readonly SliderVariant[] = [
  {
    id: 'milk',
    tab: 'Milk',
    kicker: 'Farm fresh',
    name: 'Farm Fresh Cow Milk',
    nameTa: 'பண்ணை பால்',
    tagline: 'Milked before sunrise, chilled within the hour, at your door by 5:30.',
    taglineTa: 'விடியற்காலையில் பால் கறந்து, ஒரு மணி நேரத்தில் குளிர்வித்து, காலை 5:30க்கு உங்கள் வாசலில்.',
    note: 'Full cream, single origin, from the fields around Madurai.',
    price: '₹32',
    unit: '500 ml',
    tone: {
      bg: '#F6EDD8',
      surface: '#FFFBF0',
      ink: '#14352A',
      muted: '#4A5A4E',
      accent: '#C9743F',
      line: 'rgba(20,53,42,.16)',
    },
    product: product('milk-product.svg', 'Vaigai Farm Fresh Cow Milk bottle'),
    ingredients: [
      { ...ingredient('splash', 'milk-splash.svg', 'A crown splash of fresh milk', 66, 70, 44, 14, -6, 0.05), behind: true },
      ingredient('drop-a', 'milk-drop.svg', 'A drop of milk', 22, 27, 8, 26, 12, 0.12),
      ingredient('drop-b', 'milk-drop.svg', 'A drop of milk', 79, 21, 6, 34, -16, 0.18),
      ingredient('drop-c', 'milk-drop.svg', 'A drop of milk', 15, 60, 5, 20, 6, 0.24),
    ],
  },
  {
    id: 'badam',
    tab: 'Badam',
    kicker: 'Slow roasted',
    name: 'Traditional Badam Milk',
    nameTa: 'பாதாம் பால்',
    tagline: 'Almonds roasted slowly, ground fine, steeped with saffron in cold milk.',
    taglineTa: 'மெதுவாக வறுத்த பாதாம், நன்கு அரைத்து, குங்குமப்பூவுடன் குளிர்ந்த பாலில்.',
    note: 'A glass for the afternoon, poured over ice if you like.',
    price: '₹55',
    unit: '250 ml',
    tone: {
      bg: '#F6DEB0',
      surface: '#FFF3D6',
      ink: '#4A2A0C',
      muted: '#6E5228',
      accent: '#B9621C',
      line: 'rgba(74,42,12,.18)',
    },
    product: product('badam-product.svg', 'Vaigai Traditional Badam Milk bottle'),
    ingredients: [
      ingredient('almond-a', 'badam-almond.svg', 'A blanched almond', 18, 69, 17, 16, -24, 0.06),
      ingredient('almond-b', 'badam-almond.svg', 'A blanched almond', 79, 74, 15, 22, 18, 0.14),
      ingredient('saffron-a', 'badam-saffron.svg', 'A pinch of saffron strands', 77, 23, 20, 30, 9, 0.1),
      ingredient('saffron-b', 'badam-saffron.svg', 'A pinch of saffron strands', 22, 20, 13, 36, -14, 0.2),
    ],
  },
  {
    id: 'rose',
    tab: 'Rose',
    kicker: 'Petal steeped',
    name: 'Rose Milk',
    nameTa: 'ரோஸ் பால்',
    tagline: 'Petal syrup stirred into cold milk, the colour of a Madurai evening.',
    taglineTa: 'இதழ் சிரப்பை குளிர்ந்த பாலில் கலந்தது, மதுரை மாலையின் நிறம்.',
    note: 'A summer glass. Best very cold, with a few petals on top.',
    price: '₹45',
    unit: '200 ml',
    temporary: true,
    tone: {
      bg: '#F4DCD5',
      surface: '#FDF2EE',
      ink: '#5C2B2B',
      muted: '#7A4A44',
      accent: '#B15647',
      line: 'rgba(92,43,43,.16)',
    },
    product: product('rose-product.svg', 'Vaigai Rose Milk bottle'),
    ingredients: [
      ingredient('petal-a', 'rose-petal.svg', 'A single rose petal', 17, 63, 20, 15, -19, 0.05),
      ingredient('petal-b', 'rose-petal.svg', 'A single rose petal', 78, 27, 22, 24, 17, 0.12),
      ingredient('petal-c', 'rose-petal.svg', 'A single rose petal', 82, 71, 12, 32, -7, 0.2),
      ingredient('petal-d', 'rose-petal.svg', 'A single rose petal', 24, 19, 12, 28, 26, 0.26),
    ],
  },
  {
    id: 'curd',
    tab: 'Curd & ghee',
    kicker: 'Set overnight',
    name: 'Village Curd & Ghee',
    nameTa: 'கிராமத் தயிர் & நெய்',
    tagline: 'Curd set overnight in clay. Ghee churned from the morning cream.',
    taglineTa: 'இரவு முழுவதும் மண்பானையில் தயிர். காலை கிரீமிலிருந்து கடைந்த நெய்.',
    note: 'The clay pot keeps it cool and thick. Ghee is sold separately.',
    price: '₹60',
    unit: '400 g',
    priceNote: 'Ghee ₹320 · 500 ml',
    tone: {
      bg: '#EFD3A8',
      surface: '#F9E9CD',
      ink: '#3E2210',
      muted: '#6B4A2C',
      accent: '#A85E2E',
      line: 'rgba(62,34,16,.18)',
    },
    product: product('curd-product.svg', 'Village set curd in a clay pot with a brass ghee jar'),
    ingredients: [
      ingredient('ghee-a', 'curd-ghee.svg', 'A bowl of golden ghee', 17, 24, 19, 16, -8, 0.05),
      ingredient('spoon', 'curd-spoon.svg', 'A wooden spoon with set curd', 84, 38, 25, 18, 7, 0.12),
      ingredient('ghee-b', 'curd-ghee.svg', 'A bowl of golden ghee', 13, 70, 11, 32, 14, 0.2),
    ],
  },
];
