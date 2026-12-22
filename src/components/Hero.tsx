"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { FRAMES, formatPrice, MODELS, type Callout, type Seq, type Side } from "@/lib/models";
import { beginPreload, getSeq, onSeqProgress, prioritise, revealed } from "@/lib/preload";

/**
 * Every model has its own AI exploded-view video, cut into 120 WebP frames in public/hero/<dir>/.
 * The hero pins while you scroll: the text fades, the frames scrub from the closed watch
 * to the exploded stack, then labels draw in beside each part.
 *
 * The big glowing model number sits BEHIND the closed watch: it is drawn first, then
 * the model's silhouette.png (a black cut-out of frame 1) hides it where the watch is,
 * then the frame is drawn with "lighten" so its black background vanishes.
 * The number fades out before the watch starts to move, so one silhouette is enough.
 *
 * Changing model (only offered at the top of the page) cross-fades the two closed watches,
 * flickers the new number in and rolls in the new title.
 */

const FADE = 0.1; // the strap leaves the top of every video: fade out the top 10% of the frame box
const EDGE = 0.05; // and a thin soft edge on every side, always
const MAX_CALLOUTS = Math.max(...MODELS.map((m) => m.seq.callouts.length));

const ICONS = {
  dial: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2M5 12h2M17 12h2M12 5v0M12 19v-2",
  reserve: "M4 8h14v8H4zM18 11h2v2h-2M6 10h6v4H6z",
  sapphire: "M12 3 4 9l8 12 8-12-8-6ZM4 9h16M9 9l3 12 3-12M8 3.5 9 9M16 3.5 15 9",
  bracelet: "M8 3h8v5H8zM8 16h8v5H8zM6 8h12v8H6zM12 3v5M12 16v5",
  case: "M9 3h6l1 4M9 3 8 7M9 21h6l1-4M9 21l-1-4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM17 12h2",
  hand: "M12 3l1.8 5.4H19l-4.4 3.3 1.7 5.3L12 13.8 7.7 17l1.7-5.3L5 8.4h5.2z",
};
const iconFor = (label: string) => {
  const l = label.toLowerCase();
  if (l.includes("reserve")) return ICONS.reserve;
  if (l.includes("sapphire")) return ICONS.sapphire;
  if (l.includes("bracelet")) return ICONS.bracelet;
  if (l.includes("case")) return ICONS.case;
  if (l.includes("hand")) return ICONS.hand;
  return ICONS.dial; // dial, bridges, tachymeter
};

