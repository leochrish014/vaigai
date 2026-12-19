/**
 * Vaigai Milk Farm — the five products, their flavour identities and prices,
 * and the frame run the travelling bottle plays.
 *
 * The photograph is one 240-frame pour, shot on the farm set: 600 x 960, splash
 * first, the settled bottle last. The raw run is opaque and sits on a dark
 * green plate, so the canvas plays `/frames/bottle-webp/` — the same 240 frames,
 * alpha-keyed by `tools/image-pipeline/cut_frame_sequence.py`. Nothing but
 * `FRAME_SEQUENCE` knows the directory.
 *
 * All five flavours share that one photograph. What makes each of them a
 * different product on screen is the identity block below: a colour grade, a
 * frame-phase offset (different condensation on the glass), a cap seal, a neck
 * tag and an ingredient motif. The canvas and the cards both read from here.
 *
 * Prices are whole rupees, GST-inclusive, and are the single source of truth
 * for the order API: the browser sends ids and quantities, never money.
 */

/**
 * The frame run the bottle travels through.
 *
 * `dir` is the alpha-keyed copy the canvas paints: the same 240 frames, re-keyed
 * so the plate's haze is gone and written as WebP with alpha (~32 KB a frame
 * instead of ~424 KB of PNG, which is what lets the scrubber follow the wheel).
 * The untouched extraction lives in `raw-frames/bottle-raw/` at the project
 * root — outside `public`, so it is never served — and is kept so the pipeline
 * can be re-run without another shoot.
 */
export const FRAME_SEQUENCE = {
  /** Public path, trailing slash required. */
  dir: '/frames/bottle-webp/',
  /** Frames in the run. */
  totalFrames: 240,
  /** The number written in `frame_0001.webp`, not the index. */
  firstFrame: 1,
  /** Zero padding inside the file name. */
  pad: 4,
  extension: 'webp',
  /** Native pixel size, so a canvas or <img> can reserve the right box. */
  width: 600,
  height: 960,
} as const;

export type FrameSequenceData = {
  readonly dir: string;
  readonly totalFrames: number;
  readonly firstFrame: number;
  readonly pad: number;
  readonly extension: string;
  readonly width: number;
  readonly height: number;
};

/** `framePath(0)` → `/frames/bottle-webp/frame_0001.webp`; out-of-range values clamp. */
export function framePath(index: number, sequence: FrameSequenceData = FRAME_SEQUENCE): string {
  const last = sequence.totalFrames - 1;
  const i = Math.min(last, Math.max(0, Math.trunc(index) || 0));
  const n = String(sequence.firstFrame + i).padStart(sequence.pad, '0');
  return `${sequence.dir}frame_${n}.${sequence.extension}`;
}

/**
 * The milk splash run, keyed from `raw-videos/video_1.mp4`.
 *
 * 18 stills from the pour (the crown and the droplet field), used as the burst
 * between flavours. The green plate is keyed with a smooth ramp and the alpha
 * is feathered, so the milk has an anti-aliased edge at full-bleed size instead
 * of the stair-stepped cut the first pass left. The storm tiles read the same
 * stills from a 320 px set, because no tile is wider than 190 px.
 */
export const SPLASH_SEQUENCE = {
  dir: '/frames/splash-raw/',
  totalFrames: 18,
  firstFrame: 1,
  pad: 4,
  extension: 'webp',
  width: 960,
  height: 540,
} as const;

/** The same 18 stills at tile size, for the end-of-section droplet storm. */
export const SPLASH_STORM_SEQUENCE = {
  dir: '/frames/splash-sm/',
  totalFrames: SPLASH_SEQUENCE.totalFrames,
  firstFrame: 1,
  pad: 4,
  extension: 'webp',
  width: 320,
  height: 180,
} as const;

export function splashPath(index: number): string {
  const last = SPLASH_SEQUENCE.totalFrames - 1;
  const i = Math.min(last, Math.max(0, Math.trunc(index) || 0));
  const n = String(SPLASH_SEQUENCE.firstFrame + i).padStart(SPLASH_SEQUENCE.pad, '0');
  return `${SPLASH_SEQUENCE.dir}frame_${n}.${SPLASH_SEQUENCE.extension}`;
}

