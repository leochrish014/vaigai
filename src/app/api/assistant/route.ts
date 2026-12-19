/**
 * POST /api/assistant — AI Dairy & Supply-Chain Concierge.
 *
 * Uses `GEMINI_API_KEY` or `OPENAI_API_KEY` when configured, grounded on
 * `VAIGAI_VARIANTS` and live MongoDB/Supabase order lookups, with a smart
 * deterministic farm-catalog fallback when no LLM key is set.
 */

import { NextResponse } from 'next/server';
import {
  ALL_VARIANTS,
  B2C_CASE_SIZE,
  PACK_SAVING,
  VAIGAI_VARIANTS,
  casePrice,
  formatINR,
  priceFor,
  type SalesChannel,
  type VaigaiVariantId,
} from '@/data/vaigaiVariants';
import { getOrderByRef } from '@/lib/ordersStore';
import {
  NO_STORE as noStore,
  cleanText,
  errorSummary,
  readJsonObject,
} from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export type AssistantAction =
  | {
      type: 'add_items';
      label: string;
      channel: SalesChannel;
      items: Array<{ variantId: VaigaiVariantId; quantity: number }>;
    }
  | {
      type: 'add_pack';
      label: string;
      variantIds: [VaigaiVariantId, VaigaiVariantId, VaigaiVariantId];
    }
  | {
      type: 'switch_channel';
      label: string;
      channel: SalesChannel;
    }
  | {
      type: 'open_cart';
      label: string;
    };

type HistoryTurn = { role: 'user' | 'assistant'; text: string };

type AssistantResult = {
  reply: string;
  actions: AssistantAction[];
  orderStatus?: {
    orderRef: string;
    status: string;
    channel: SalesChannel;
    slot: string;
    startDate: string;
    total: number;
    area: string;
    itemsSummary: string;
  } | null;
};

const ZONES = 'Anna Nagar, KK Nagar, Goripalayam, Teppakulam, Thirunagar, Tallakulam, and Villapuram';

/**
 * The concierge answers in the language the visitor chose, not the language the
 * catalog is written in. Every deterministic branch below is written twice —
 * same numbers, same actions, one sentence each — so a Tamil question never
 * comes back in English. The model, when one is configured, is told the same.
 */
type AssistantLang = 'en' | 'ta';

function langOf(value: unknown): AssistantLang {
  return value === 'ta' ? 'ta' : 'en';
}

const SLOT_TA: Record<string, string> = { morning: 'காலை', evening: 'மாலை' };

const STATUS_TA: Record<string, string> = {
  new: 'புதியது',
  confirmed: 'உறுதி செய்யப்பட்டது',
  packed: 'பேக் ஆனது',
  dispatched: 'அனுப்பப்பட்டது',
  out_for_delivery: 'டெலிவரிக்கு புறப்பட்டது',
  delivered: 'டெலிவரி ஆனது',
  cancelled: 'ரத்து செய்யப்பட்டது',
  failed: 'தோல்வி',
};

function extractOrderRef(message: string): string | null {
  const match = message.match(/\b(VM-\d{6}-[A-Z0-9]{4,8}|VGM-\d{6}-[A-Z0-9]{2,8})\b/i);
  return match ? match[1]!.toUpperCase() : null;
}

