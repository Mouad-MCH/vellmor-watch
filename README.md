# VELLMOR — Exploded-View Watch Site

A scroll-driven product site for VELLMOR, a fictional watchmaker. Scroll down and the watch comes apart piece by piece. Each part gets a label. You can switch between seven models, and each model has its own exploded-view video.

Built with **Next.js 16**, **React 19** and **GSAP 3** (ScrollTrigger, SplitText).

## Features

- **Exploded view on scroll.** Each model plays a 120-frame image sequence on a `<canvas>`. ScrollTrigger pins the hero and scrubs through the frames as you scroll.
- **Seven models.** Use PREV / NEXT or the collection cards to switch. Switching crossfades the frames, flickers the large glowing number and rolls the title in. The name, price, description, features, part labels and specs all change with the model.
- **Watch-face loader.** A 60-tick dial with a sweeping red seconds hand shows loading progress. It opens with an iris reveal, and then the hero intro starts.
- **Smart preloading.** Model 1 loads first. The other models load in the background, and a model you pick jumps to the front of the queue.
- **Responsive.** There are separate layouts for desktop, tablet and phone. The watch is framed from measured boxes, so it stays centred, and its size follows the canvas through a `ResizeObserver`.
- **Reduced motion.** When the OS asks for less motion, the animations become simple fades.

## Models

| # | Model | Variant | Price | Pieces |
|---|---|---|---|---|
| 1 | Ossature | Bleu Nuit | €4,850 | 88 |
| 2 | Ossature | Noir Profond | €4,850 | 88 |
| 3 | Ossature | Vert Sapin | €5,200 | 50 |
| 4 | Ossature | Rouge Carmin | €5,200 | 50 |
| 5 | Classique | Noir Classique | €6,900 | 30 |
| 6 | Lunaire | Lunaire Acier | €5,600 | 120 |
| 7 | Lunaire | Lunaire Noir | €6,200 | 75 |

## Getting started

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Project structure

```
src/
  app/
    page.tsx          Page layout; holds the selected model
    globals.css       All styles, including the loader
  components/
    Loader.tsx        Watch-face loading screen
    Hero.tsx          Pinned canvas, frame scrubbing, labels, model switch
    Craft.tsx         Craft section
    Collection.tsx    Seven model cards (4 + 3 grid)
    Specs.tsx         Specs table for the selected model
    Nav.tsx           Top navigation
  lib/
    models.ts         Model data: copy, specs, labels, framing, colours
    preload.ts        Frame loading queue and progress
    gsap.ts           GSAP setup and plugin registration
public/
  hero/<id>/          frame_0001.webp … frame_0120.webp + silhouette.png
  watch/photos/       Collection card photos
```

## Adding a model

1. Export the video as 120 WebP frames into `public/hero/<id>/`:

   ```bash
   ffmpeg -i model.mp4 -vf "fps=120/DURATION,scale=1280:-1" -frames:v 120 public/hero/<id>/frame_%04d.webp
   ```

   Replace `DURATION` with the clip length in seconds.

2. Add `silhouette.png` (the watch shape, used to cut the glowing number around the watch).
3. Add a card photo to `public/watch/photos/<id>.webp`.
4. Add an entry to `MODELS` in `src/lib/models.ts`. It holds the name, price, copy, specs, part labels and the framing boxes.

## Notes

VELLMOR is a made-up brand created for a portfolio project. It is not linked to any real watchmaker. The frame sequences come from video clips and are used here only for this demo.