export function splashStormPath(index: number): string {
  const last = SPLASH_STORM_SEQUENCE.totalFrames - 1;
  const i = Math.min(last, Math.max(0, Math.trunc(index) || 0));
  const n = String(SPLASH_STORM_SEQUENCE.firstFrame + i).padStart(SPLASH_STORM_SEQUENCE.pad, '0');
  return `${SPLASH_STORM_SEQUENCE.dir}frame_${n}.${SPLASH_STORM_SEQUENCE.extension}`;
}

export type VaigaiVariantId =
  | 'a2-milk'
  | 'badam-milk'
  | 'rose-milk'
  | 'farm-curd'
  | 'cow-ghee'
  | 'fresh-butter'
  | 'fresh-carton';

/**
 * The two ways the farm sells.
 *
 * D2C is the home route: one bottle, or a three-pack of bottles.
 * B2C is the cafe/hotel route: wholesale rates and six-bottle crates.
 * The channel travels with every order; `/api/orders` picks the price table.
 */
export type SalesChannel = 'd2c' | 'b2c';

export const SALES_CHANNELS = [
  {
    id: 'd2c',
    label: 'D2C',
    title: 'Home daily',
    note: 'Bottles & 3-packs',
    cta: 'Add a bottle',
  },
  {
    id: 'b2c',
    label: 'B2C',
    title: 'Cafe / hotel',
    note: 'Wholesale crates',
    cta: 'Add a crate',
  },
] as const;

/** Bottles in one cafe/hotel crate. */
export const B2C_CASE_SIZE = 6;

/* ------------------------------------------------------------- the 3-pack */

/** Bottles in a farm pack. */
export const PACK_SIZE = 3;
/** Rupees taken off a pack, server-side, once three bottles are in it. */
export const PACK_SAVING = 30;

/** The two crates leave the farm every morning and every evening. */
export const DELIVERY_SLOTS = [
  { id: 'morning', label: 'Morning', window: '5:00 – 7:00 AM', short: '5:00 AM – 7:00 AM' },
  { id: 'evening', label: 'Evening', window: '4:00 – 6:00 PM', short: '4:00 PM – 6:00 PM' },
] as const;

export type DeliverySlot = (typeof DELIVERY_SLOTS)[number];
export type DeliverySlotId = DeliverySlot['id'];

export function deliverySlot(id: string): DeliverySlot {
  return DELIVERY_SLOTS.find((slot) => slot.id === id) ?? DELIVERY_SLOTS[0];
}

/**
 * Warm only: cream, saffron, rose, clay, ochre. No blue, no gradient stops —
 * the same six colours the site's price list and cards already use.
 */
export type FlavourColours = {
  /** The section ground this flavour sits on. */
  readonly ground: string;
  /** One step up from the ground (card, panel, frame). */
  readonly surface: string;
  /** The flavour's own colour: label rule, price, active tab. */
  readonly accent: string;
  /** Text that sits on `accent` (buttons, chips, price rules). */
  readonly onAccent: string;
  /** The accent's pair — almond, rose hip, clay, jaggery. */
  readonly ingredient: string;
  /** Text on `ground`. */
  readonly ink: string;
  /** Secondary text on `ground`. */
  readonly muted: string;
  /**
   * The cap foil / collar seal. This is the piece the eye reads first, so it
   * is deliberately its own colour: white-gold, ochre, crimson, earthen clay,
   * heritage gold.
   */
  readonly seal: string;
  /** Text and engraving on `seal`. */
  readonly onSeal: string;
};

/** Which ingredient burst the canvas and the cards draw around this bottle. */
export type MotifKind = 'drop' | 'almond' | 'petal' | 'curd' | 'ghee';

