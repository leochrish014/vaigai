# frontend/

Everything that runs in the visitor's, customer's or staff member's browser.

| Folder | Contents | Edit when you want to... |
|---|---|---|
| `website/src/build/build.py` | content (`SITE`, `PR`, FAQ), CSS design tokens and CSS, HTML sections, SEO head and JSON-LD | change text, prices, colours, sections |
| `website/src/build/ta.py` | English to Tamil text map (98 keys) | change Tamil wording |
| `website/src/build/site_pages.py`, `recipes_pages.py` | Tamil home, 6 area pages, 6 recipes + index | add an area or recipe |
| `website/src/build/build_site.py` | the build entry point (copies images, icons, sitemap, robots, headers) | rarely |
| `website/src/js/app.js` | client behaviour (marked sections): consent/UTM/tracking, theme, language, 3D carousel, basket + WhatsApp order, hero carousel, canvas cut-outs, GSAP scenes, boot | change behaviour or animation |
| `assistant/brain.js`, `ui.js` | the assistant (see COMPLETE-GUIDE section 8) | add intents, change chat UI |
| `web-apps/` | admin, account, invoice pages (each one file) | change the staff and customer screens |
| `website/assets/` | images (WebP), cut-outs, PNG masters, originals, logos | replace pictures (see `photoshoot/`) |
| `website/dist/` | **generated**; do not edit | n/a |
| `src/` | Next.js app: the frame scrubber (`data/vaigaiVariants.ts`, `hooks/useFrameSequence.ts`) and the orders API (`app/api/orders/route.ts`) | change products, prices, or where orders are stored |
| `public/frames/bottle-raw/` | 240 PNG frames of the bottle (600 x 960) | re-render the turntable |

Build: `npm run build` from the repo root. Format: `npm run format`.

## The Next.js app (`frontend/` root)

```bash
cd frontend
npm install
cp .env.example .env.local     # fill MONGODB_URI and the Supabase keys
npm run dev                    # http://localhost:3000
npm run build && npm start     # production
npm run typecheck
```

**`src/data/vaigaiVariants.ts`** — the five products (A2 milk, badam, rose, curd, ghee),
their flavour colours, rupee prices, and `framePath()` for the 240-frame run. Prices are
the only source of truth: the API re-prices every order from this file, so the browser
can only send ids and quantities.

**`src/hooks/useFrameSequence.ts`** — plays the frame run as a scroll scrubber.
`requested` is what the scroll asked for, `frame` is what is decoded and on screen; when
the scrub outruns the loader the picture holds the nearest decoded frame instead of
blanking, then catches up. Frames load in a window around the scrub position (240 frames
is ~99 MB, so it is never all in memory at once) and old frames are released as the
window moves. It also exposes `getImage(i)` — the decoded `HTMLImageElement` — because a
canvas needs the bitmap, not the URL.

**`src/components/intro/IntroOverlay.tsx`** — the plate over `/videos/vaigai-intro.mp4`.
Locks the scroll, then after 4.2 s (or the end of the video, an error, or SKIP INTRO)
stamps `VAIGAI MILK FARM`, releases the page and calls `onFinish`, which is what starts
the hero's 1700 ms arc sweep.

**`src/components/hero/`** — `FlavorsHero` (the section, `#flavors`) and `HeroStage` (the
fixed `<canvas id="stage">`). The canvas paints the five bottles of the arc from the
decoded run, with a contact shadow under each; the DOM above it (z-index 60) carries the
title, the next arrow and the autoplay toggle, and the counter, rings and ingredient notes
sit below it (z-index 1). Drag to scrub the pour and move along the arc, tap a bottle,
use the arrow keys or the button. Switching flavour blooms a feathered colour disc from
behind the centre bottle and swaps the title letter by letter.

**`tools/image-pipeline/cut_frame_sequence.py`** — the farm film was shot on a dark green
set, so `frames/bottle-raw/` cannot be laid on the cream ground as it is. This script keys
the set out (by hue: the backdrop is 158–166°, the printed wordmark 126°) and writes
`frames/bottle-clean/`, which is what `FRAME_SEQUENCE` points at. Re-run it only if the
raw frames change.

**`src/app/api/orders/route.ts`** — `POST /api/orders`. MongoDB Atlas first, Supabase
automatically when Atlas fails (`storage` and `degraded` in the response say which one
answered). `x-idempotency-key` makes a retry safe. `GET` reports which backends are
configured. Create the Supabase table from the SQL in the file's header comment.

