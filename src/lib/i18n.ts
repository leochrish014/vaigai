/**
 * The site's two voices.
 *
 * Every string a visitor can read is written once, here, in English and in
 * Tamil. Components never hard-code copy: they read the resolved dictionary
 * from `ExperienceProvider` (`const { copy } = useExperience()`), so switching
 * the language re-renders the page in place — no reload, no second route, no
 * lost basket.
 *
 * `en` is the shape; `ta` is typed as the same shape, so a missing or
 * misspelled key is a compile error rather than an English word left stranded
 * in the Tamil page.
 *
 * Product names, taglines and notes live beside the products themselves
 * (`vaigaiVariants.ts`), because prices and copy are sold together.
 */

export type Lang = 'en' | 'ta';
export type Theme = 'bright' | 'dark';

const en = {
  meta: {
    language: 'Language',
    theme: 'Colour theme',
    bright: 'Bright',
    dark: 'Dark',
    english: 'English',
    tamil: 'தமிழ்',
  },

  common: {
    bottle: 'bottle',
    bottles: 'bottles',
    crate: 'crate',
    crates: 'crates',
    basket: 'basket',
    add: 'Add',
    remove: 'Remove',
    perCrate: 'crate',
    gst: 'GST included',
  },

  /** The two sales channels, as the bar, the sheet and the basket name them. */
  channels: {
    d2c: { title: 'Home daily', note: 'Bottles & 3-packs', cta: 'Add a bottle' },
    b2c: { title: 'Cafe / hotel', note: 'Wholesale crates', cta: 'Add a crate' },
  },

  nav: {
    links: ['Home', 'Products', 'Farm Story', 'Range Film', '3-Pack', 'B2B', 'FAQ'],
    sections: 'Sections',
    menuSections: 'Menu sections',
    brand: 'Vaigai Milk Farm',
    brandAria: 'Vaigai Milk Farm, back to the top',
    morningSlot: 'Morning slot',
    morningCrate: 'Morning crate',
    basket: 'Basket',
    basketAria: (count: number) => `Basket, ${count} bottle${count === 1 ? '' : 's'}`,
    menuOpen: 'Open menu',
    menuClose: 'Close menu',
    closeMenu: 'Close menu',
    orderingAs: 'Ordering as',
    retailHint: 'Retail bottles · home delivery across Madurai',
    wholesaleHint: 'Wholesale rates · crates for cafes and hotels',
    callFarm: 'Call the farm',
    salesChannel: 'Sales channel',
  },

  hero: {
    label: 'Vaigai Milk Farm flavours',
    homeDaily: 'Home daily',
    cafeRate: 'Cafe rate',
    madurai: 'Madurai',
    since: 'Milk since 1998',
    autoplay: 'Autoplay',
    nextFlavour: 'Next flavour',
    crateNote: 'bottle crate',
    framesReady: 'frames ready',
    slideOf: (index: string, total: string) => `${index} of ${total}`,
  },

  inside: {
    eyebrow: 'Farm to family',
    steps: 'The four steps',
    step: 'Step',
    marquee: [
      '04:10 AM MORNING HARVEST',
      '4°C COLD CHILL',
      '3× LAB TESTED',
      'RETURNABLE GLASS',
      'MADURAI SINCE 1998',
      'DOORSTEP BY 5:30 AM',
    ],
    step1: {
      title: 'Morning Harvest',
      body: 'Small herds graze green Madurai pastures before first light. Milk is drawn into steel and chilled to 4°C inside the hour.',
      meta: '4:10 AM · single-herd Madurai farms',
    },
    step2: {
      title: '100% Pure A2 & Lab Tested',
      body: 'Tested at the farm, at the chilling centre, and again at our dairy in the shadow of the Meenakshi gopuram before sealing.',
      meta: (fat: string, snf: string) => `Fat ${fat} · SNF ${snf} · zero preservatives`,
    },
    step3: {
      title: 'Glass Bottled Daily',
      body: 'Filled into sanitised returnable glass bottles the same morning and loaded straight onto insulated Madurai routes.',
      meta: 'Sealed 5:00 AM · doorstep by 5:30–7:00 AM',
    },
    labTested: 'Lab tested',
    labNote: 'Single herd · 3× checked',
    per100: 'Per 100 ml',
    fat: 'Fat',
    snf: 'SNF',
    protein: 'Protein',
    coldChain: 'Cold Chain',
    coldNote: 'Sanitised glass · sealed 5:00 AM',
  },

  shop: {
    eyebrowTop: 'The farm shop',
    titleA: 'Grab a',
    titleB: 'Bottle',
    leadD2c:
      'Everything here was milk this morning. Choose any bottle, curd pot, butter block or bilona ghee, or build a three-pack to save ₹30.',
    leadB2c: (size: number) =>
      `Wholesale cafe rates, packed as ${size}-bottle crates. Mix any of the range — the crate price is applied per product in the basket.`,
    add: 'Add',
    inBasket: 'basket',
    inCrate: 'crate',
    removeOne: (name: string, unit: string) => `Remove one ${name}, ${unit}`,
    removeCrate: (name: string) => `Remove one crate of ${name}`,
    addOneMore: (name: string) => `Add one more ${name}`,
    addCrate: (name: string) => `Add one more crate of ${name}`,
    addToBasket: (name: string) => `Add ${name} to the basket`,
    addCrateToBasket: (size: number, name: string) =>
      `Add a ${size}-bottle crate of ${name} to the basket`,
    showInHero: (name: string) => `Show ${name} in the hero showcase`,
    imageAlt: (name: string, unit: string) => `${name}, ${unit}`,
  },

  lineup: {
    eyebrow: 'Range film',
    titleA: 'One morning.',
    titleB: 'The whole range.',
    lead:
      'Milk, badam, rose, pot-set curd and bilona ghee leave the dairy before sunrise — with fresh butter and sealed cartons for the week ahead. Seven products, one cold chain, one Madurai morning.',
    chips: 'The seven products in the film',
    stamp: 'Madurai dairy · 04:10 AM',
    runtime: '5 sec film',
    seal: 'Vaigai Milk',
  },

  ugc: {
    eyebrow: 'Madurai morning proof',
    kicker: '05:30 AM route',
    titleA: 'Chilled in glass,',
    titleB: 'before first coffee.',
    lead:
      'Unscripted from our sunrise run across Madurai: returnable glass bottles chilled at 4°C, sealed by 5:00 AM, and placed quietly at your doorstep.',
    caption: 'Filmed on the 05:30 run · Madurai',
    tag: 'Morning route',
    chips: 'Morning route highlights',
    cta: 'Order for tomorrow morning',
  },

  pack: {
    eyebrowD2c: 'Build your pack',
    eyebrowB2c: 'Cafe & hotel desk',
    titleD2cA: 'Build your',
    titleD2cB: 'pack',
    titleB2cA: 'Build your cafe',
    titleB2cB: 'crate',
    saving: 'save',
    crateNote: (size: number) => `${size} bottles per crate · wholesale rate`,
    leadD2c:
      'Three bottles from any of the five. Pick your three, add the pack once, and the saving comes off the set in the basket.',
    leadB2c: (size: number) =>
      `Three crates from any of the five products. Each crate holds ${size} bottles at the cafe rate; the basket and the order desk do the rest.`,
    slotsD2c: 'Your three bottles',
    slotsB2c: 'Your three crates',
    removeFromPack: (name: string) => `Remove ${name} from the pack`,
    pickThreeD2c: 'Pick three bottles below',
    pickThreeB2c: 'Pick three crates below',
    filledD2c: 'Three picked · saving applied',
    filledB2c: (units: number) => `Three crates · ${units} bottles at the cafe rate`,
    moreToFill: (left: number) => `${left} more to fill the pack`,
    bottles: 'Bottles',
    bottlesPerCrate: (size: number) => `Bottles (${size} per crate)`,
    savingLabel: 'Three-pack saving',
    cafeRate: 'Cafe rate',
    applied: 'Applied',
    packTotal: 'Pack total',
    noteD2c: 'Delivery is added by the kitchen at confirmation. Pay on delivery or by UPI.',
    noteB2c:
      'Cafe and hotel orders are confirmed by the bulk desk. Invoice and GST bill follow the crate.',
    ctaD2c: 'Add Farm Pack',
    ctaB2c: 'Add Cafe Crates',
    thumbs: 'Choose products for the pack',
    thumbAdd: (name: string) => `Add ${name} in the pack`,
    thumbRemove: (name: string) => `Remove ${name} in the pack`,
    footD2c: 'Delivered across Madurai before 5:30 am · order by 9 pm · GST included',
    footB2c: (size: number) =>
      `Cafe & hotel crates · ${size} bottles each · GST invoice · delivered across Madurai`,
    value: 'crate',
  },

  b2b: {
    eyebrow: 'B2B Bulk · Cafes, Hotels & Caterers',
    titleA: 'Wholesale crates,',
    titleB: 'same 5:30 AM herd.',
    lead:
      'Six-bottle insulated crates delivered before kitchen prep starts, backed by GST tax invoices (HSN 0401 / 0403 / 0405 / 2202) and 6:00 AM–9:00 PM route desk support.',
    perCrate: 'crate',
    switch: 'Order a 6-bottle wholesale crate now',
    formTitle: 'Request a recurring B2B crate quote',
    formSub: 'Dispatched instantly to our Madurai route planner via n8n & Zapier.',
    business: 'Cafe / Hotel / Caterer name',
    businessPlaceholder: 'e.g. Meenakshi Filter Coffee',
    contact: 'Contact name',
    mobile: 'Mobile',
    area: 'Madurai area',
    litres: 'Estimated daily litres',
    notes: 'Notes (curd, paneer, ghee or slot timing)',
    sending: 'Dispatching…',
    submit: 'Send B2B Inquiry',
    fail: 'Could not submit inquiry. Please verify your details.',
    queued: (ref: string) => `Bulk inquiry ${ref} queued for n8n & Zapier dispatch.`,
    received: (ref: string) =>
      `Bulk inquiry ${ref} received. Automation dispatch is not configured here, so our bulk desk will follow up directly.`,
    network: 'Network issue reaching the bulk desk. Please call +91 98765 43210.',
    crateAlt: 'Vaigai Milk glass bottles packed in a wooden morning crate',
    comboAlt: 'Vaigai paneer, ghee and curd bulk kitchen combo',
  },

  faq: {
    eyebrow: 'The farm desk',
    titleA: 'Questions,',
    titleB: 'answered.',
    lead: 'What Madurai asks before the first bottle: the route, the hour, the glass and the plan.',
    items: [
      {
        q: 'Which parts of Madurai do you deliver to?',
        a: 'Anna Nagar, KK Nagar, Goripalayam, Teppakulam, Thirunagar, Tallakulam, Villapuram and the streets between them (pincodes 625001–625020). Send your pincode or ask our AI concierge to confirm your route before the next morning crate.',
      },
      {
        q: 'What time does the bottle reach my door?',
        a: 'The morning crate runs 5:00 – 7:00 AM, before the first filter coffee. The evening crate runs 4:00 – 6:00 PM for curd, ghee and reorders. Orders close at 9:00 PM the night before.',
      },
      {
        q: 'Is the milk pasteurised and lab tested?',
        a: 'Every batch is tested at the farm, again at the chilling centre, and once more at the dairy before sealing. Fat 3.5%, SNF 8.5%, single herd, no powder and no reconstitution.',
      },
      {
        q: 'Can I get milk in returnable glass?',
        a: 'Yes — the full-cream A2 milk is bottled in glass the same morning and the empty bottle is collected on the next crate. Rinse it, leave it out, and it goes back into the wash line.',
      },
      {
        q: 'How do I start a daily or weekly plan?',
        a: 'Add a bottle or a 3-pack to the basket and choose a delivery slot at checkout. Daily, alternate-day and weekday plans all run from the same order; pause any week by message and the route skips you.',
      },
      {
        q: 'Do you supply cafes, hotels and caterers?',
        a: 'Yes. Switch the header to B2C for wholesale rates on six-bottle crates of milk, curd, ghee, badam and rose milk — the same single-herd supply with GST tax invoices and 6:00 AM–9:00 PM bulk desk support.',
      },
    ],
    aside: 'Delivery and contact',
    onRoute: 'On the route',
    routeNote: 'Morning crate 5:00 – 7:00 AM · Evening crate 4:00 – 6:00 PM · Order by 9:00 PM.',
    makes: 'What Madurai makes',
    occasions: ['Filter coffee', 'Thayir sadam', 'Ven pongal', 'Smoothies', 'School lunchboxes', 'Payasam & halwa'],
    askPerson: 'Ask a person',
    whatsapp: 'WhatsApp the farm',
  },

  foot: {
    kicker: 'Madurai · since 1998',
    tagline: 'Milked at 4 AM. Chilled to 4°C. Glass-bottled before 7 AM.',
    explore: 'Explore',
    links: ['Home', 'Products', 'Farm Story', 'Combos & 3-Pack', 'B2B Bulk', 'FAQ'],
    delivered: 'Delivered across',
    morning: 'Morning crate',
    evening: 'Evening crate',
    orderBy: 'Order by',
    orderByValue: '9:00 PM, previous night',
    sub: 'Morning subscription: daily or alternate days, pause any week by message.',
    promise: 'The promise',
    badges: [
      { strong: 'FSSAI', span: 'Licensed dairy' },
      { strong: 'Pure A2', span: 'Single-herd milk' },
      { strong: '3x Tested', span: 'Farm · chiller · dairy' },
    ],
    talk: 'Talk to the farm',
    whatsapp: 'WhatsApp an order',
    address: 'Goripalayam, Madurai 625002',
    addressLine2: 'Glass returned, washed, refilled.',
    rights: '© 2026 Vaigai Milk Farm',
    place: 'Madurai, Tamil Nadu · IN',
    gst: 'Prices include GST',
  },

  zones: [
    'Anna Nagar',
    'KK Nagar',
    'Goripalayam',
    'Teppakulam',
    'Thirunagar',
    'Tallakulam',
    'Villapuram',
  ],

  cart: {
    kickerD2c: 'D2C home delivery',
    kickerB2c: 'B2C cafe & hotel',
    titleDone: 'Order placed',
    titleEmpty: 'Nothing picked yet',
    titleBottles: (count: number) => `${count} bottle${count === 1 ? '' : 's'}`,
    titleCrates: (crates: number, bottles: number) =>
      `${crates} crate${crates === 1 ? '' : 's'} · ${bottles} bottles`,
    close: 'Close basket',
    doneLead: (slot: string, window: string) =>
      `The ${slot} crate is booked for ${window}, first stop tomorrow.`,
    orderType: 'Order type',
    orderTypeD2c: 'D2C · home daily',
    orderTypeB2c: 'B2C · cafe / hotel',
    bottlesLabel: 'Bottles',
    cratesLabel: 'Crates',
    cratesValue: (crates: number, bottles: number) => `${crates} · ${bottles} bottles`,
    payable: 'Payable on delivery',
    savedIn: 'Saved in',
    ledger: 'Backup ledger',
    orderBook: 'Order book',
    keepRef: 'Keep the reference. We call before the crate leaves the farm.',
    done: 'Done',
    emptyBody:
      'The basket is empty. Pick a bottle from the farm shop, or build a three-pack from the cafe desk.',
    goShop: 'Go to the shop',
    crateLine: (crates: number, unit: string) =>
      `${crates} crate${crates === 1 ? '' : 's'} · ${unit}`,
    removeOne: (name: string) => `Remove one ${name}`,
    removeCrate: (name: string) => `Remove one crate of ${name}`,
    addOne: (name: string) => `Add one ${name}`,
    addCrate: (name: string) => `Add one crate of ${name}`,
    bottlesTotal: 'Bottles',
    bottlesPerCrate: (size: number) => `Bottles · ${size}/crate`,
    saving: 'Three-pack saving',
    cafeRate: 'Cafe rate',
    cafeApplied: 'Applied · GST included',
    total: 'Total',
    orderTypeLegend: 'Order type',
    slotLegend: 'Delivery slot',
    customerName: 'Customer name',
    contactName: 'Contact name',
    mobile: 'Mobile',
    business: 'Cafe / hotel name',
    line1: 'Door number, street / house',
    area: 'Area in Madurai',
    landmark: 'Landmark',
    city: 'City',
    pincode: 'Pincode',
    notes: 'Notes for the crate',
    sending: 'Sending…',
    placeOrder: 'Place order',
    note: 'No payment now. The invoice travels with the crate; pay on delivery or by UPI.',
    clear: 'Clear basket',
    fail: 'The kitchen did not take that order. Try once more, or call us.',
    network: 'No connection to the kitchen. Check the network and try again.',
  },

  concierge: {
    pill: 'Vaigai AI Concierge',
    pillSub: 'Plans · Specs · Live Orders',
    title: 'Vaigai AI Concierge',
    sub: (mode: string) => `Dairy & Supply Chain · ${mode} mode`,
    tabQuote: 'B2B Quote',
    tabChat: 'Chat',
    close: 'Close concierge',
    welcome:
      'Ask about daily D2C plans, B2C cafe crates, A2 & Bilona lab specs, or paste an Order ID (VM-...) to check live status.',
    starters: [
      'Family of 4 daily plan',
      '20L cafe B2C crate quote',
      'A2 & Bilona lab specs',
      'Track an order',
    ],
    busy: 'Checking farm desk…',
    placeholder: 'Ask about plans, specs, or VM-... order ID',
    ask: 'Ask Vaigai AI Concierge',
    send: 'Send message',
    fallback: 'I could not reach the farm desk just now. Try asking again or call +91 98765 43210.',
    network: 'Network error reaching the concierge. Check your connection and try again.',
    added: (channel: string) =>
      `Added to your ${channel} basket. Open the basket whenever you are ready to confirm delivery.`,
    openBasket: 'Open basket & checkout',
    packAdded: (names: string) => `Added 3-Pack (${names}) to your basket — ₹30 saving applies automatically at checkout.`,
    b2bLead:
      'Request wholesale B2B crate supply. Dispatched directly to our bulk desk via n8n & Zapier.',
    business: 'Cafe / Hotel name',
    contact: 'Contact name',
    phone: 'Phone',
    litres: 'Daily litres',
    area: 'Madurai area',
    sending: 'Dispatching…',
    submit: 'Send B2B Inquiry',
    b2bFail: 'Could not submit inquiry. Check details and try again.',
    b2bQueued: (ref: string) => `Inquiry ${ref} dispatched to our bulk desk & automation queue.`,
    b2bReceived: (ref: string) =>
      `Inquiry ${ref} received. Automation dispatch is not configured here, so our bulk desk will follow up directly.`,
    b2bNetwork: 'Network error dispatching B2B inquiry.',
  },

  intro: {
    skip: 'Skip intro',
    word: 'VAIGAI MILK FARM',
    sub: 'Madurai · since 1998',
  },

  landing: {
    nav: {
      process: 'Process',
      products: 'Products',
      promise: 'Promise',
      contact: 'Contact',
      cta: 'Order Fresh',
      menuOpen: 'Open menu',
      menuClose: 'Close menu',
    },
    hero: {
      eyebrow: 'Madurai · Single-Herd Dairy · Est. 1998',
      titleLine1: 'Pure morning milk,',
      titleLine2: 'from farm to family.',
      subtitle:
        'Single-herd A2 dairy chilled to 4°C before sunrise and delivered in glass bottles by 5:30 AM.',
      primaryCta: 'Explore Products',
      secondaryCta: 'How it reaches you',
      scrollHint: 'Scroll',
    },
    process: {
      eyebrow: 'From Farm to Family',
      title: 'Three quiet steps before first light.',
      lead: 'Every bottle follows one unbroken cold chain from our Madurai pastures to your kitchen step.',
      steps: [
        {
          number: '01',
          time: '04:10 AM',
          title: 'Direct Farm Collection',
          body: 'Drawn hygienically from grazing single-herd pastures around Madurai straight into stainless steel vessels—never pooled from unknown sources.',
        },
        {
          number: '02',
          time: '04:35 AM · 4°C',
          title: 'Pure Chilling & Processing',
          body: 'Rapidly chilled to 4°C within minutes, gently pasteurised, and lab-checked across three stages for fat, SNF, and zero adulteration.',
        },
        {
          number: '03',
          time: '05:30 AM',
          title: 'Morning Doorstep Delivery',
          body: 'Sealed in sanitised glass bottles and insulated crates, arriving quietly across Madurai before your first filter coffee.',
        },
      ],
    },
    products: {
      eyebrow: 'Signature Dairy Lineup',
      title: 'Made fresh every morning.',
      lead: 'Four everyday essentials from the same Madurai herd—transparent pricing, honest packs, zero preservatives.',
      orderCta: 'Order',
      inBasketCta: 'Added',
      viewBasket: 'View basket',
      b2cNote: 'Wholesale 6-unit crate rate',
      d2cNote: 'Home daily · GST included',
    },
    promise: {
      eyebrow: 'Quality Promise',
      title: 'Nothing added. Nothing taken away. Just honest Madurai dairy.',
      body: 'We control the herd, the chilling centre, and the morning route. Every batch is tested for purity before it is sealed, and every glass bottle comes back to be sterilised and reused.',
      metrics: [
        { value: 'Fresh Daily', detail: 'Milked at 4:10 AM, delivered by 5:30 AM' },
        { value: 'Lab Tested', detail: '3-stage fat, SNF & adulteration checks' },
        { value: 'Zero Preservatives', detail: '100% pure milk, never reconstituted' },
      ],
      videoAria: 'Vaigai Milk Farm dairy lineup poured fresh in Madurai',
      ctaBandEyebrow: 'Morning Route · Madurai',
      ctaBandTitle: 'Wake up to pure farm milk tomorrow.',
      ctaBandSub: 'Order before 9:00 PM for 5:30 AM doorstep delivery across Madurai. D2C homes & B2C cafes.',
      ctaPrimary: 'Order Fresh Now',
      ctaSecondary: 'WhatsApp Enquiry',
    },
  },
};