export type VaigaiVariant = {
  readonly id: VaigaiVariantId;
  /** What the customer reads. */
  readonly name: string;
  readonly nameTa: string;
  /** Two or three words for a tab or a chip. */
  readonly shortName: string;
  readonly shortNameTa: string;
  /** One line, under the name in the scrubber. */
  readonly tagline: string;
  readonly taglineTa: string;
  readonly description: string;
  readonly descriptionTa: string;
  /** Ingredient words that can float beside the bottle, in Tamil. */
  readonly notesTa: readonly string[];
  /** Whole rupees, GST-inclusive. */
  readonly price: number;
  /** Wholesale per-bottle rate for cafes, hotels and bulk crates. */
  readonly b2cPrice: number;
  /** GST-compliant HSN code (per backend/shared/invoice-engine.js). */
  readonly hsn: string;
  /** GST rate percentage (MRP is tax-inclusive). */
  readonly gstRate: number;
  /** Pack size, exactly as it is sold. */
  readonly unit: string;
  readonly currency: 'INR';
  /** Concise dairy & lab specifications shown in details and concierge. */
  readonly specs: {
    readonly fat: string;
    readonly snf: string;
    readonly protein: string;
    readonly shelfLife: string;
    readonly packaging: string;
  };
  /** Culinary & daily occasions from Madurai kitchens. */
  readonly occasions: readonly string[];
  /** Ingredient words that can float beside the bottle. */
  readonly notes: readonly string[];
  readonly colours: FlavourColours;
  readonly frameSequence: FrameSequenceData;
  /** Frame the scrubber opens on: the settled bottle, front on. */
  readonly posterFrame: number;
  /** 2–4 letters stamped on the cap seal and the card badge. */
  readonly badge: string;
  /** Text on the neck tag that hangs off the bottle. */
  readonly tag: string;
  /** Frame offset: each flavour is photographed at a different bead of water. */
  readonly phase: number;
  /** Canvas grade — subtle, so the milk still reads as milk. */
  readonly grade: string;
  /** Distinct transparent product cutout from vaigai-milk / public assets. */
  readonly cutoutImage: string;
  readonly cutoutWidth: number;
  readonly cutoutHeight: number;
  /** Full editorial/lifestyle photograph for cards, story & showcase. */
  readonly lifestyleImage: string;
  /** True for glass milk bottles that share the 240-frame bottle silhouette. */
  readonly usesBottleSequence: boolean;
  /** CSS grade for the DOM bottle in the cards. */
  readonly cardFilter: string;
  readonly motif: MotifKind;
};