function extractNumber(message: string, fallback: number, min: number, max: number): number {
  const match = message.match(/\b(\d{1,4})\b/);
  if (!match) return fallback;
  const parsed = Number.parseInt(match[1]!, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function buildCatalogContext(): string {
  const lines = ALL_VARIANTS.map(
    (v) =>
      `- ${v.name} (${v.id}, ${v.unit}): D2C ${formatINR(v.price)}, B2C crate (${B2C_CASE_SIZE} units) ${formatINR(
        casePrice(v),
      )} (${formatINR(v.b2cPrice)}/unit), HSN ${v.hsn}, GST ${v.gstRate}%, Specs: Fat ${
        v.specs.fat
      }, SNF ${v.specs.snf}, Protein ${v.specs.protein}, ${v.specs.shelfLife}.`,
  );
  return [
    'Vaigai Milk Farm (Madurai, since 1998):',
    `Zones: ${ZONES} (pincodes 625001–625020).`,
    'Slots: Morning crate 5:00–7:00 AM, Evening crate 4:00–6:00 PM. Order cut-off 9:00 PM previous night.',
    'Cold chain: 4:10 AM harvest, cooled to 4°C within 1 hour, tested 3x (farm, chilling centre, dairy), returnable glass bottles.',
    `D2C 3-Pack rule: Any 3 bottles save ${formatINR(PACK_SAVING)} at checkout.`,
    'Products:',
    ...lines,
  ].join('\n');
}

async function deterministicConcierge(
  message: string,
  channel: SalesChannel,
  lang: AssistantLang,
): Promise<AssistantResult> {
  const lower = message.toLowerCase();
  const isTa = lang === 'ta';
  const t = (en: string, ta: string) => (isTa ? ta : en);

  // 1. Live Order Status lookup by Order ID
  const ref = extractOrderRef(message);
  if (ref) {
    const found = await getOrderByRef(ref);
    if (found) {
      const o = found.order;
      const itemsSummary = o.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
      const lastEvent = o.statusHistory[o.statusHistory.length - 1];
      const statusLabel = isTa
        ? (STATUS_TA[o.status] ?? o.status.replaceAll('_', ' '))
        : o.status.replaceAll('_', ' ');
      const slotLabel = isTa ? (SLOT_TA[o.slot] ?? o.slot) : o.slot;
      return {
        reply: (isTa
          ? [
              `ஆர்டர் ${o.orderRef} தற்போது "${statusLabel}" நிலையில் உள்ளது (${o.channel.toUpperCase()}, ${slotLabel} கிரேட் · ${o.startDate} · ${o.address.area}).`,
              `பொருட்கள்: ${itemsSummary} · மொத்தம் ${formatINR(o.amounts.total)}.`,
              lastEvent?.note ? `சமீபத்திய புதுப்பிப்பு: ${lastEvent.note}.` : '',
            ]
          : [
              `Order ${o.orderRef} is currently "${statusLabel}" (${o.channel.toUpperCase()}, ${slotLabel} crate for ${o.startDate} in ${o.address.area}).`,
              `Items: ${itemsSummary} · Total ${formatINR(o.amounts.total)}.`,
              lastEvent?.note ? `Latest update: ${lastEvent.note}.` : '',
            ]
        )
          .filter(Boolean)
          .join('\n'),
        actions: [{ type: 'open_cart', label: t('View basket', 'கூடையைப் பார்') }],
        orderStatus: {
          orderRef: o.orderRef,
          status: o.status,
          channel: o.channel,
          slot: o.slot,
          startDate: o.startDate,
          total: o.amounts.total,
          area: o.address.area,
          itemsSummary,
        },
      };
    }

    return {
      reply: t(
        `I checked our order ledger for ${ref} and couldn't find an active record. Double-check the reference (format VM-YYMMDD-XXXXX) or place a new order below.`,
        `எங்கள் ஆர்டர் பட்டியலில் ${ref} என்ற செயலில் உள்ள பதிவு கிடைக்கவில்லை. குறிப்பு எண்ணைச் சரிபார்க்கவும் (வடிவம் VM-YYMMDD-XXXXX) அல்லது கீழே புதிய ஆர்டர் செய்யுங்கள்.`,
      ),
      actions: [],
      orderStatus: null,
    };
  }

  if (
    /\b(track|status|where is my order|order id|my order)\b/.test(lower) ||
    /ஆர்டர்|நிலை|எங்கே|கண்காணி/.test(lower)
  ) {
    return {
      reply: t(
        'Share your Order ID (for example, VM-261211-A1B2C) and I will check the live status, crate slot, and dispatch updates right away.',
        'உங்கள் ஆர்டர் ID (எ.கா. VM-261211-A1B2C) கொடுங்கள் — நேரடி நிலை, கிரேட் நேரம், அனுப்பும் புதுப்பிப்புகளை உடனே பார்க்கிறேன்.',
      ),
      actions: [],
    };
  }

  // 2. B2C Cafe / Hotel / Catering crate quote
  if (
    /\b(cafe|hotel|restaurant|cater|bulk|crate|crates|b2c|b2b|coffee shop|bakery|litres|liters|litre|liter)\b/.test(
      lower,
    ) ||
    /கஃபே|ஹோட்டல்|உணவகம்|மொத்த|கிரேட்|வணிக|லிட்டர்/.test(lower) ||
    (channel === 'b2c' && /\b(quote|plan|milk|order|recommend)\b/.test(lower)) ||
    (channel === 'b2c' && /விலை|திட்டம்|பால்|பரிந்துரை/.test(lower))
  ) {
    const litres =
      /\b(litre|liter|l\b)/.test(lower) || /லிட்டர்|லிடர்/.test(lower)
        ? extractNumber(message, 15, 3, 500)
        : 15;
    const milkBottlesNeeded = Math.max(B2C_CASE_SIZE, Math.ceil((litres * 2) / B2C_CASE_SIZE) * B2C_CASE_SIZE);
    const milkCrates = milkBottlesNeeded / B2C_CASE_SIZE;
    const milk = VAIGAI_VARIANTS[0]!;
    const curd = VAIGAI_VARIANTS[3]!;
    const dailyMilkTotal = milkBottlesNeeded * priceFor(milk, 'b2c');
    const curdCrateTotal = casePrice(curd);

    return {
      reply: (isTa
        ? [
            `~${litres}L தினசரி கஃபே விநியோகத்திற்கு ${milkCrates} கிரேட் (${milkBottlesNeeded} × 500 ml கண்ணாடி பாட்டில்) பண்ணை A2 பால் பரிந்துரைக்கிறோம் — பாட்டில் ஒன்று ${formatINR(
              priceFor(milk, 'b2c'),
            )}, நாளொன்றுக்கு ${formatINR(dailyMilkTotal)} (GST இன்வாய்ஸ் உட்பட).`,
            `தயிரும் வேண்டுமா? 1 மொத்த கிரேட் (${B2C_CASE_SIZE} × 400 g) ${formatINR(curdCrateTotal)}. காலை கிரேட் 5:00–7:00 AM-க்கு வரும்.`,
          ]
        : [
            `For ~${litres}L daily cafe supply, we recommend ${milkCrates} crate${milkCrates === 1 ? '' : 's'} (${milkBottlesNeeded} × 500 ml glass bottles) of Farm Fresh A2 Milk at ${formatINR(
              priceFor(milk, 'b2c'),
            )}/bottle (${formatINR(dailyMilkTotal)}/day, GST invoice included).`,
            `Need Pot-Set Curd too? 1 wholesale crate (${B2C_CASE_SIZE} × 400 g) is ${formatINR(curdCrateTotal)}. Morning crates arrive 5:00–7:00 AM.`,
          ]
      ).join('\n'),
      actions: [
        {
          type: 'add_items',
          label: isTa
            ? `${milkCrates} A2 கிரேட் சேர் (${formatINR(dailyMilkTotal)})`
            : `Add ${milkCrates} A2 crate${milkCrates === 1 ? '' : 's'} (${formatINR(dailyMilkTotal)})`,
          channel: 'b2c',
          items: [{ variantId: 'a2-milk', quantity: milkBottlesNeeded }],
        },
        {
          type: 'add_items',
          label: isTa
            ? `1 தயிர் கிரேட் சேர் (${formatINR(curdCrateTotal)})`
            : `Add 1 Curd crate (${formatINR(curdCrateTotal)})`,
          channel: 'b2c',
          items: [{ variantId: 'farm-curd', quantity: B2C_CASE_SIZE }],
        },
      ],
    };
  }

  // 3. A2 & Bilona Lab Specs / Quality
  if (
    /\b(lab|spec|specs|a2|bilona|fat|snf|protein|test|tested|pure|ghee|glass|cold|hsn|gst)\b/.test(lower) ||
    /ஆய்வக|விவரம்|கொழுப்பு|புரதம்|சோதனை|சுத்தம்|நெய்|பிலோனா|கண்ணாடி/.test(lower)
  ) {
    const a2 = VAIGAI_VARIANTS[0]!;
    const ghee = VAIGAI_VARIANTS[4]!;
    const milkLine = isTa
      ? `A2 பால் ஆய்வக விவரம்: கொழுப்பு ${a2.specs.fat}, SNF ${a2.specs.snf}, புரதம் ${a2.specs.protein}. அதிகாலை 4:10-க்கு அறுவடை, ஒரு மணி நேரத்தில் 4°C-க்கு குளிர்விப்பு, மூன்று முறை சோதனை (பண்ணை, சிலிங் மையம், பால்பண்ணை), திரும்பப் பெறும் கண்ணாடியில் முத்திரை (HSN ${a2.hsn}, 0% GST).`
      : `A2 Milk Lab Specs: Fat ${a2.specs.fat}, SNF ${a2.specs.snf}, Protein ${a2.specs.protein}. Harvested at 4:10 AM, chilled to 4°C inside 1 hour, tested 3x (farm, chiller, dairy), and sealed in returnable glass (HSN ${a2.hsn}, 0% GST).`;
    const gheeLine = isTa
      ? `பிலோனா நெய்: தயிரில் இருந்து கைச் சுருக்கு, மெதுவாகக் காய்ச்சியது — கொழுப்பு ${ghee.specs.fat.split(' ')[0]}, ஈரப்பதம் ${ghee.specs.snf.split(' ')[0]}-க்குக் கீழ் (HSN ${ghee.hsn}, 5% GST உட்பட ₹${ghee.price}).`
      : `Bilona Cow Ghee: Hand-churned from cultured curd, slow-simmered to ${ghee.specs.fat} with ${ghee.specs.snf} (HSN ${ghee.hsn}, 5% GST-inclusive MRP ${formatINR(ghee.price)}).`;
    // Answer about the product the person actually named first.
    const gheeFirst =
      (/\bghee\b/.test(lower) || /நெய்|பிலோனா/.test(lower)) &&
      !/\b(a2|milk|dairy)\b/.test(lower) &&
      !/பால்/.test(lower);
    const milkAction: AssistantAction = {
      type: 'add_items',
      label: t(`Add A2 Milk (${formatINR(a2.price)})`, `A2 பால் சேர் (${formatINR(a2.price)})`),
      channel: 'd2c',
      items: [{ variantId: 'a2-milk', quantity: 1 }],
    };
    const gheeAction: AssistantAction = {
      type: 'add_items',
      label: t(
        `Add Bilona Ghee (${formatINR(ghee.price)})`,
        `பிலோனா நெய் சேர் (${formatINR(ghee.price)})`,
      ),
      channel: 'd2c',
      items: [{ variantId: 'cow-ghee', quantity: 1 }],
    };
    return {
      reply: (gheeFirst ? [gheeLine, milkLine] : [milkLine, gheeLine]).join('\n'),
      actions: gheeFirst ? [gheeAction, milkAction] : [milkAction, gheeAction],
    };
  }

  // 4. D2C Family / 3-Pack recommendation
  if (
    /\b(family|home|member|people|kids|pack|3-pack|three|plan|daily|morning|subscription|recommend|badam|rose|curd)\b/.test(
      lower,
    ) ||
    /குடும்ப|திட்டம்|பேக்|தினசரி|பால்|தயிர்|பாதாம்|ரோஸ்|பரிந்துரை/.test(lower)
  ) {
    const people = extractNumber(message, 4, 1, 16);
    const milkQty = Math.max(1, Math.min(6, Math.ceil(people / 2)));
    const a2 = VAIGAI_VARIANTS[0]!;
    const curd = VAIGAI_VARIANTS[3]!;
    const badam = VAIGAI_VARIANTS[1]!;
    const setPrice = a2.price * milkQty + curd.price;

    return {
      reply: (isTa
        ? [
            `${people} பேர் குடும்பத்திற்கு தினசரி அடிப்படை: ${milkQty} × பண்ணை A2 பால் (${milkQty * 500} ml) + 1 × தயிர் — நாளொன்றுக்கு ${formatINR(
              setPrice,
            )}, காலை 7:00-க்கு முன் டெலிவரி.`,
            `${formatINR(PACK_SAVING)} சேமிக்க வேண்டுமா? எந்த 3 பாட்டிலையும் 3-பேக்காக இணையுங்கள் (எ.கா. A2 + பாதாம் + தயிர் ${formatINR(
              a2.price + badam.price + curd.price - PACK_SAVING,
            )}).`,
          ]
        : [
            `For a household of ${people}, a clean daily base is ${milkQty} × Farm Fresh A2 Milk (${milkQty * 500} ml) + 1 × Pot-Set Farm Curd (${formatINR(
              setPrice,
            )}/day) delivered before 7:00 AM.`,
            `Want to save ${formatINR(PACK_SAVING)}? Bundle any 3 bottles into a custom 3-Pack (e.g. A2 Milk + Badam Milk + Set Curd for ${formatINR(
              a2.price + badam.price + curd.price - PACK_SAVING,
            )}).`,
          ]
      ).join('\n'),
      actions: [
        {
          type: 'add_items',
          label: isTa
            ? `சேர்: ${milkQty}× A2 பால் + 1× தயிர்`
            : `Add ${milkQty}× A2 Milk + 1× Curd`,
          channel: 'd2c',
          items: [
            { variantId: 'a2-milk', quantity: milkQty },
            { variantId: 'farm-curd', quantity: 1 },
          ],
        },
        {
          type: 'add_pack',
          label: isTa
            ? `3-பேக் சேர் · ${formatINR(PACK_SAVING)} சேமிப்பு`
            : `Add 3-Pack & save ${formatINR(PACK_SAVING)}`,
          variantIds: ['a2-milk', 'badam-milk', 'farm-curd'],
        },
      ],
    };
  }

  // 5. Zones / Delivery timings / Default overview
  return {
    reply: (isTa
      ? [
          `வைகை மில்க் ஃபார்ம் ${ZONES} பகுதிகளில் டெலிவரி செய்கிறது. காலை கிரேட் 5:00–7:00 AM · மாலை கிரேட் 4:00–6:00 PM (ஆர்டர் கடைசி நேரம் இரவு 9:00).`,
          `D2C குடும்ப திட்டம், B2C கஃபே கிரேட் விலை, A2 & பிலோனா ஆய்வக விவரம் கேளுங்கள் — அல்லது ஆர்டர் ID (VM-...) ஒட்டி நேரடி நிலையைப் பாருங்கள்.`,
        ]
      : [
          `Vaigai Milk Farm delivers across ${ZONES}. Morning crate: 5:00–7:00 AM · Evening crate: 4:00–6:00 PM (cut-off 9:00 PM).`,
          `Ask me for a D2C family plan, a B2C cafe crate quote, A2 & Bilona lab specs, or paste an Order ID (VM-...) to check live status.`,
        ]
    ).join('\n'),
    actions: [
      {
        type: 'add_pack',
        label: t(
          `Add Starter 3-Pack (Save ${formatINR(PACK_SAVING)})`,
          `தொடக்க 3-பேக் சேர் (${formatINR(PACK_SAVING)} சேமிப்பு)`,
        ),
        variantIds: ['a2-milk', 'badam-milk', 'farm-curd'],
      },
      {
        type: 'switch_channel',
        label: isTa
          ? channel === 'd2c'
            ? 'B2C கிரேட்டுக்கு மாறு'
            : 'D2C வீட்டு டெலிவரிக்கு மாறு'
          : channel === 'd2c'
            ? 'Switch to B2C crates'
            : 'Switch to D2C home',
        channel: channel === 'd2c' ? 'b2c' : 'd2c',
      },
    ],
  };
}

async function generateWithGemini(
  systemPrompt: string,
  history: HistoryTurn[],
  userMessage: string,
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const contents = [
    ...history.slice(-6).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.text }],
    })),
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
      apiKey,
    )}`,
    {
      method: 'POST',
      signal: AbortSignal.timeout(5_500),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.35, maxOutputTokens: 280 },
      }),
    },
  );

  if (!response.ok) return null;
  const data = (await response.json().catch(() => null)) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  } | null;
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  return text || null;
}

async function generateWithOpenAI(
  systemPrompt: string,
  history: HistoryTurn[],
  userMessage: string,
): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6).map((turn) => ({
      role: turn.role,
      content: turn.text,
    })),
    { role: 'user', content: userMessage },
  ];

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(5_500),
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.35,
      max_tokens: 280,
    }),
  });

  if (!response.ok) return null;
  const data = (await response.json().catch(() => null)) as {
    choices?: Array<{ message?: { content?: string } }>;
  } | null;
  const text = data?.choices?.[0]?.message?.content?.trim();
  return text || null;
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = await readJsonObject(request, 8_000, {
      tooLarge: 'That message is unexpectedly large.',
      invalidJson: 'Send a JSON body with message.',
      invalidObject: 'Send a JSON object with message.',
    });
    if (!parsed.ok) return parsed.response;
    const body = parsed.body;

    const message = cleanText(body.message, 1, 600);
    if (!message) {
      return NextResponse.json(
        { ok: false, error: 'invalid_message', message: 'Provide a message (1–600 characters).' },
        { status: 400, headers: noStore },
      );
    }

    const channel: SalesChannel = body.channel === 'b2c' ? 'b2c' : 'd2c';
    const lang = langOf(body.lang);
    const history: HistoryTurn[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is HistoryTurn =>
              Boolean(item) &&
              typeof item === 'object' &&
              !Array.isArray(item) &&
              ((item as HistoryTurn).role === 'user' ||
                (item as HistoryTurn).role === 'assistant') &&
              typeof (item as HistoryTurn).text === 'string',
          )
          .map((turn) => ({
            role: turn.role,
            text: cleanText(turn.text, 1, 600) ?? '',
          }))
          .filter((turn) => turn.text.length > 0)
          .slice(-8)
      : [];

    const deterministic = await deterministicConcierge(message, channel, lang);

    const systemPrompt = [
      'You are Vaigai AI Concierge, the calm, understated dairy & supply-chain advisor for Vaigai Milk Farm in Madurai.',
      'Keep replies concise (2–4 plain sentences), accurate to the catalog below, never invent prices or specs, and never use markdown headings.',
      `Active channel: ${channel.toUpperCase()}.`,
      lang === 'ta'
        ? 'Reply in Tamil (தமிழ்). Keep product names as they are printed on the bottle, and keep prices in ₹.'
        : 'Reply in English.',
      buildCatalogContext(),
      deterministic.orderStatus
        ? `Live order lookup result: ${JSON.stringify(deterministic.orderStatus)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    let mode: 'gemini' | 'openai' | 'catalog-engine' = 'catalog-engine';
    let finalReply = deterministic.reply;

    try {
      const geminiReply = await generateWithGemini(systemPrompt, history, message);
      if (geminiReply) {
        mode = 'gemini';
        finalReply = geminiReply;
      } else {
        const openAiReply = await generateWithOpenAI(systemPrompt, history, message);
        if (openAiReply) {
          mode = 'openai';
          finalReply = openAiReply;
        }
      }
    } catch (error) {
      // Keep the deterministic reply on any network/model issue.
      console.warn('[assistant] provider unavailable; using catalog-engine', errorSummary(error));
    }

    return NextResponse.json(
      {
        ok: true,
        mode,
        reply: finalReply,
        actions: deterministic.actions,
        ...(deterministic.orderStatus !== undefined
          ? { orderStatus: deterministic.orderStatus }
          : {}),
      },
      { headers: noStore },
    );
  } catch (error) {
    console.error('[assistant] unexpected POST error', errorSummary(error));
    return NextResponse.json(
      {
        ok: false,
        error: 'server_error',
        message: 'The concierge is unavailable right now. Please ask again or call +91 98765 43210.',
      },
      { status: 500, headers: noStore },
    );
  }
}

export async function GET(): Promise<NextResponse> {
  const gemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const openai = Boolean(process.env.OPENAI_API_KEY?.trim());
  return NextResponse.json(
    {
      ok: true,
      endpoint: '/api/assistant',
      providers: {
        gemini,
        openai,
        catalogFallback: true,
      },
      mode: gemini ? 'gemini' : openai ? 'openai' : 'catalog-engine',
    },
    { headers: noStore },
  );
}