export type Copy = typeof en;

const ta: Copy = {
  meta: {
    language: 'மொழி',
    theme: 'நிறத் தோற்றம்',
    bright: 'ஒளி',
    dark: 'இருள்',
    english: 'English',
    tamil: 'தமிழ்',
  },

  common: {
    bottle: 'பாட்டில்',
    bottles: 'பாட்டில்',
    crate: 'கிரேட்',
    crates: 'கிரேட்',
    basket: 'கூடை',
    add: 'சேர்',
    remove: 'நீக்கு',
    perCrate: 'கிரேட்',
    gst: 'GST உட்பட',
  },

  /** The two sales channels, as the bar, the sheet and the basket name them. */
  channels: {
    d2c: { title: 'வீட்டுக்கு தினமும்', note: 'பாட்டில் & 3-பேக்', cta: 'பாட்டில் சேர்' },
    b2c: { title: 'கஃபே / ஹோட்டல்', note: 'மொத்த கிரேட்', cta: 'கிரேட் சேர்' },
  },

  nav: {
    links: ['முகப்பு', 'பொருட்கள்', 'பண்ணை கதை', 'தொகுப்பு', '3-பேக்', 'B2B', 'கேள்வி'],
    sections: 'பிரிவுகள்',
    menuSections: 'பட்டி பிரிவுகள்',
    brand: 'வைகை பால் பண்ணை',
    brandAria: 'வைகை பால் பண்ணை, மேலே செல்ல',
    morningSlot: 'காலை நேரம்',
    morningCrate: 'காலை கிரேட்',
    basket: 'கூடை',
    basketAria: (count: number) => `கூடை, ${count} பாட்டில்`,
    menuOpen: 'பட்டியை திற',
    menuClose: 'பட்டியை மூடு',
    closeMenu: 'பட்டியை மூடு',
    orderingAs: 'ஆர்டர் முறை',
    retailHint: 'சில்லறை பாட்டில் · மதுரை முழுவதும் வீட்டு டெலிவரி',
    wholesaleHint: 'மொத்த விலை · கஃபே மற்றும் ஹோட்டல்களுக்கு கிரேட்',
    callFarm: 'பண்ணைக்கு அழை',
    salesChannel: 'விற்பனை முறை',
  },

  hero: {
    label: 'வைகை பால் பண்ணை சுவைகள்',
    homeDaily: 'வீட்டுக்கு தினமும்',
    cafeRate: 'கஃபே விலை',
    madurai: 'மதுரை',
    since: '1998 முதல் பால்',
    autoplay: 'தானியங்கி',
    nextFlavour: 'அடுத்த சுவை',
    crateNote: 'பாட்டில் கிரேட்',
    framesReady: 'சட்டகங்கள் தயார்',
    slideOf: (index: string, total: string) => `${index} / ${total}`,
  },

  inside: {
    eyebrow: 'பண்ணையிலிருந்து வீட்டுக்கு',
    steps: 'நான்கு படிகள்',
    step: 'படி',
    marquee: [
      '04:10 காலை அறுவடை',
      '4°C குளிர் சங்கிலி',
      '3× ஆய்வக சோதனை',
      'திரும்பப் பெறும் கண்ணாடி',
      '1998 முதல் மதுரை',
      '5:30-க்கு வாசலில்',
    ],
    step1: {
      title: 'காலை அறுவடை',
      body: 'விடியலுக்கு முன் சிறு மந்தைகள் மதுரையின் பசுமையான மேய்ச்சலில் மேய்கின்றன. பால் எஃகில் கறந்து ஒரு மணி நேரத்தில் 4°C-க்கு குளிர்விக்கப்படுகிறது.',
      meta: '4:10 AM · ஒரே மந்தை மதுரை பண்ணைகள்',
    },
    step2: {
      title: '100% தூய A2 & ஆய்வக சோதனை',
      body: 'பண்ணையில், குளிர்விப்பு மையத்தில், மீனாட்சி கோபுரத்தின் நிழலில் உள்ள எங்கள் பால்பண்ணையில் என மூன்று முறை சோதிக்கப்படுகிறது.',
      meta: (fat: string, snf: string) => `கொழுப்பு ${fat} · SNF ${snf} · பாதுகாப்பானது இல்லை`,
    },
    step3: {
      title: 'தினமும் கண்ணாடியில் பாட்டில்',
      body: 'அதே காலையில் சுத்தப்படுத்தப்பட்ட திரும்பப் பெறும் கண்ணாடி பாட்டில்களில் நிரப்பி, குளிர் வழித்தடங்களில் நேரடியாக ஏற்றப்படுகிறது.',
      meta: '5:00 AM முத்திரை · 5:30–7:00 AM வாசலில்',
    },
    labTested: 'ஆய்வக சோதனை',
    labNote: 'ஒரே மந்தை · 3× சோதனை',
    per100: '100 மி.லி-க்கு',
    fat: 'கொழுப்பு',
    snf: 'SNF',
    protein: 'புரதம்',
    coldChain: 'குளிர் சங்கிலி',
    coldNote: 'சுத்தமான கண்ணாடி · 5:00 AM முத்திரை',
  },

  shop: {
    eyebrowTop: 'பண்ணை கடை',
    titleA: 'ஒரு',
    titleB: 'பாட்டில் எடுங்கள்',
    leadD2c:
      'இங்கே உள்ள அனைத்தும் இன்று காலை பால். எந்த பாட்டிலோ, தயிரோ, வெண்ணெயோ, நெய்யோ தேர்ந்தெடுங்கள் — அல்லது ₹30 சேமிக்க மூன்று பேக் அமையுங்கள்.',
    leadB2c: (size: number) =>
      `மொத்த கஃபே விலை, ${size} பாட்டில் கிரேட்களாக. எந்த பொருளையும் கலக்கலாம் — கூடையில் ஒவ்வொரு பொருளுக்கும் கிரேட் விலை பொருந்தும்.`,
    add: 'சேர்',
    inBasket: 'கூடை',
    inCrate: 'கிரேட்',
    removeOne: (name: string, unit: string) => `${name}, ${unit} ஒன்றை நீக்கு`,
    removeCrate: (name: string) => `${name} ஒரு கிரேட்டை நீக்கு`,
    addOneMore: (name: string) => `மேலும் ஒரு ${name} சேர்`,
    addCrate: (name: string) => `மேலும் ஒரு ${name} கிரேட் சேர்`,
    addToBasket: (name: string) => `${name} கூடையில் சேர்`,
    addCrateToBasket: (size: number, name: string) =>
      `${name} ${size} பாட்டில் கிரேட்டை கூடையில் சேர்`,
    showInHero: (name: string) => `${name} முதன்மை காட்சியில் காட்டு`,
    imageAlt: (name: string, unit: string) => `${name}, ${unit}`,
  },

  lineup: {
    eyebrow: 'தொகுப்பு திரைப்படம்',
    titleA: 'ஒரு காலை.',
    titleB: 'முழு தொகுப்பு.',
    lead:
      'பால், பாதாம், ரோஸ், தயிர், நெய் — சூரிய உதயத்திற்கு முன் பால்பண்ணையை விட்டு வெளியேறுகின்றன. வாரத்திற்கான வெண்ணெயும் முத்திரை கார்ட்டனும் உடன். ஏழு பொருட்கள், ஒரு குளிர் சங்கிலி, ஒரு மதுரை காலை.',
    chips: 'திரைப்படத்தில் உள்ள ஏழு பொருட்கள்',
    stamp: 'மதுரை பால்பண்ணை · 04:10 AM',
    runtime: '5 வினாடி படம்',
    seal: 'வைகை பால்',
  },

  ugc: {
    eyebrow: 'மதுரை காலை சான்று',
    kicker: '05:30 AM வழித்தடம்',
    titleA: 'கண்ணாடியில் குளிர்ந்து,',
    titleB: 'முதல் காபிக்கு முன்.',
    lead:
      'மதுரை சூரிய உதய வழித்தடத்திலிருந்து நேரடி காட்சி: 4°C-ல் குளிர்விக்கப்பட்டு, காலை 5:00-க்கு முத்திரையிடப்பட்டு, உங்கள் வாசலில் அமைதியாக சேர்க்கப்படுகிறது.',
    caption: '05:30 ஓட்டத்தில் படமாக்கப்பட்டது · மதுரை',
    tag: 'காலை வழித்தடம்',
    chips: 'காலை வழித்தட சிறப்புகள்',
    cta: 'நாளை காலைக்கு ஆர்டர் செய்',
  },

  pack: {
    eyebrowD2c: 'உங்கள் பேக் அமையுங்கள்',
    eyebrowB2c: 'கஃபே & ஹோட்டல் மேசை',
    titleD2cA: 'உங்கள்',
    titleD2cB: 'பேக்',
    titleB2cA: 'உங்கள் கஃபே',
    titleB2cB: 'கிரேட்',
    saving: 'சேமியுங்கள்',
    crateNote: (size: number) => `ஒரு கிரேட்டில் ${size} பாட்டில் · மொத்த விலை`,
    leadD2c:
      'ஐந்தில் ஏதேனும் மூன்று பாட்டில். மூன்றை தேர்ந்தெடுத்து ஒருமுறை பேக்கை சேருங்கள் — சேமிப்பு கூடையில் கழிக்கப்படும்.',
    leadB2c: (size: number) =>
      `ஐந்து பொருட்களில் ஏதேனும் மூன்று கிரேட். ஒரு கிரேட்டில் கஃபே விலையில் ${size} பாட்டில்; மீதியை கூடையும் ஆர்டர் மேசையும் பார்த்துக்கொள்ளும்.`,
    slotsD2c: 'உங்கள் மூன்று பாட்டில்',
    slotsB2c: 'உங்கள் மூன்று கிரேட்',
    removeFromPack: (name: string) => `${name}-ஐ பேக்கிலிருந்து நீக்கு`,
    pickThreeD2c: 'கீழே மூன்று பாட்டில் தேர்ந்தெடுங்கள்',
    pickThreeB2c: 'கீழே மூன்று கிரேட் தேர்ந்தெடுங்கள்',
    filledD2c: 'மூன்று தேர்வு · சேமிப்பு பொருந்தியது',
    filledB2c: (units: number) => `மூன்று கிரேட் · கஃபே விலையில் ${units} பாட்டில்`,
    moreToFill: (left: number) => `பேக்கை நிரப்ப மேலும் ${left}`,
    bottles: 'பாட்டில்',
    bottlesPerCrate: (size: number) => `பாட்டில் (கிரேட்டுக்கு ${size})`,
    savingLabel: 'மூன்று பேக் சேமிப்பு',
    cafeRate: 'கஃபே விலை',
    applied: 'பொருந்தியது',
    packTotal: 'பேக் மொத்தம்',
    noteD2c: 'டெலிவரி கட்டணம் உறுதியின் போது சேர்க்கப்படும். டெலிவரியில் அல்லது UPI மூலம் செலுத்துங்கள்.',
    noteB2c:
      'கஃபே மற்றும் ஹோட்டல் ஆர்டர்களை மொத்த மேசை உறுதி செய்யும். இன்வாய்ஸ் மற்றும் GST பில் கிரேட்டுடன் வரும்.',
    ctaD2c: 'பண்ணை பேக் சேர்',
    ctaB2c: 'கஃபே கிரேட் சேர்',
    thumbs: 'பேக்கிற்கு பொருட்களை தேர்ந்தெடுங்கள்',
    thumbAdd: (name: string) => `${name}-ஐ பேக்கில் சேர்`,
    thumbRemove: (name: string) => `${name}-ஐ பேக்கில் இருந்து நீக்கு`,
    footD2c: 'மதுரை முழுவதும் காலை 5:30-க்கு முன் · இரவு 9 மணிக்கு முன் ஆர்டர் · GST உட்பட',
    footB2c: (size: number) =>
      `கஃபே & ஹோட்டல் கிரேட் · ஒவ்வொன்றும் ${size} பாட்டில் · GST இன்வாய்ஸ் · மதுரை முழுவதும்`,
    value: 'கிரேட்',
  },

  b2b: {
    eyebrow: 'B2B மொத்தம் · கஃபே, ஹோட்டல் & கேட்டரிங்',
    titleA: 'மொத்த கிரேட்,',
    titleB: 'அதே 5:30 AM மந்தை.',
    lead:
      'சமையல் தொடங்கும் முன் ஆறு பாட்டில் குளிர் கிரேட்கள், GST வரி இன்வாய்ஸ்களுடன் (HSN 0401 / 0403 / 0405 / 2202) மற்றும் காலை 6:00–இரவு 9:00 வழித்தட ஆதரவுடன்.',
    perCrate: 'கிரேட்',
    switch: 'இப்போது 6 பாட்டில் மொத்த கிரேட் ஆர்டர் செய்',
    formTitle: 'தொடர் B2B கிரேட் விலை கோருங்கள்',
    formSub: 'n8n & Zapier வழியாக எங்கள் மதுரை வழித்தட திட்டமிடலுக்கு உடனே அனுப்பப்படும்.',
    business: 'கஃபே / ஹோட்டல் / கேட்டரர் பெயர்',
    businessPlaceholder: 'எ.கா. மீனாட்சி ஃபில்டர் காபி',
    contact: 'தொடர்பு பெயர்',
    mobile: 'கைபேசி',
    area: 'மதுரை பகுதி',
    litres: 'தினசரி லிட்டர் (மதிப்பீடு)',
    notes: 'குறிப்புகள் (தயிர், பனீர், நெய் அல்லது நேரம்)',
    sending: 'அனுப்புகிறது…',
    submit: 'B2B விசாரணை அனுப்பு',
    fail: 'விசாரணையை அனுப்ப முடியவில்லை. விவரங்களை சரிபார்க்கவும்.',
    queued: (ref: string) => `மொத்த விசாரணை ${ref} n8n & Zapier அனுப்புதலுக்கு வரிசையில் சேர்க்கப்பட்டது.`,
    received: (ref: string) =>
      `மொத்த விசாரணை ${ref} பெறப்பட்டது. தானியங்கி அனுப்புதல் இங்கே அமைக்கப்படவில்லை; எங்கள் மொத்த மேசை நேரடியாக தொடர்பு கொள்ளும்.`,
    network: 'மொத்த மேசையை அணுக முடியவில்லை. +91 98765 43210-க்கு அழையுங்கள்.',
    crateAlt: 'மர காலை கிரேட்டில் வைகை பால் கண்ணாடி பாட்டில்கள்',
    comboAlt: 'வைகை பனீர், நெய் மற்றும் தயிர் மொத்த சமையலறை தொகுப்பு',
  },

  faq: {
    eyebrow: 'பண்ணை மேசை',
    titleA: 'கேள்விகள்,',
    titleB: 'பதில்கள்.',
    lead: 'முதல் பாட்டிலுக்கு முன் மதுரை கேட்பவை: வழி, நேரம், கண்ணாடி, திட்டம்.',
    items: [
      {
        q: 'மதுரையில் எந்த பகுதிகளுக்கு டெலிவரி செய்கிறீர்கள்?',
        a: 'அண்ணா நகர், கே.கே. நகர், கோரிப்பாளையம், தெப்பக்குளம், திருநகர், தல்லாகுளம், வில்லாபுரம் மற்றும் இடைப்பட்ட தெருக்கள் (அஞ்சல் குறியீடு 625001–625020). உங்கள் பின்கோடை அனுப்புங்கள் அல்லது அடுத்த காலை கிரேட்டுக்கு முன் வழியை உறுதி செய்ய எங்கள் AI உதவியாளரிடம் கேளுங்கள்.',
      },
      {
        q: 'பாட்டில் எத்தனை மணிக்கு வாசலில் வரும்?',
        a: 'காலை கிரேட் 5:00 – 7:00 AM, முதல் ஃபில்டர் காபிக்கு முன். மாலை கிரேட் தயிர், நெய் மற்றும் மறு ஆர்டர்களுக்கு 4:00 – 6:00 PM. ஆர்டர்கள் முன்தினம் இரவு 9:00 மணிக்கு மூடப்படும்.',
      },
      {
        q: 'பால் பாஸ்டரைஸ் செய்யப்பட்டு ஆய்வக சோதனை செய்யப்படுகிறதா?',
        a: 'ஒவ்வொரு தொகுதியும் பண்ணையில், மீண்டும் குளிர்விப்பு மையத்தில், முத்திரைக்கு முன் பால்பண்ணையில் சோதிக்கப்படுகிறது. கொழுப்பு 3.5%, SNF 8.5%, ஒரே மந்தை, தூள் இல்லை, மறுசீரமைப்பு இல்லை.',
      },
      {
        q: 'திரும்பப் பெறும் கண்ணாடியில் பால் கிடைக்குமா?',
        a: 'ஆம் — முழு கிரீம் A2 பால் அதே காலையில் கண்ணாடியில் பாட்டில் செய்யப்படுகிறது; காலி பாட்டில் அடுத்த கிரேட்டில் சேகரிக்கப்படும். கழுவி வெளியே வையுங்கள், அது மீண்டும் கழுவும் வரிசைக்கு செல்லும்.',
      },
      {
        q: 'தினசரி அல்லது வாராந்திர திட்டத்தை எப்படி தொடங்குவது?',
        a: 'கூடையில் ஒரு பாட்டிலோ 3-பேக்கோ சேர்த்து, செக் அவுட்டில் டெலிவரி நேரத்தை தேர்ந்தெடுங்கள். தினசரி, ஒரு விட்டு ஒரு நாள், வாரநாள் திட்டங்கள் அதே ஆர்டரில் இயங்கும்; எந்த வாரத்தையும் செய்தி மூலம் நிறுத்தலாம்.',
      },
      {
        q: 'கஃபே, ஹோட்டல், கேட்டரர்களுக்கு வழங்குகிறீர்களா?',
        a: 'ஆம். மொத்த விலைக்கு தலைப்பில் B2C-க்கு மாறுங்கள் — பால், தயிர், நெய், பாதாம், ரோஸ் பால் ஆகியவற்றின் ஆறு பாட்டில் கிரேட்கள், GST வரி இன்வாய்ஸ் மற்றும் காலை 6:00–இரவு 9:00 மொத்த மேசை ஆதரவுடன்.',
      },
    ],
    aside: 'டெலிவரி மற்றும் தொடர்பு',
    onRoute: 'வழித்தடத்தில்',
    routeNote: 'காலை கிரேட் 5:00 – 7:00 AM · மாலை கிரேட் 4:00 – 6:00 PM · 9:00 PM-க்கு முன் ஆர்டர்.',
    makes: 'மதுரை உருவாக்குவது',
    occasions: ['ஃபில்டர் காபி', 'தயிர் சாதம்', 'வெண் பொங்கல்', 'ஸ்மூத்தி', 'பள்ளி டிபன்', 'பாயாசம் & அல்வா'],
    askPerson: 'ஒருவரிடம் கேளுங்கள்',
    whatsapp: 'பண்ணைக்கு WhatsApp',
  },

  foot: {
    kicker: 'மதுரை · 1998 முதல்',
    tagline: 'காலை 4 மணிக்கு கறக்கப்படுகிறது. 4°C-க்கு குளிர்விக்கப்படுகிறது. காலை 7-க்கு முன் கண்ணாடியில் பாட்டில்.',
    explore: 'பார்வையிட',
    links: ['முகப்பு', 'பொருட்கள்', 'பண்ணை கதை', 'கூட்டு & 3-பேக்', 'B2B மொத்தம்', 'கேள்வி'],
    delivered: 'டெலிவரி பகுதிகள்',
    morning: 'காலை கிரேட்',
    evening: 'மாலை கிரேட்',
    orderBy: 'ஆர்டர் முடிவு',
    orderByValue: 'முன்தினம் இரவு 9:00',
    sub: 'காலை சந்தா: தினசரி அல்லது ஒரு விட்டு ஒரு நாள்; எந்த வாரத்தையும் செய்தி மூலம் நிறுத்தலாம்.',
    promise: 'எங்கள் வாக்குறுதி',
    badges: [
      { strong: 'FSSAI', span: 'உரிமம் பெற்ற பால்பண்ணை' },
      { strong: 'தூய A2', span: 'ஒரே மந்தை பால்' },
      { strong: '3x சோதனை', span: 'பண்ணை · சில்லர் · பண்ணை' },
    ],
    talk: 'பண்ணையுடன் பேசுங்கள்',
    whatsapp: 'WhatsApp-ல் ஆர்டர்',
    address: 'கோரிப்பாளையம், மதுரை 625002',
    addressLine2: 'கண்ணாடி திரும்பப் பெறப்பட்டு, கழுவப்பட்டு, மீண்டும் நிரப்பப்படுகிறது.',
    rights: '© 2026 வைகை பால் பண்ணை',
    place: 'மதுரை, தமிழ்நாடு · IN',
    gst: 'விலைகளில் GST உட்பட',
  },

  zones: [
    'அண்ணா நகர்',
    'கே.கே. நகர்',
    'கோரிப்பாளையம்',
    'தெப்பக்குளம்',
    'திருநகர்',
    'தல்லாகுளம்',
    'வில்லாபுரம்',
  ],

  cart: {
    kickerD2c: 'D2C வீட்டு டெலிவரி',
    kickerB2c: 'B2C கஃபே & ஹோட்டல்',
    titleDone: 'ஆர்டர் பதிவானது',
    titleEmpty: 'இன்னும் எதுவும் தேர்வு இல்லை',
    titleBottles: (count: number) => `${count} பாட்டில்`,
    titleCrates: (crates: number, bottles: number) => `${crates} கிரேட் · ${bottles} பாட்டில்`,
    close: 'கூடையை மூடு',
    doneLead: (slot: string, window: string) =>
      `${slot} கிரேட் ${window}-க்கு பதிவு செய்யப்பட்டது, நாளை முதல் நிறுத்தம்.`,
    orderType: 'ஆர்டர் வகை',
    orderTypeD2c: 'D2C · வீட்டு தினசரி',
    orderTypeB2c: 'B2C · கஃபே / ஹோட்டல்',
    bottlesLabel: 'பாட்டில்',
    cratesLabel: 'கிரேட்',
    cratesValue: (crates: number, bottles: number) => `${crates} · ${bottles} பாட்டில்`,
    payable: 'டெலிவரியில் செலுத்த வேண்டியது',
    savedIn: 'சேமிப்பு',
    ledger: 'காப்பு பேரேடு',
    orderBook: 'ஆர்டர் புத்தகம்',
    keepRef: 'குறிப்பு எண்ணை வைத்திருங்கள். கிரேட் பண்ணையை விட்டு புறப்படும் முன் அழைப்போம்.',
    done: 'முடிந்தது',
    emptyBody:
      'கூடை காலியாக உள்ளது. பண்ணை கடையிலிருந்து ஒரு பாட்டில் எடுங்கள், அல்லது மூன்று பேக் அமையுங்கள்.',
    goShop: 'கடைக்கு செல்',
    crateLine: (crates: number, unit: string) => `${crates} கிரேட் · ${unit}`,
    removeOne: (name: string) => `ஒரு ${name} நீக்கு`,
    removeCrate: (name: string) => `${name} ஒரு கிரேட் நீக்கு`,
    addOne: (name: string) => `ஒரு ${name} சேர்`,
    addCrate: (name: string) => `${name} ஒரு கிரேட் சேர்`,
    bottlesTotal: 'பாட்டில்',
    bottlesPerCrate: (size: number) => `பாட்டில் · கிரேட்டுக்கு ${size}`,
    saving: 'மூன்று பேக் சேமிப்பு',
    cafeRate: 'கஃபே விலை',
    cafeApplied: 'பொருந்தியது · GST உட்பட',
    total: 'மொத்தம்',
    orderTypeLegend: 'ஆர்டர் வகை',
    slotLegend: 'டெலிவரி நேரம்',
    customerName: 'வாடிக்கையாளர் பெயர்',
    contactName: 'தொடர்பு பெயர்',
    mobile: 'கைபேசி',
    business: 'கஃபே / ஹோட்டல் பெயர்',
    line1: 'கதவு எண், தெரு / வீடு',
    area: 'மதுரை பகுதி',
    landmark: 'அடையாளம்',
    city: 'நகரம்',
    pincode: 'பின்கோட்',
    notes: 'கிரேட்டுக்கான குறிப்புகள்',
    sending: 'அனுப்புகிறது…',
    placeOrder: 'ஆர்டர் செய்',
    note: 'இப்போது பணம் இல்லை. இன்வாய்ஸ் கிரேட்டுடன் வரும்; டெலிவரியில் அல்லது UPI மூலம் செலுத்துங்கள்.',
    clear: 'கூடையை காலி செய்',
    fail: 'சமையலறை அந்த ஆர்டரை ஏற்கவில்லை. மீண்டும் முயலுங்கள் அல்லது அழையுங்கள்.',
    network: 'சமையலறையுடன் இணைப்பு இல்லை. நெட்வொர்க்கை சரிபார்த்து மீண்டும் முயலுங்கள்.',
  },

  concierge: {
    pill: 'வைகை AI உதவியாளர்',
    pillSub: 'திட்டம் · விவரம் · நேரடி ஆர்டர்',
    title: 'வைகை AI உதவியாளர்',
    sub: (mode: string) => `பால் & விநியோகம் · ${mode} முறை`,
    tabQuote: 'B2B விலை',
    tabChat: 'அரட்டை',
    close: 'உதவியாளரை மூடு',
    welcome:
      'தினசரி D2C திட்டங்கள், B2C கஃபே கிரேட், A2 & பிலோனா ஆய்வக விவரங்கள் பற்றி கேளுங்கள், அல்லது நேரடி நிலையை அறிய ஆர்டர் ID (VM-...) ஒட்டுங்கள்.',
    starters: [
      '4 பேர் குடும்ப தினசரி திட்டம்',
      '20L கஃபே B2C கிரேட் விலை',
      'A2 & பிலோனா ஆய்வக விவரம்',
      'ஆர்டரை கண்காணி',
    ],
    busy: 'பண்ணை மேசையை பார்க்கிறது…',
    placeholder: 'திட்டம், விவரம் அல்லது VM-... ஆர்டர் ID கேளுங்கள்',
    ask: 'வைகை AI உதவியாளரிடம் கேள்',
    send: 'செய்தி அனுப்பு',
    fallback: 'பண்ணை மேசையை அணுக முடியவில்லை. மீண்டும் கேளுங்கள் அல்லது +91 98765 43210-க்கு அழையுங்கள்.',
    network: 'உதவியாளரை அணுக நெட்வொர்க் பிழை. இணைப்பை சரிபார்த்து மீண்டும் முயலுங்கள்.',
    added: (channel: string) =>
      `உங்கள் ${channel} கூடையில் சேர்க்கப்பட்டது. டெலிவரியை உறுதி செய்ய தயாராகும்போது கூடையை திறங்கள்.`,
    openBasket: 'கூடை & செக் அவுட் திற',
    packAdded: (names: string) =>
      `3-பேக் (${names}) கூடையில் சேர்க்கப்பட்டது — செக் அவுட்டில் ₹30 சேமிப்பு தானாக பொருந்தும்.`,
    b2bLead:
      'மொத்த B2B கிரேட் விநியோகம் கோருங்கள். n8n & Zapier வழியாக எங்கள் மொத்த மேசைக்கு நேரடியாக அனுப்பப்படும்.',
    business: 'கஃபே / ஹோட்டல் பெயர்',
    contact: 'தொடர்பு பெயர்',
    phone: 'தொலைபேசி',
    litres: 'தினசரி லிட்டர்',
    area: 'மதுரை பகுதி',
    sending: 'அனுப்புகிறது…',
    submit: 'B2B விசாரணை அனுப்பு',
    b2bFail: 'விசாரணையை அனுப்ப முடியவில்லை. விவரங்களை சரிபாருங்கள்.',
    b2bQueued: (ref: string) => `விசாரணை ${ref} எங்கள் மொத்த மேசை & தானியங்கி வரிசைக்கு அனுப்பப்பட்டது.`,
    b2bReceived: (ref: string) =>
      `விசாரணை ${ref} பெறப்பட்டது. தானியங்கி அனுப்புதல் இங்கே அமைக்கப்படவில்லை; எங்கள் மொத்த மேசை நேரடியாக தொடர்பு கொள்ளும்.`,
    b2bNetwork: 'B2B விசாரணையை அனுப்புவதில் நெட்வொர்க் பிழை.',
  },

  intro: {
    skip: 'அறிமுகத்தை தவிர்',
    word: 'VAIGAI MILK FARM',
    sub: 'மதுரை · 1998 முதல்',
  },

  landing: {
    nav: {
      process: 'செயல்முறை',
      products: 'பொருட்கள்',
      promise: 'தர உறுதி',
      contact: 'தொடர்பு',
      cta: 'ஆர்டர் செய்க',
      menuOpen: 'பட்டியை திற',
      menuClose: 'பட்டியை மூடு',
    },
    hero: {
      eyebrow: 'மதுரை · ஒரே மந்தை பண்ணை · 1998 முதல்',
      titleLine1: 'தூய காலை பால்,',
      titleLine2: 'பண்ணையிலிருந்து வீட்டிற்கு.',
      subtitle:
        'சூரிய உதயத்திற்கு முன் 4°C-ல் குளிர்வித்து, காலை 5:30-க்குள் கண்ணாடி பாட்டிலில் உங்கள் வாசலில்.',
      primaryCta: 'பொருட்களைப் பார்க்க',
      secondaryCta: 'எங்கள் 3-படி செயல்முறை',
      scrollHint: 'கீழே நகர்த்தவும்',
    },
    process: {
      eyebrow: 'பண்ணையிலிருந்து குடும்பத்திற்கு',
      title: 'விடியற்காலைக்கு முன் மூன்று தூய படிகள்.',
      lead: 'மதுரை மேய்ச்சல் பண்ணையிலிருந்து உங்கள் சமையலறை வரை ஒரே குளிர் சங்கிலி.',
      steps: [
        {
          number: '01',
          time: 'காலை 04:10',
          title: 'நேரடி பண்ணை சேகரிப்பு',
          body: 'மதுரை சுற்றியுள்ள எங்கள் ஒரே மந்தை பண்ணைகளில் சுத்தமாக கறந்து நேரடியாக ஸ்டீல் கலன்களில் சேகரிக்கப்படுகிறது.',
        },
        {
          number: '02',
          time: 'காலை 04:35 · 4°C',
          title: 'தூய குளிர்விப்பு & பரிசோதனை',
          body: 'சில நிமிடங்களில் 4°C-க்கு குளிர்வித்து, கொழுப்பு, SNF மற்றும் கலப்படமின்மைக்காக மூன்று நிலை ஆய்வகப் பரிசோதனை செய்யப்படுகிறது.',
        },
        {
          number: '03',
          time: 'காலை 05:30',
          title: 'காலை வீட்டு வாசல் டெலிவரி',
          body: 'சுத்திகரிக்கப்பட்ட கண்ணாடி பாட்டில்களில் முத்திரையிட்டு, உங்கள் முதல் காபிக்கு முன்பே மதுரை முழுவதும் வழங்கப்படுகிறது.',
        },
      ],
    },
    products: {
      eyebrow: 'சிறப்பு பண்ணை தயாரிப்புகள்',
      title: 'ஒவ்வொரு காலையும் புதிதாக.',
      lead: 'ஒரே மதுரை பண்ணையிலிருந்து நான்கு அன்றாட அவசியங்கள் — நேர்மையான விலை, பதப்படுத்திகள் இல்லை.',
      orderCta: 'ஆர்டர்',
      inBasketCta: 'சேர்ந்தது',
      viewBasket: 'கூடையை பார்',
      b2cNote: 'கஃபே மொத்த 6-அலகு கிரேட் விலை',
      d2cNote: 'வீட்டு டெலிவரி · GST உட்பட',
    },
    promise: {
      eyebrow: 'எங்கள் தர உறுதி',
      title: 'எதுவும் சேர்க்கப்படவில்லை. எதுவும் எடுக்கப்படவில்லை. நேர்மையான மதுரை பால்.',
      body: 'பண்ணை, குளிர்விப்பு மையம், காலை வழித்தடம் அனைத்தும் எங்கள் நேரடி கட்டுப்பாட்டில். ஒவ்வொரு தொகுதியும் முத்திரையிடும் முன் ஆய்வகத்தில் பரிசோதிக்கப்படுகிறது.',
      metrics: [
        { value: 'தினமும் புதியது', detail: 'காலை 4:10-க்கு கறந்து, 5:30-க்குள் வாசலில்' },
        { value: 'ஆய்வகப் பரிசோதனை', detail: '3-நிலை கொழுப்பு & தூய்மை சோதனை' },
        { value: 'பதப்படுத்திகள் இல்லை', detail: '100% தூய பால், பால்பவுடர் கலப்பில்லை' },
      ],
      videoAria: 'வைகை பால் பண்ணை தயாரிப்புகள் தொகுப்பு வீடியோ',
      ctaBandEyebrow: 'காலை வழித்தடம் · மதுரை',
      ctaBandTitle: 'நாளை காலை தூய பண்ணை பாலுடன் தொடங்குங்கள்.',
      ctaBandSub: 'காலை 5:30 வாசல் டெலிவரிக்கு இரவு 9:00-க்குள் ஆர்டர் செய்யுங்கள். வீடுகள் & கஃபேக்கள்.',
      ctaPrimary: 'இப்போதே ஆர்டர் செய்க',
      ctaSecondary: 'WhatsApp விசாரணை',
    },
  },
};

export const DICTIONARIES: Record<Lang, Copy> = { en, ta };

/** Product copy that lives beside the product, not in the UI dictionary. */
export type VariantCopy = {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  notes: readonly string[];
};

export function variantCopy(
  variant: {
    name: string;
    nameTa: string;
    shortName: string;
    shortNameTa: string;
    tagline: string;
    taglineTa: string;
    description: string;
    descriptionTa: string;
    notes: readonly string[];
    notesTa: readonly string[];
  },
  lang: Lang,
): VariantCopy {
  if (lang === 'ta') {
    return {
      name: variant.nameTa,
      shortName: variant.shortNameTa,
      tagline: variant.taglineTa,
      description: variant.descriptionTa,
      notes: variant.notesTa,
    };
  }
  return {
    name: variant.name,
    shortName: variant.shortName,
    tagline: variant.tagline,
    description: variant.description,
    notes: variant.notes,
  };
}