export const VAIGAI_VARIANTS: readonly VaigaiVariant[] = [
  {
    id: 'a2-milk',
    name: 'Farm Fresh A2 Milk',
    nameTa: 'பண்ணை பால்',
    shortName: 'A2 milk',
    shortNameTa: 'A2 பால்',
    tagline: 'Drawn before sunrise, chilled to 4°C, at your door by 5:30.',
    taglineTa: 'சூரிய உதயத்திற்கு முன் கறந்து, 4°C-ல் குளிர்வித்து, காலை 5:30-க்கு வாசலில்.',
    description:
      'Single-herd A2 milk from the grazing herds around Madurai. Pasteurised the same morning, sealed in glass, and never powdered or reconstituted.',
    descriptionTa:
      'மதுரையை சுற்றியுள்ள மேய்ச்சல் மந்தைகளின் ஒரே மந்தை A2 பால். அதே காலையில் பாஸ்டரைஸ் செய்து கண்ணாடியில் முத்திரையிடப்படுகிறது — தூள் இல்லை, மறுசீரமைப்பு இல்லை.',
    price: 42,
    b2cPrice: 36,
    hsn: '0401',
    gstRate: 0,
    unit: '500 ml',
    currency: 'INR',
    specs: {
      fat: '3.5% min',
      snf: '8.5% min',
      protein: '3.2 g / 100 ml',
      shelfLife: '48 hrs chilled at 4°C',
      packaging: 'Returnable sanitised glass bottle',
    },
    occasions: ['Filter coffee', 'Morning tea', 'Kids & bedtime glass', 'Semiya payasam'],
    notes: ['A2 milk', 'glass bottle', 'before sunrise'],
    notesTa: ['A2 பால்', 'கண்ணாடி பாட்டில்', 'சூரிய உதயத்திற்கு முன்'],
    colours: {
      ground: '#f7f4ea',
      surface: '#e9e6d5',
      accent: '#2f6b4f',
      onAccent: '#f7f4ea',
      ingredient: '#9aa86a',
      ink: '#122a1c',
      muted: '#40584a',
      seal: '#f2e7c8',
      onSeal: '#263a22',
    },
    frameSequence: FRAME_SEQUENCE,
    posterFrame: 239,
    badge: 'A2',
    tag: 'A2 · whole milk',
    phase: 0,
    grade: 'saturate(1.04) contrast(1.04) brightness(1.01)',
    cutoutImage: '/assets/images/cut_milk.webp',
    cutoutWidth: 983,
    cutoutHeight: 659,
    lifestyleImage: '/assets/images/crate.webp',
    usesBottleSequence: true,
    cardFilter: 'saturate(1.04) contrast(1.04)',
    motif: 'drop',
  },
  {
    id: 'badam-milk',
    name: 'Traditional Badam Milk',
    nameTa: 'பாதாம் பால்',
    shortName: 'Badam',
    shortNameTa: 'பாதாம்',
    tagline: 'Roasted almonds, saffron and cardamom, ground fresh each batch.',
    taglineTa:
      'வறுத்த பாதாம், குங்குமப்பூ, ஏலக்காய் — ஒவ்வொரு தொகுதியும் புதிதாக அரைக்கப்படுகிறது.',
    description:
      'Almonds roasted on the same day, ground with saffron and a little cardamom, then folded into chilled milk. Sweet, but not a dessert.',
    descriptionTa:
      'அன்றே வறுத்த பாதாமை குங்குமப்பூ மற்றும் சிறிது ஏலக்காயுடன் அரைத்து, குளிர்ந்த பாலில் கலக்கிறோம். இனிப்பு, ஆனால் இனிப்பு உணவு அல்ல.',
    price: 55,
    b2cPrice: 47,
    hsn: '2202',
    gstRate: 5,
    unit: '250 ml',
    currency: 'INR',
    specs: {
      fat: '3.8%',
      snf: '9.2%',
      protein: '3.6 g / 100 ml',
      shelfLife: '72 hrs chilled at 4°C',
      packaging: 'Sealed glass bottle',
    },
    occasions: ['Evening snack', 'Banana almond smoothie', 'Post-workout chill'],
    notes: ['roasted almond', 'saffron', 'cardamom'],
    notesTa: ['வறுத்த பாதாம்', 'குங்குமப்பூ', 'ஏலக்காய்'],
    colours: {
      ground: '#fdf6e7',
      surface: '#f5e8cb',
      accent: '#d4881f',
      onAccent: '#2c1d0c',
      ingredient: '#a8641f',
      ink: '#2c1d0c',
      muted: '#5c4527',
      seal: '#c78f2e',
      onSeal: '#2c1d0c',
    },
    frameSequence: FRAME_SEQUENCE,
    posterFrame: 233,
    badge: 'BADAM',
    tag: 'Badam · saffron',
    phase: 6,
    grade: 'none',
    cutoutImage: '/assets/cutouts/badam_main.webp',
    cutoutWidth: 619,
    cutoutHeight: 565,
    lifestyleImage: '/assets/images/badam.webp',
    usesBottleSequence: false,
    cardFilter: 'none',
    motif: 'almond',
  },
  {
    id: 'rose-milk',
    name: 'Rose Milk',
    nameTa: 'ரோஸ் பால்',
    shortName: 'Rose',
    shortNameTa: 'ரோஸ்',
    tagline: 'Rose syrup, chilled milk and a few petals. Madurai in a glass.',
    taglineTa: 'ரோஸ் சிரப், குளிர்ந்த பால், சில இதழ்கள். ஒரு கிளாஸில் மதுரை.',
    description:
      'The summer drink of every street corner in the city, made with real rose syrup instead of essence. Best very cold.',
    descriptionTa:
      'நகரின் ஒவ்வொரு மூலைக் கடையின் கோடை பானம் — எசன்ஸ் அல்ல, உண்மையான ரோஸ் சிரப் கொண்டு. மிக குளிர்ந்ததாக சிறந்தது.',
    price: 45,
    b2cPrice: 38,
    hsn: '2202',
    gstRate: 5,
    unit: '250 ml',
    currency: 'INR',
    specs: {
      fat: '3.4%',
      snf: '8.8%',
      protein: '3.1 g / 100 ml',
      shelfLife: '72 hrs chilled at 4°C',
      packaging: 'Sealed glass bottle',
    },
    occasions: ['Madurai summer cooler', 'Afternoon refreshment', 'Dessert pairing'],
    notes: ['rose syrup', 'chilled milk', 'petals'],
    notesTa: ['ரோஸ் சிரப்', 'குளிர்ந்த பால்', 'இதழ்கள்'],
    colours: {
      ground: '#fdf1ee',
      surface: '#f8dfda',
      accent: '#b32543',
      onAccent: '#fff4f0',
      ingredient: '#7f2135',
      ink: '#33141b',
      muted: '#603039',
      seal: '#b32543',
      onSeal: '#fff4f0',
    },
    frameSequence: FRAME_SEQUENCE,
    posterFrame: 227,
    badge: 'ROSE',
    tag: 'Rose · chilled',
    phase: 12,
    grade: 'none',
    cutoutImage: '/assets/images/cut_rose.webp',
    cutoutWidth: 600,
    cutoutHeight: 960,
    lifestyleImage: '/assets/images/family.webp',
    usesBottleSequence: false,
    cardFilter: 'none',
    motif: 'petal',
  },
  {
    id: 'farm-curd',
    name: 'Pot-Set Farm Curd',
    nameTa: 'தயிர்',
    shortName: 'Curd',
    shortNameTa: 'தயிர்',
    tagline: 'Set overnight in a clay pot, thick enough to cut.',
    taglineTa: 'மண் பானையில் இரவு முழுவதும் அமைந்து, வெட்டும் அளவுக்கு கெட்டியான தயிர்.',
    description:
      'Whole milk cooled to setting temperature, cultured, and left in an unglazed clay pot so the whey drains and the curd stays cool and thick.',
    descriptionTa:
      'முழு பாலை அமைக்கும் வெப்பநிலைக்கு குளிர்வித்து, நொதி சேர்த்து, பூசப்படாத மண் பானையில் வைக்கிறோம் — மோர் வடிந்து தயிர் குளிர்ச்சியாகவும் கெட்டியாகவும் இருக்கும்.',
    price: 60,
    b2cPrice: 51,
    hsn: '0403',
    gstRate: 5,
    unit: '400 g',
    currency: 'INR',
    specs: {
      fat: '4.2%',
      snf: '9.5%',
      protein: '3.8 g / 100 g',
      shelfLife: '5 days refrigerated',
      packaging: 'Food-grade pot-set cup',
    },
    occasions: ['Thayir sadam (curd rice)', 'Idli & dosa breakfast', 'Millet porridge'],
    notes: ['clay pot', 'overnight set', 'whole milk'],
    notesTa: ['மண் பானை', 'இரவு அமைப்பு', 'முழு பால்'],
    colours: {
      ground: '#f8efe5',
      surface: '#efdfcd',
      accent: '#a95534',
      onAccent: '#f8efe5',
      ingredient: '#7f442b',
      ink: '#2a1a11',
      muted: '#534134',
      seal: '#8e4a31',
      onSeal: '#f8efe5',
    },
    frameSequence: FRAME_SEQUENCE,
    posterFrame: 221,
    badge: 'CURD',
    tag: 'Curd · clay pot',
    phase: 18,
    grade: 'none',
    cutoutImage: '/assets/images/cut_curd.webp',
    cutoutWidth: 721,
    cutoutHeight: 661,
    lifestyleImage: '/assets/images/curd.webp',
    usesBottleSequence: false,
    cardFilter: 'none',
    motif: 'curd',
  },
  {
    id: 'cow-ghee',
    name: 'Bilona Cow Ghee',
    nameTa: 'நெய்',
    shortName: 'Ghee',
    shortNameTa: 'நெய்',
    tagline: 'Hand-churned curd, slow-simmered butter, grainy and fragrant.',
    taglineTa: 'கையால் கடைந்த தயிர், மெதுவாக காய்ச்சிய வெண்ணெய் — தானியமாக, மணமாக.',
    description:
      'The old bilona method: curd churned to butter by hand, then simmered until the milk solids turn to gold. One jar takes a day.',
    descriptionTa:
      'பழைய பிலோனா முறை: தயிரை கையால் கடைந்து வெண்ணெயாக்கி, பால் பொடிகள் தங்கமாகும் வரை காய்ச்சுகிறோம். ஒரு ஜாடிக்கு ஒரு நாள்.',
    price: 320,
    b2cPrice: 288,
    hsn: '0405',
    gstRate: 5,
    unit: '500 ml',
    currency: 'INR',
    specs: {
      fat: '99.7% milk fat',
      snf: '0.1% moisture max',
      protein: 'Traditional bilona',
      shelfLife: '6 months ambient',
      packaging: 'Thick amber-tinted glass jar',
    },
    occasions: ['Ven pongal', 'Butter & ghee dosa', 'Festival payasam & halwa'],
    notes: ['bilona', 'hand-churned', 'slow-simmered'],
    notesTa: ['பிலோனா', 'கையால் கடைந்தது', 'மெதுவாக காய்ச்சியது'],
    colours: {
      ground: '#fbf0d7',
      surface: '#f2e0b6',
      accent: '#a86a12',
      onAccent: '#fbf0d7',
      ingredient: '#6b4a16',
      ink: '#221a0d',
      muted: '#54421f',
      seal: '#d3a23f',
      onSeal: '#231a0d',
    },
    frameSequence: FRAME_SEQUENCE,
    posterFrame: 215,
    badge: 'GHEE',
    tag: 'Ghee · bilona',
    phase: 26,
    grade: 'none',
    cutoutImage: '/assets/images/cut_ghee.webp',
    cutoutWidth: 688,
    cutoutHeight: 642,
    lifestyleImage: '/assets/images/ghee.webp',
    usesBottleSequence: false,
    cardFilter: 'none',
    motif: 'ghee',
  },
];