const SOCIAL = [
  { label: "Instagram", d: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.5v0" },
  { label: "Facebook", d: "M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z" },
  { label: "X", d: "M4 4l16 16M20 4 4 20" },
];

const GAP = 12; // min space between two label blocks
const ELBOW = 28; // horizontal run of the leader line next to the label
const pad2 = (n: number) => String(n).padStart(2, "0");

type Props = { index: number; onSelect: (i: number) => void };

export function Hero({ index, onSelect }: Props) {
  const root = useRef<HTMLElement>(null);
  const model = MODELS[index];
  const initialIndex = useRef(index);
  // set by the canvas effect: switches the watch, the number and the labels to another model
  const setModel = useRef<((i: number) => void) | null>(null);

  // 1) Frame sequences + glowing number + intro + pinned scroll explode
  const { contextSafe } = useGSAP(
    (_ctx, safe) => {
      const el = root.current!;
      const canvas = el.querySelector<HTMLCanvasElement>(".hero-canvas")!;
      const ctx = canvas.getContext("2d")!;
      beginPreload();

      let texts: HTMLElement[] = [];
      let paths: SVGPathElement[] = [];
      let dots: SVGCircleElement[] = [];
      let heights: number[] = [];
      const queryLabels = () => {
        texts = gsap.utils.toArray<HTMLElement>(".hero-stage .callout-text", el);
        paths = gsap.utils.toArray<SVGPathElement>(".hero-stage .callout-lines path", el);
        dots = gsap.utils.toArray<SVGCircleElement>(".hero-stage .callout-lines circle", el);
        heights = texts.map((t) => t.offsetHeight);
      };

      // Layers the size of the main canvas: the frame (top edge faded) and the number (watch cut out of it)
      const frameLayer = document.createElement("canvas");
      const fctx = frameLayer.getContext("2d")!;
      const numLayer = document.createElement("canvas");
      const lctx = numLayer.getContext("2d")!;
      // numeral: pre-rendered glowing digit (offscreen), so draw() never runs a blur
      const numCanvas = document.createElement("canvas");
      const nctx = numCanvas.getContext("2d")!;
      let numRect = { x: 0, y: 0, w: 0, h: 0 };
      let numIndex = initialIndex.current;

      let cur: Seq = MODELS[numIndex].seq; // the sequence on screen
      let old: Seq | null = null; // the one fading out during a model change
      let switchId = 0;

      // shift: 0 = start layout (closed watch), 1 = end layout (exploded + labels)
      // numIn (intro / model change flicker) x numOut (scroll fade) = numeral opacity
      // mix: 0..1 cross-fade from `old` to `cur`
      const st = { frame: 0, shift: 0, numIn: 0, numOut: 1, mix: 1 };
      const reveal = Array.from({ length: MAX_CALLOUTS }, () => ({ v: 0 })); // 0 = hidden, 1 = fully drawn
      let oneColumn = false; // phones: stack on the left, every label in one column on the right
      let alive = true;

      // Silhouettes with the same top fade as the frame, built once per sequence
      const silCache = new Map<string, HTMLCanvasElement>();
      const silFor = (s: Seq) => {
        const hit = silCache.get(s.dir);
        if (hit) return hit;
        const img = getSeq(s.dir).silhouette;
        if (!img.complete || !img.naturalWidth) return null;
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const sctx = c.getContext("2d")!;
        sctx.drawImage(img, 0, 0);
        const g = sctx.createLinearGradient(0, 0, 0, c.height * FADE);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        sctx.globalCompositeOperation = "destination-out";
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, c.width, c.height * FADE);
        silCache.set(s.dir, c);
        return c;
      };

      // Where a sequence is drawn, from what was measured on its frames (models.ts `head` and `parts`)
      type Box = { x: number; y: number; w: number; h: number };
      type Boxes = { start: Box; end: Box; headTop: number; headH: number };
      const boxCache = new Map<string, Boxes>();
      const boxesFor = (s: Seq): Boxes => {
        const hit = boxCache.get(s.dir);
        if (hit) return hit;
        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;
        const aspect = s.width / s.height;
        const { head, parts } = s;
        const headAspect = (head.w * s.width) / (head.h * s.height); // the closed watch, in px w / h

        // start: the closed watch, its dial centred under the number
        let headH: number;
        let cy: number;
        if (ch > cw * 1.1) {
          // tall screens: the watch sits above the title block, the number's top half above it
          const textTop = el.querySelector<HTMLElement>(".hero-title")?.offsetTop ?? ch * 0.55;
          headH = Math.max(80, Math.min(textTop - 10 - Math.max(150, ch * 0.22), Math.min(cw * 0.8, 520) / headAspect));
          cy = textTop - 10 - headH / 2;
        } else {
          // wide screens: low in the middle, so the top half of the number shows above the watch
          headH = Math.min(ch * 0.44, (cw * 0.42) / headAspect);
          cy = ch * 0.6;
        }
        const sh = headH / head.h;
        const sw = sh * aspect;
        const start = { x: cw / 2 - head.cx * sw, y: cy - head.cy * sh, w: sw, h: sh };

        // end: the exploded stack fitted to the screen (centred, or on the left on phones)
        const pw = parts.x1 - parts.x0;
        const ph = parts.y1 - parts.y0;
        const ew = oneColumn ? Math.min((cw * 0.58) / pw, ((ch * 0.86) / ph) * aspect) : Math.min((cw * 0.45) / pw, ((ch * 0.92) / ph) * aspect);
        const eh = ew / aspect;
        const end = {
          x: oneColumn ? 12 - parts.x0 * ew : cw / 2 - ((parts.x0 + parts.x1) / 2) * ew,
          y: (ch - ph * eh) / 2 - parts.y0 * eh,
          w: ew,
          h: eh,
        };
        const b = { start, end, headTop: cy - headH / 2, headH };
        boxCache.set(s.dir, b);
        return b;
      };
      const boxAt = (s: Seq): Box => {
        const { start, end } = boxesFor(s);
        const t = st.shift;
        const lerp = (a: number, b: number) => a + (b - a) * t;
        return { x: lerp(start.x, end.x), y: lerp(start.y, end.y), w: lerp(start.w, end.w), h: lerp(start.h, end.h) };
      };

      const nearestLoaded = (images: HTMLImageElement[], i: number) => {
        for (let d = 0; d < FRAMES; d++) {
          for (const j of [i - d, i + d]) {
            const img = images[j];
            if (img && img.complete && img.naturalWidth) return j;
          }
        }
        return -1;
      };

      const layoutLabels = () => {
        const callouts = cur.callouts;
        if (texts.length !== callouts.length || paths.length !== callouts.length) return;
        const end = boxesFor(cur).end;
        const vw = canvas.clientWidth;
        const vh = canvas.clientHeight;
        // one column: left-side anchors move to the mirrored (right) edge of their part
        const sideOf = (c: Callout): Side => (oneColumn ? "right" : c.side);
        const pts = callouts.map((c) => {
          const [ax, ay] = oneColumn && c.side === "left" ? (c.atRight ?? [1.02 - c.at[0], c.at[1]]) : c.at;
          return { x: end.x + ax * end.w, y: end.y + ay * end.h };
        });
        const textW = texts[0]?.offsetWidth ?? 190;

        (["left", "right"] as Side[]).forEach((side) => {
          const ids = callouts.map((c, k) => (sideOf(c) === side ? k : -1)).filter((k) => k >= 0);
          if (!ids.length) return;
          // gutter: labels stay outside this part of the frame (a bracelet that spans it)
          const g = !oneColumn && cur.gutter;
          const col =
            side === "left"
              ? Math.max(16 + textW, Math.min(...ids.map((k) => pts[k].x), g ? end.x + g[0] * end.w : Infinity) - 70)
              : Math.min(vw - 16 - textW, Math.max(...ids.map((k) => pts[k].x), g ? end.x + g[1] * end.w : -Infinity) + 70);

          ids.sort((a, b) => pts[a].y - pts[b].y);
          const ys: number[] = [];
          ids.forEach((k, n) => {
            const half = heights[k] / 2;
            const min = n === 0 ? 16 + half : ys[n - 1] + heights[ids[n - 1]] / 2 + GAP + half;
            ys.push(Math.max(pts[k].y, min));
          });
          const last = ids.length - 1;
          const over = ys[last] + heights[ids[last]] / 2 - (vh - 16);
          if (over > 0) {
            for (let n = last; n >= 0; n--) {
              const max = n === last ? ys[n] - over : ys[n + 1] - heights[ids[n + 1]] / 2 - GAP - heights[ids[n]] / 2;
              ys[n] = Math.min(ys[n], max);
            }
          }

          ids.forEach((k, n) => {
            const a = pts[k];
            const ty = ys[n];
            const dir = side === "left" ? -1 : 1;
            const r = reveal[k].v;
            texts[k].style.transform = `translate(${col + (dir < 0 ? -textW : 0) + dir * (1 - r) * 20}px, ${ty - heights[k] / 2}px)`;
            texts[k].style.opacity = String(gsap.utils.clamp(0, 1, (r - 0.3) / 0.7));
            dots[k].setAttribute("cx", a.x.toFixed(1));
            dots[k].setAttribute("cy", a.y.toFixed(1));
            dots[k].style.opacity = String(Math.min(1, r * 4));
            const ex = col - dir * ELBOW;
            paths[k].setAttribute(
              "d",
              `M${a.x.toFixed(1)},${a.y.toFixed(1)} L${ex.toFixed(1)},${ty.toFixed(1)} L${(col - dir * 8).toFixed(1)},${ty.toFixed(1)}`
            );
            const len = paths[k].getTotalLength();
            paths[k].style.strokeDasharray = `${len}`;
            paths[k].style.strokeDashoffset = `${len * (1 - Math.min(1, r * 1.6))}`;
          });
        });
      };

      // One sequence's current frame, its top edge faded out while the watch is closed (the strap is cut off there)
      const drawSeq = (s: Seq, alpha: number, cw: number, ch: number) => {
        const images = getSeq(s.dir).images;
        const j = nearestLoaded(images, Math.round(st.frame));
        if (j < 0 || alpha <= 0.005) return;
        const b = boxAt(s);
        fctx.clearRect(0, 0, cw, ch);
        fctx.drawImage(images[j], b.x, b.y, b.w, b.h);
        // soft edges: straps and bracelets run off the video frame, so no hard cut shows
        const top = Math.max(FADE * (1 - st.shift), EDGE) * b.h;
        const side = EDGE * b.w;
        const bottom = EDGE * b.h;
        const cut = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
          const g = fctx.createLinearGradient(x0, y0, x1, y1); // opaque at (x0, y0) -> clear at (x1, y1)
          g.addColorStop(0, "rgba(0,0,0,1)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          fctx.fillStyle = g;
          fctx.fillRect(rx, ry, rw, rh);
        };
        fctx.globalCompositeOperation = "destination-out";
        cut(0, b.y, 0, b.y + top, b.x, b.y - 1, b.w, top + 1);
        cut(0, b.y + b.h, 0, b.y + b.h - bottom, b.x, b.y + b.h - bottom, b.w, bottom + 1);
        cut(b.x, 0, b.x + side, 0, b.x - 1, b.y, side + 1, b.h);
        cut(b.x + b.w, 0, b.x + b.w - side, 0, b.x + b.w - side, b.y, side + 1, b.h);
        fctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = alpha;
        ctx.globalCompositeOperation = old ? "lighten" : "source-over";
        ctx.drawImage(frameLayer, 0, 0, cw, ch);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
      };

      const draw = () => {
        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;
        ctx.clearRect(0, 0, cw, ch);

        // 1) the watch (two of them, lightened together, while the model changes)
        if (old) drawSeq(old, 1 - st.mix, cw, ch);
        drawSeq(cur, old ? st.mix : 1, cw, ch);

        // 2) the glowing number with the closed watch cut out of it, added with lighten
        const numAlpha = st.numIn * st.numOut;
        if (numAlpha > 0.005 && numRect.w) {
          lctx.clearRect(0, 0, cw, ch);
          lctx.globalAlpha = numAlpha;
          lctx.drawImage(numCanvas, numRect.x, numRect.y, numRect.w, numRect.h);
          lctx.globalCompositeOperation = "destination-out";
          for (const [s, a] of [[cur, old ? st.mix : 1], [old, 1 - st.mix]] as const) {
            const sil = s && a > 0.005 ? silFor(s) : null;
            if (!s || !sil) continue;
            const b = boxAt(s);
            lctx.globalAlpha = a;
            lctx.drawImage(sil, b.x, b.y, b.w, b.h);
          }
          lctx.globalCompositeOperation = "source-over";
          lctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "lighten";
          ctx.drawImage(numLayer, 0, 0, cw, ch);
          ctx.globalCompositeOperation = "source-over";
        }
        layoutLabels();
      };

      // Redraw when a frame of a sequence on screen arrives (at most once per animation frame)
      let pending = 0;
      const offProgress = onSeqProgress((dir) => {
        if (pending || !alive || (dir !== cur.dir && dir !== old?.dir)) return;
        pending = requestAnimationFrame(() => {
          pending = 0;
          if (alive) draw();
        });
      });

      // Glowing outlined digit, rendered once per size / model into numCanvas
      const renderNumeral = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const { clientWidth: cw, clientHeight: ch } = canvas;
        const tall = ch > cw * 1.1;
        const { headTop, headH } = boxesFor(cur);
        // tall screens: the top half of the number shows above the watch, below the nav
        const cy = tall ? headTop + headH * 0.05 : ch * 0.4;
        const size = tall ? Math.min(headH, (cy - 64) * 2.2) : Math.min(ch * 0.52, cw * 0.32);
        const fam = getComputedStyle(el).getPropertyValue("--font-display").trim() || "sans-serif";
        const text = String(numIndex + 1);

        nctx.font = `${size}px ${fam}`;
        const tw = nctx.measureText(text).width;
        const pad = size * 0.35;
        const w = tw + pad * 2;
        const h = size + pad * 2;
        numCanvas.width = Math.round(w * dpr);
        numCanvas.height = Math.round(h * dpr);
        nctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        nctx.font = `${size}px ${fam}`;
        nctx.textAlign = "center";
        nctx.textBaseline = "middle";
        nctx.lineJoin = "round";
        nctx.strokeStyle = "#ffffff";
        nctx.shadowColor = "rgba(255, 255, 255, 0.9)";
        // thin outline (a neon tube), wide soft glow around it
        nctx.shadowBlur = size * 0.12;
        nctx.lineWidth = size * 0.022;
        nctx.strokeText(text, w / 2, h / 2);
        nctx.shadowBlur = size * 0.04;
        nctx.strokeText(text, w / 2, h / 2); // second pass = brighter halo close to the tube
        nctx.shadowBlur = 0;
        nctx.lineWidth = size * 0.012;
        nctx.strokeText(text, w / 2, h / 2); // crisp core

        numRect = { x: cw / 2 - w / 2, y: cy - h / 2, w, h };
        // the split title sits either side of the digit
        el.style.setProperty("--num-cy", `${cy}px`);
        el.style.setProperty("--num-half", `${tw / 2}px`);
      };

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const { clientWidth: cw, clientHeight: ch } = canvas;
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        for (const [c, x] of [[frameLayer, fctx], [numLayer, lctx]] as const) {
          c.width = canvas.width;
          c.height = canvas.height;
          x.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        oneColumn = cw < 700;
        boxCache.clear();
        queryLabels();
        renderNumeral();
        draw();
      };

      resize();
      // follow the canvas itself, not the window: the scrollbar coming back after the loader or the pin
      // can change its width without a window resize
      let lastW = canvas.clientWidth;
      let lastH = canvas.clientHeight;
      const ro = new ResizeObserver(() => {
        if (!alive || (canvas.clientWidth === lastW && canvas.clientHeight === lastH)) return;
        lastW = canvas.clientWidth;
        lastH = canvas.clientHeight;
        resize();
      });
      ro.observe(canvas);
      document.fonts?.ready.then(() => {
        if (!alive) return;
        resize(); // re-render the digit in the real display font
        ScrollTrigger.refresh();
      });
      const cleanup = () => {
        alive = false;
        setModel.current = null;
        offProgress();
        cancelAnimationFrame(pending);
        ro.disconnect();
      };

      const reduced = prefersReducedMotion();

      // a neon tube switching on: a few flickers, then steady
      const flicker = () =>
        gsap.fromTo(st, { numIn: 0 }, { keyframes: { numIn: [0.7, 0.1, 0.85, 0.3, 1] }, duration: 0.9, ease: "none", onUpdate: draw });

      // Switch to another model: wait for its first frame, then cross-fade (React has already rendered its labels)
      setModel.current = (i: number) => {
        const next = MODELS[i].seq;
        const id = ++switchId;
        numIndex = i;
        queryLabels();
        if (next.dir === cur.dir) {
          renderNumeral();
          draw();
          return;
        }
        prioritise(next.dir);
        const swap = safe!(() => {
          if (!alive || id !== switchId) return;
          old = cur;
          cur = next;
          renderNumeral();
          if (reduced) {
            old = null;
            draw();
            return;
          }
          gsap.fromTo(
            st,
            { mix: 0 },
            {
              mix: 1,
              duration: 0.9,
              ease: "power2.inOut",
              overwrite: "auto",
              onUpdate: draw,
              onComplete: () => {
                old = null;
                draw();
              },
            }
          );
          flicker();
        });
        const f0 = getSeq(next.dir).images[0];
        if (f0?.complete && f0.naturalWidth) return swap();
        const wait = window.setTimeout(swap, 3000);
        const go = () => {
          clearTimeout(wait);
          swap();
        };
        f0?.addEventListener("load", go, { once: true });
        f0?.addEventListener("error", go, { once: true });
      };

      if (reduced) {
        st.numIn = 1;
        draw();
        return cleanup;
      }

      const title = SplitText.create(".ht-name, .ht-variant", { type: "words,chars", mask: "chars" });

      // The intro waits behind the loader and plays once it has opened
      const intro = gsap
        .timeline({ paused: true, defaults: { ease: "power3.out", duration: 0.9 } })
        .from(".hero-glow", { scale: 0.4, autoAlpha: 0, duration: 1.8, ease: "power2.out" }, 0)
        .from(canvas, { yPercent: 6, autoAlpha: 0, duration: 1.6, ease: "expo.out" }, 0.1)
        .add(flicker(), 0.6)
        .from(title.chars, { yPercent: 110, stagger: 0.04, duration: 1 }, 0.7)
        .from(".hero-left .reveal", { y: 24, autoAlpha: 0, stagger: 0.1 }, 0.9)
        .from(".hero-right > *", { x: 20, autoAlpha: 0, stagger: 0.1 }, 1)
        .from(".hero-bottom > *", { y: 20, autoAlpha: 0, stagger: 0.1 }, 1.1);
      revealed.then(() => {
        if (alive) intro.play();
      });

      // Pinned scroll: text + number out -> watch splits -> labels draw in -> short hold
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: "+=300%", pin: true, scrub: 1, invalidateOnRefresh: true },
      });
      tl.to(".hero-title, .hero-left, .hero-right, .hero-bottom, .hero-shade", { autoAlpha: 0, y: -50, duration: 0.6, ease: "power2.in" }, 0)
        .to(st, { numOut: 0, duration: 0.4, ease: "power1.in", onUpdate: draw }, 0)
        .to(".hero-glow", { opacity: 0.2, duration: 1 }, 0)
        .to(st, { shift: 1, duration: 1.6, ease: "power1.inOut" }, 0.35)
        // frames only start once the number is gone (the silhouette matches the closed watch only)
        .to(st, { frame: FRAMES - 1, duration: 3, ease: "none", onUpdate: draw }, 0.4)
        .addLabel("labels", 3.1);
      reveal.forEach((r, i) => {
        tl.to(r, { v: 1, duration: 0.6, ease: "power2.out", onUpdate: draw }, `labels+=${i * 0.1}`);
      });
      tl.to({}, { duration: 0.8 });

      return cleanup;
    },
    { scope: root }
  );

  // 2) When the model changes: new watch + digit (outside any GSAP context: setModel belongs to
  // the canvas context, and calling it inside the hook below would tie that context to its reverts)
  const shown = useRef(index);
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    setModel.current?.(index);
  }, [index]);

  // 3) ...and re-split the new title and bring the text in
  const animated = useRef(index);
  useGSAP(
    () => {
      if (animated.current === index) return; // first mount (and StrictMode re-runs)
      animated.current = index;
      if (prefersReducedMotion()) return;
      const title = SplitText.create(".ht-name, .ht-variant", { type: "words,chars", mask: "chars" });
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(title.chars, { yPercent: 110, stagger: 0.03, duration: 0.7 })
        .from(".hero-code, .hero-desc, .hero-price, .hero-right p, .hero-features li", { y: 16, autoAlpha: 0, stagger: 0.05, duration: 0.5 }, 0.1);
    },
    { scope: root, dependencies: [index], revertOnUpdate: true }
  );

  // Fade the old text out, then switch model (contextSafe: created after useGSAP ran, still cleaned up)
  const go = (i: number) => {
    if (i === index) return;
    if (prefersReducedMotion()) return onSelect(i);
    contextSafe(() => {
      const text = ".hero-title, .hero-code, .hero-desc, .hero-price, .hero-right p, .hero-features li";
      gsap.to(text, {
        y: -14,
        autoAlpha: 0,
        duration: 0.25,
        stagger: 0.02,
        onComplete: () => {
          gsap.set(text, { clearProps: "all" });
          onSelect(i);
        },
      });
    })();
  };

  const prev = (index - 1 + MODELS.length) % MODELS.length;
  const next = (index + 1) % MODELS.length;
  const calibre = model.specs[0][1].split(",")[0];

  return (
    <section className="hero" ref={root} id="top">
      <div className="hero-glow" aria-hidden />
      {/* small screens: darkens the strap behind the text block (hidden on desktop) */}
      <div className="hero-shade" aria-hidden />

      <div className="hero-stage">
        <canvas
          className="hero-canvas"
          role="img"
          aria-label={`Vellmor ${model.name} ${model.variant}, splitting into its parts as you scroll`}
        />
        {/* keyed by model: each video has its own labels */}
        <svg className="callout-lines" aria-hidden>
          {model.seq.callouts.map((c) => (
            <g key={`${model.id}-${c.id}`}>
              <path d="M0,0" />
              <circle r="3" style={{ opacity: 0 }} />
            </g>
          ))}
        </svg>
        {model.seq.callouts.map((c) => (
          <div key={`${model.id}-${c.id}`} className={`callout-text ${c.side}`} style={{ opacity: 0 }}>
            <h4>{c.title}</h4>
            <p>{c.line}</p>
          </div>
        ))}
      </div>

      {/* split title: name left of the glowing digit, variant right of it */}
      {/* h1 stays mounted (the scroll timeline targets it); the keyed wrapper remounts so SplitText never fights React */}
      <h1 className="hero-title">
        <span className="ht-wrap" key={model.id}>
          <span className="ht-name">{model.name}</span> <span className="ht-variant">{model.variant}</span>
        </span>
      </h1>

      <div className="hero-left">
        <p className="hero-code reveal">
          {model.code} · Calibre {calibre}
        </p>
        <p className="hero-desc reveal">{model.description}</p>
        <p className="hero-price reveal">{formatPrice(model.price)}</p>
        <a className="btn-line reveal" href="#collection">
          Buy now
        </a>
      </div>

      <div className="hero-right">
        <span className="hero-kicker">Limited series</span>
        <p>
          Only <b>{model.pieces}</b> pieces, each numbered and signed by its watchmaker.
        </p>
        <span className="available">Available</span>
      </div>

      <div className="hero-bottom">
        <ul className="hero-features">
          {model.features.map((f) => (
            <li key={`${model.id}-${f}`}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d={iconFor(f)} />
              </svg>
              <span>{f}</span>
            </li>
          ))}
        </ul>

        <div className="hero-social">
          {SOCIAL.map((s) => (
            <a key={s.label} href="#" aria-label={s.label}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d={s.d} />
              </svg>
            </a>
          ))}
        </div>

        <div className="hero-switch">
          <button className="sw-word sw-next" onClick={() => go(next)}>
            Next
          </button>
          <button className="sw-thumb" onClick={() => go(next)} aria-label={`Next model: ${MODELS[next].variant}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- small local thumbnail */}
            <img src={`/watch/photos/${MODELS[next].id}.webp`} alt="" />
            <span className="sw-label">{MODELS[next].variant}</span>
          </button>
          <button className="sw-word sw-prev" onClick={() => go(prev)}>
            Prev
          </button>
          <span className="sw-count">
            {pad2(index + 1)} / {pad2(MODELS.length)}
          </span>
        </div>
      </div>
    </section>
  );
}
