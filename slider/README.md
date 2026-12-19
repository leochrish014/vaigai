# Vaigai Milk slider kit (temporary artwork)

A drop-in hero slider with four product scenes, authored as SVG so it can be
reviewed and animated today, then swapped for photographed `.webp` cut-outs
later without touching layout.

```
frontend/slider/
  vaigaiSliderData.ts        # copy, tone, prices, ingredient positions
  VaigaiProductSlider.tsx    # Framer Motion component
  preview.html               # no-build preview, open it directly
frontend/website/assets/images/vaigai-slider/
  *.svg                      # the artwork (copied to /images/vaigai-slider/)
```

## Preview now

Open `frontend/slider/preview.html` in a browser. No server, no install. It
reads the SVGs straight from `frontend/website/assets/images/vaigai-slider/`.

After `python3 frontend/website/src/build/build_site.py` the same files are
served from `/images/vaigai-slider/`.

## Use the React component

The component needs React 18+ and Framer Motion:

```bash
npm install framer-motion
```

```tsx
import { VaigaiProductSlider } from './slider/VaigaiProductSlider';

export default function Page() {
  return <VaigaiProductSlider autoPlay />;
}
```

Props:

| prop | default | notes |
| --- | --- | --- |
| `variants` | `vaigaiSliderData` | pass a subset or new copy |
| `initialIndex` | `0` | |
| `autoPlay` | `false` | pauses on hover, tab hide and reduced motion |
| `autoPlayInterval` | `6500` | ms |
| `onVariantChange` | — | `(variant, index) => void` |
| `ariaLabel` | `Vaigai Milk product range` | |

The component ships its own scoped CSS (`.vp-*`), uses the `use client` directive,
and is keyboard operable (arrow keys, Home, End).

## Swapping in real photographs

Each scene is one product plate plus floating ingredient cut-outs.

| file | use | canvas |
| --- | --- | --- |
| `milk-product.svg` | Farm Fresh Cow Milk | 800 × 1000 (4:5) |
| `milk-splash.svg` | milk crown splash | 400 × 400 |
| `milk-drop.svg` | milk droplet | 120 × 160 |
| `badam-product.svg` | Traditional Badam Milk | 800 × 1000 |
| `badam-almond.svg` | almond | 240 × 240 |
| `badam-saffron.svg` | saffron pinch | 240 × 240 |
| `rose-product.svg` | Rose Milk | 800 × 1000 |
| `rose-petal.svg` | rose petal | 240 × 240 |
| `curd-product.svg` | Village Curd & Ghee | 800 × 1000 |
| `curd-ghee.svg` | ghee bowl | 240 × 240 |
| `curd-spoon.svg` | curd spoon | 240 × 240 |

To swap:

1. Export the photograph on a transparent background at the **same aspect
   ratio** (product 4:5, ingredients square; the milk drop is 3:4).
2. Keep the same file name with a `.webp` extension, or update the one `src`
   value in `vaigaiSliderData.ts`.
3. Keep the subject inside the plate, centred, with air around it. The component
   uses `object-fit: contain`, so nothing is cropped and nothing shifts.
4. Do not bake in a background, shadow or watermark. The slider supplies the
   ground, halo and drop shadow.

Positions live in `vaigaiSliderData.ts` as percentages of the stage, so a new
cut-out can be nudged without touching the component.

## Notes

- The rose variant is temporary: it is not in the live price list yet and is
  flagged with `temporary: true`.
- Colours are warm editorial grounds only (cream, saffron, rose, ochre). No
  blue gradients, no stock gloss.
- `prefers-reduced-motion` removes float, parallax and slide transitions in
  both the component and the preview.