/** Additional SKUs merged from vaigai-milk for the full Shop Grid, 3-Pack & Cart. */
export const SHOP_EXTRA_VARIANTS: readonly VaigaiVariant[] = [
  {
    id: 'fresh-butter',
    name: 'Fresh Farm Butter',
    nameTa: 'வெண்ணெய்',
    shortName: 'Butter',
    shortNameTa: 'வெண்ணெய்',
    tagline: 'Cold, creamy and lightly salted for hot idlis and crisp dosas.',
    taglineTa: 'சூடான இட்லி, மொறுமொறு தோசைக்கு குளிர்ந்த, கிரீமி, லேசான உப்பு வெண்ணெய்.',
    description:
      'Churned from fresh cultured cream in small morning batches. Unbleached, rich and cold-packed.',
    descriptionTa:
      'புதிய நொதித்த கிரீமிலிருந்து சிறிய காலை தொகுதிகளாக கடையப்படுகிறது. வெளுக்கப்படாத, செறிவான, குளிர் பேக்.',
    price: 110,
    b2cPrice: 95,
    hsn: '0405',
    gstRate: 5,
    unit: '200 g',
    currency: 'INR',
    specs: {
      fat: '80% milk fat',
      snf: '1.5% salt-balanced',
      protein: 'Cultured cream',
      shelfLife: '14 days refrigerated',
      packaging: 'Food-grade wrapped block',
    },
    occasions: ['Crisp butter dosa', 'Hot idli & pongal', 'Baking & parottas'],
    notes: ['cultured cream', 'cold churned', 'lightly salted'],
    notesTa: ['நொதித்த கிரீம்', 'குளிர் கடைவு', 'லேசான உப்பு'],
    colours: {
      ground: '#fcf7e6',
      surface: '#f5eac6',
      accent: '#b88514',
      onAccent: '#261d09',
      ingredient: '#8c6412',
      ink: '#261d09',
      muted: '#5e4c21',
      seal: '#e3b341',
      onSeal: '#261d09',
    },
    frameSequence: FRAME_SEQUENCE,
    posterFrame: 239,
    badge: 'BUTTER',
    tag: 'Butter · 200 g',
    phase: 10,
    grade: 'none',
    cutoutImage: '/assets/images/cut_butter.webp',
    cutoutWidth: 782,
    cutoutHeight: 622,
    lifestyleImage: '/assets/images/butter.webp',
    usesBottleSequence: false,
    cardFilter: 'none',
    motif: 'ghee',
  },
  {
    id: 'fresh-carton',
    name: 'Vaigai Fresh Milk Carton',
    nameTa: 'வைகை ஃப்ரெஷ் பால்',
    shortName: 'Fresh Pack',
    shortNameTa: 'ஃப்ரெஷ் பேக்',
    tagline: 'Everyday pasteurised farm milk in a clean, sealed 500 ml carton.',
    taglineTa:
      'டிபன் பைகளுக்கும் பரபரப்பான காலைகளுக்கும் சுத்தமான, முத்திரையிட்ட 500 மி.லி கார்ட்டன்.',
    description:
      'Same single-herd Madurai milk as our glass bottle, packed in a leak-proof sealed 500 ml carton for tiffin bags and busy mornings.',
    descriptionTa:
      'எங்கள் கண்ணாடி பாட்டிலின் அதே ஒரே மந்தை மதுரை பால், கசிவு இல்லாத முத்திரையிட்ட 500 மி.லி கார்ட்டனில்.',
    price: 32,
    b2cPrice: 28,
    hsn: '0401',
    gstRate: 0,
    unit: '500 ml',
    currency: 'INR',
    specs: {
      fat: '3.5% min',
      snf: '8.5% min',
      protein: '3.2 g / 100 ml',
      shelfLife: '48 hrs chilled at 4°C',
      packaging: 'Sealed gable-top carton',
    },
    occasions: ['School lunchboxes', 'Daily tea & coffee', 'Family cooking'],
    notes: ['pasteurised', 'sealed carton', 'Madurai farm'],
    notesTa: ['பாஸ்டரைஸ்', 'முத்திரை கார்ட்டன்', 'மதுரை பண்ணை'],
    colours: {
      ground: '#f2f7f3',
      surface: '#e1ede4',
      accent: '#1a6b40',
      onAccent: '#f2f7f3',
      ingredient: '#3cb54a',
      ink: '#0d2a1c',
      muted: '#3c5747',
      seal: '#1a6b40',
      onSeal: '#ffffff',
    },
    frameSequence: FRAME_SEQUENCE,
    posterFrame: 239,
    badge: 'FRESH',
    tag: 'Carton · 500 ml',
    phase: 4,
    grade: 'none',
    cutoutImage: '/assets/cutouts/carton_main.webp',
    cutoutWidth: 408,
    cutoutHeight: 507,
    lifestyleImage: '/assets/images/carton.webp',
    usesBottleSequence: false,
    cardFilter: 'none',
    motif: 'drop',
  },
];

export const ALL_VARIANTS: readonly VaigaiVariant[] = [
  ...VAIGAI_VARIANTS,
  ...SHOP_EXTRA_VARIANTS,
];

/** O(1) lookup by id; `findVariant` is the null-returning form for input. */
export const VARIANT_BY_ID: Readonly<Record<VaigaiVariantId, VaigaiVariant>> = Object.freeze(
  ALL_VARIANTS.reduce(
    (all, variant) => ({ ...all, [variant.id]: variant }),
    {} as Record<VaigaiVariantId, VaigaiVariant>,
  ),
);

/** The price the UI and the server must agree on for a sales channel. */
export function priceFor(variant: VaigaiVariant, channel: SalesChannel): number {
  return channel === 'b2c' ? variant.b2cPrice : variant.price;
}

/** A cafe crate is six bottles; the D2C unit is one bottle. */
export function unitsFor(channel: SalesChannel): number {
  return channel === 'b2c' ? B2C_CASE_SIZE : 1;
}

/** One crate's price for a product in the cafe channel. */
export function casePrice(variant: VaigaiVariant): number {
  return variant.b2cPrice * B2C_CASE_SIZE;
}

export function channelInfo(channel: SalesChannel) {
  return SALES_CHANNELS.find((item) => item.id === channel) ?? SALES_CHANNELS[0];
}

export function findVariant(id: unknown): VaigaiVariant | null {
  if (typeof id !== 'string') return null;
  return Object.prototype.hasOwnProperty.call(VARIANT_BY_ID, id)
    ? VARIANT_BY_ID[id as VaigaiVariantId]
    : null;
}

/** The settled frame for a variant: the end of the pour, offset by its phase. */
export function settledFrame(variant: VaigaiVariant): number {
  return Math.max(0, Math.min(variant.frameSequence.totalFrames - 1, variant.posterFrame));
}

/** ₹1,280 — no decimals, Indian grouping. */
export function formatINR(rupees: number): string {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(rupees)}`;
}
