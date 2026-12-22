"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { formatPrice, MODELS } from "@/lib/models";

/**
 * Hero watch = an AI video (Higgsfield, "Vellmor_exploded_view.mp4", 240 frames) cut into
 * 120 WebP frames (every 2nd frame; public/hero/frame_0001..0120.webp, 1228x1280).
 * The hero pins while you scroll: the text fades, the frames scrub from the close-up
 * to the exploded stack, then labels draw in beside each part.
 *
 * The big glowing model number sits BEHIND the closed watch: it is drawn first, then
 * public/hero/silhouette.png (a black cut-out of frame 1) hides it where the watch is,
 * then the frame is drawn with "lighten" so its black background vanishes.
 * The number fades out before the watch starts to move, so one silhouette is enough.
 */

const FRAMES = 120;
const ASPECT = 1228 / 1280; // frame width / height
const SRC = (i: number) => `/hero/frame_${String(i + 1).padStart(4, "0")}.webp`;

type Side = "left" | "right";
// at = where the part sits in the LAST frame (0..1 of frame width, 0..1 of frame height), on the side its label goes
// atRight = anchor used in the one-column (phone) layout when the mirrored point would clash with another part
type Callout = { id: string; side: Side; at: [number, number]; atRight?: [number, number]; title: string; line: string };

const CALLOUTS: Callout[] = [
  { id: "crystal", side: "left", at: [0.334, 0.04], title: "Sapphire crystal", line: "Domed, anti-reflective" },
  { id: "bezel", side: "right", at: [0.7, 0.14], title: "Ceramic bezel", line: "6 titanium screws" },
  { id: "hands", side: "left", at: [0.383, 0.206], title: "Hands", line: "Lume-filled, red chrono seconds" },
  { id: "dial", side: "right", at: [0.676, 0.297], title: "Skeleton dial", line: "Open-worked, 3 sub-dials" },
  { id: "module", side: "left", at: [0.334, 0.414], title: "Chronograph module", line: "Column wheel, blued screws" },
  { id: "movement", side: "right", at: [0.668, 0.516], title: "Movement", line: "Gold gear train, 28 jewels" },
  { id: "case", side: "left", at: [0.274, 0.633], atRight: [0.69, 0.71], title: "Case", line: "44 mm black ceramic" },
  { id: "crown", side: "right", at: [0.749, 0.625], title: "Crown & pushers", line: "Screw-down crown" },
  { id: "rotor", side: "left", at: [0.342, 0.79], title: "Rotor", line: "Skeleton winding rotor" },
  { id: "caseback", side: "right", at: [0.692, 0.906], title: "Caseback", line: "Sapphire window, 100 m" },
];

const FEATURES = [
  { label: "Skeleton dial", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3 2M5 12h2M17 12h2M12 5v0M12 19v-2" },
  { label: "42 h reserve", d: "M4 8h14v8H4zM18 11h2v2h-2M6 10h6v4H6z" },
  { label: "Sapphire back", d: "M12 3 4 9l8 12 8-12-8-6ZM4 9h16M9 9l3 12 3-12M8 3.5 9 9M16 3.5 15 9" },
];

const SOCIAL = [
  { label: "Instagram", d: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.5v0" },
  { label: "Facebook", d: "M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z" },
  { label: "X", d: "M4 4l16 16M20 4 4 20" },
];

const GAP = 12; // min space between two label blocks
const ELBOW = 28; // horizontal run of the leader line next to the label

type Props = { index: number; onSelect: (i: number) => void };

export function Hero({ index, onSelect }: Props) {
  const root = useRef<HTMLElement>(null);
  const model = MODELS[index];
  const first = useRef(true);
  const initialIndex = useRef(index);
  // set by the canvas effect: redraws the glowing number for another model
  const setNumeral = useRef<((i: number) => void) | null>(null);

  // 1) Frame sequence + glowing number + intro + pinned scroll explode
  const { contextSafe } = useGSAP(
    () => {
      const el = root.current!;
      const canvas = el.querySelector<HTMLCanvasElement>(".hero-canvas")!;
      const ctx = canvas.getContext("2d")!;
      const texts = gsap.utils.toArray<HTMLElement>(".hero-stage .callout-text", el);
      const paths = gsap.utils.toArray<SVGPathElement>(".hero-stage .callout-lines path", el);
      const dots = gsap.utils.toArray<SVGCircleElement>(".hero-stage .callout-lines circle", el);

      const images: HTMLImageElement[] = [];
      // Layers the size of the main canvas: the frame (top edge faded) and the number (watch cut out of it)
      const frameLayer = document.createElement("canvas");
      const fctx = frameLayer.getContext("2d")!;
      const numLayer = document.createElement("canvas");
      const lctx = numLayer.getContext("2d")!;
      // The strap leaves the top of the video frame, so the cut-out fades out at the top like the frame does
      const FADE = 0.1; // top 10% of the frame box
      const silhouette = document.createElement("canvas");
      let silReady = false;
      const silImg = new Image();
      silImg.onload = () => {
        silhouette.width = silImg.naturalWidth;
        silhouette.height = silImg.naturalHeight;
        const sctx = silhouette.getContext("2d")!;
        sctx.drawImage(silImg, 0, 0);
        const g = sctx.createLinearGradient(0, 0, 0, silhouette.height * FADE);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        sctx.globalCompositeOperation = "destination-out";
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, silhouette.width, silhouette.height * FADE);
        silReady = true;
        if (alive) draw();
      };
      silImg.src = "/hero/silhouette.png";
      // numeral: pre-rendered glowing digit (offscreen), so draw() never runs a blur
      const numCanvas = document.createElement("canvas");
      const nctx = numCanvas.getContext("2d")!;
      let numRect = { x: 0, y: 0, w: 0, h: 0 };
      let numIndex = initialIndex.current;

      // shift: 0 = start layout (close-up), 1 = end layout (exploded + labels)
      // numIn (intro / model change flicker) x numOut (scroll fade) = numeral opacity
      const seq = { frame: 0, shift: 0, numIn: 0, numOut: 1 };
      const reveal = CALLOUTS.map(() => ({ v: 0 })); // 0 = hidden, 1 = fully drawn
      type Box = { x: number; y: number; w: number; h: number };
      let start: Box = { x: 0, y: 0, w: 0, h: 0 }; // where the frame is drawn at the top, in CSS px
      let end: Box = start; // where it is drawn once exploded (labels are placed against this one)
      let oneColumn = false; // phones: stack on the left, every label in one column on the right
      let heights: number[] = [];
      let alive = true;

      const nearestLoaded = (i: number) => {
        for (let d = 0; d < FRAMES; d++) {
          for (const j of [i - d, i + d]) {
            const img = images[j];
            if (img && img.complete && img.naturalWidth) return j;
          }
        }
        return -1;
      };

      const layoutLabels = () => {
        const vw = canvas.clientWidth;
        const vh = canvas.clientHeight;
        // one column: left-side anchors move to the mirrored (right) edge of their part
        const sideOf = (c: Callout): Side => (oneColumn ? "right" : c.side);
        const pts = CALLOUTS.map((c) => {
          const [ax, ay] = oneColumn && c.side === "left" ? (c.atRight ?? [1.02 - c.at[0], c.at[1]]) : c.at;
          return { x: end.x + ax * end.w, y: end.y + ay * end.h };
        });
        const textW = texts[0]?.offsetWidth ?? 190;

        (["left", "right"] as Side[]).forEach((side) => {
          const ids = CALLOUTS.map((c, k) => (sideOf(c) === side ? k : -1)).filter((k) => k >= 0);
          if (!ids.length) return;
          const col =
            side === "left"
              ? Math.max(16 + textW, Math.min(...ids.map((k) => pts[k].x)) - 70)
              : Math.min(vw - 16 - textW, Math.max(...ids.map((k) => pts[k].x)) + 70);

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

      const draw = () => {
        ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
        const t = seq.shift;
        const lerp = (a: number, b: number) => a + (b - a) * t;
        const bx = lerp(start.x, end.x);
        const by = lerp(start.y, end.y);
        const bw = lerp(start.w, end.w);
        const bh = lerp(start.h, end.h);

        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;

        // 1) the frame, its top edge faded out while the watch is closed (the strap is cut off there)
        const j = nearestLoaded(Math.round(seq.frame));
        if (j >= 0) {
          const fade = FADE * bh * (1 - t);
          fctx.clearRect(0, 0, cw, ch);
          fctx.drawImage(images[j], bx, by, bw, bh);
          if (fade > 1) {
            const g = fctx.createLinearGradient(0, by, 0, by + fade);
            g.addColorStop(0, "rgba(0,0,0,1)");
            g.addColorStop(1, "rgba(0,0,0,0)");
            fctx.globalCompositeOperation = "destination-out";
            fctx.fillStyle = g;
            fctx.fillRect(bx, by - 1, bw, fade + 1);
            fctx.globalCompositeOperation = "source-over";
          }
          ctx.drawImage(frameLayer, 0, 0, cw, ch);
        }

        // 2) the glowing number with the closed watch cut out of it, added with lighten
        const numAlpha = seq.numIn * seq.numOut;
        if (numAlpha > 0.005 && numRect.w) {
          lctx.clearRect(0, 0, cw, ch);
          lctx.globalAlpha = numAlpha;
          lctx.drawImage(numCanvas, numRect.x, numRect.y, numRect.w, numRect.h);
          lctx.globalAlpha = 1;
          if (silReady) {
            lctx.globalCompositeOperation = "destination-out";
            lctx.drawImage(silhouette, bx, by, bw, bh);
            lctx.globalCompositeOperation = "source-over";
          }
          ctx.globalCompositeOperation = "lighten";
          ctx.drawImage(numLayer, 0, 0, cw, ch);
          ctx.globalCompositeOperation = "source-over";
        }
        layoutLabels();
      };

      // Glowing outlined digit, rendered once per size / model into numCanvas
      const renderNumeral = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const { clientWidth: cw, clientHeight: ch } = canvas;
        const tall = ch > cw * 1.1;
        // tall screens: the top half of the number shows above the watch, below the nav
        const cy = tall ? start.y + start.h * 0.1 : ch * 0.4;
        let size = tall ? start.h * 0.6 : Math.min(ch * 0.52, cw * 0.32);
        if (tall) size = Math.min(size, (cy - 64) * 2.2);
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
        // The exploded parts span x 0.27..0.75 and y 0.02..0.95 of the frame.
        oneColumn = cw < 700;
        if (oneColumn) {
          // parts take the left ~58% of the screen, labels the rest
          const w = Math.min((cw * 0.58) / 0.48, ((ch * 0.86) / 0.93) * ASPECT);
          const h = w / ASPECT;
          end = { x: 12 - 0.27 * w, y: (ch - h) / 2, w, h };
        } else {
          const h = Math.min(ch * 0.96, (cw * 0.95) / ASPECT);
          const w = h * ASPECT;
          end = { x: (cw - w) / 2, y: (ch - h) / 2, w, h };
        }

        if (ch > cw * 1.1) {
          // tall screens: the close-up sits above the title block (its head is in the top ~75% of the frame)
          const textTop = el.querySelector<HTMLElement>(".hero-title")?.offsetTop ?? ch * 0.55;
          const h = Math.min(((textTop - 70) / 0.75) * 0.8, (cw * 0.9) / ASPECT);
          const w = h * ASPECT;
          start = { x: (cw - w) / 2, y: textTop - 10 - h * 0.75, w, h };
        } else {
          // wide screens: smaller and low, so the top half of the glowing number shows above the watch
          const h = Math.min(ch * 0.68, (cw * 0.6) / ASPECT);
          const w = h * ASPECT;
          start = { x: (cw - w) / 2, y: ch - h * 0.97, w, h };
        }
        heights = texts.map((t) => t.offsetHeight);
        renderNumeral();
        draw();
      };

      for (let i = 0; i < FRAMES; i++) {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => alive && (i === 0 || Math.abs(i - seq.frame) < 3) && draw();
        img.src = SRC(i);
        images.push(img);
      }

      resize();
      window.addEventListener("resize", resize);
      document.fonts?.ready.then(() => {
        if (!alive) return;
        resize(); // re-render the digit in the real display font
        ScrollTrigger.refresh();
      });
      const cleanup = () => {
        alive = false;
        setNumeral.current = null;
        window.removeEventListener("resize", resize);
      };

      if (prefersReducedMotion()) {
        seq.numIn = 1;
        setNumeral.current = (i) => {
          numIndex = i;
          renderNumeral();
          draw();
        };
        draw();
        return cleanup;
      }

      // a neon tube switching on: a few flickers, then steady
      const flicker = () =>
        gsap.fromTo(
          seq,
          { numIn: 0 },
          { keyframes: { numIn: [0.7, 0.1, 0.85, 0.3, 1] }, duration: 0.9, ease: "none", onUpdate: draw }
        );
      setNumeral.current = (i) => {
        numIndex = i;
        renderNumeral();
        flicker();
      };

      const title = SplitText.create(".ht-name, .ht-variant", { type: "chars", mask: "chars" });

      gsap
        .timeline({ defaults: { ease: "power3.out", duration: 0.9 } })
        .from(".hero-glow", { scale: 0.4, autoAlpha: 0, duration: 1.8, ease: "power2.out" }, 0)
        .from(canvas, { yPercent: 6, autoAlpha: 0, duration: 1.6, ease: "expo.out" }, 0.1)
        .add(flicker(), 0.6)
        .from(title.chars, { yPercent: 110, stagger: 0.04, duration: 1 }, 0.7)
        .from(".hero-left .reveal", { y: 24, autoAlpha: 0, stagger: 0.1 }, 0.9)
        .from(".hero-right > *", { x: 20, autoAlpha: 0, stagger: 0.1 }, 1)
        .from(".hero-bottom > *", { y: 20, autoAlpha: 0, stagger: 0.1 }, 1.1);

      // Pinned scroll: text + number out -> watch splits -> labels draw in -> short hold
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: "+=300%", pin: true, scrub: 1, invalidateOnRefresh: true },
      });
      tl.to(".hero-title, .hero-left, .hero-right, .hero-bottom, .hero-shade", { autoAlpha: 0, y: -50, duration: 0.6, ease: "power2.in" }, 0)
        .to(seq, { numOut: 0, duration: 0.4, ease: "power1.in", onUpdate: draw }, 0)
        .to(".hero-glow", { opacity: 0.2, duration: 1 }, 0)
        .to(seq, { shift: 1, duration: 1.6, ease: "power1.inOut" }, 0.35)
        // frames only start once the number is gone (the silhouette matches the closed watch only)
        .to(seq, { frame: FRAMES - 1, duration: 3, ease: "none", onUpdate: draw }, 0.4)
        .addLabel("labels", 3.1);
      reveal.forEach((r, i) => {
        tl.to(r, { v: 1, duration: 0.6, ease: "power2.out", onUpdate: draw }, `labels+=${i * 0.1}`);
      });
      tl.to({}, { duration: 0.8 });

      return cleanup;
    },
    { scope: root }
  );

  // 2) When the model changes: new digit, re-split the new title and bring it in
  useGSAP(
    () => {
      if (first.current) {
        first.current = false;
        return;
      }
      setNumeral.current?.(index);
      if (prefersReducedMotion()) return;
      const title = SplitText.create(".ht-name, .ht-variant", { type: "chars", mask: "chars" });
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(title.chars, { yPercent: 110, stagger: 0.03, duration: 0.7 })
        .from(".hero-code, .hero-price, .hero-right p", { y: 16, autoAlpha: 0, stagger: 0.06, duration: 0.5 }, 0.1);
    },
    { scope: root, dependencies: [index], revertOnUpdate: true }
  );

  // Fade the old text out, then switch model (contextSafe: created after useGSAP ran, still cleaned up)
  const go = (i: number) => {
    if (i === index) return;
    if (prefersReducedMotion()) return onSelect(i);
    contextSafe(() => {
      const text = ".hero-title, .hero-code, .hero-price, .hero-right p";
      gsap.to(text, {
        y: -14,
        autoAlpha: 0,
        duration: 0.25,
        stagger: 0.03,
        onComplete: () => {
          gsap.set(text, { clearProps: "all" });
          onSelect(i);
        },
      });
    })();
  };

  const prev = (index - 1 + MODELS.length) % MODELS.length;
  const next = (index + 1) % MODELS.length;

  return (
    <section className="hero" ref={root} id="top">
      <div className="hero-glow" aria-hidden />
      {/* small screens: darkens the strap behind the text block (hidden on desktop) */}
      <div className="hero-shade" aria-hidden />

      <div className="hero-stage">
        <canvas className="hero-canvas" role="img" aria-label="Vellmor black ceramic skeleton chronograph, splitting into its parts as you scroll" />
        <svg className="callout-lines" aria-hidden>
          {CALLOUTS.map((c) => (
            <g key={c.id}>
              <path d="M0,0" />
              <circle r="3" style={{ opacity: 0 }} />
            </g>
          ))}
        </svg>
        {CALLOUTS.map((c) => (
          <div key={c.id} className={`callout-text ${c.side}`} style={{ opacity: 0 }}>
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
          {model.code} · Calibre VM-02
        </p>
        <p className="hero-desc reveal">
          Black ceramic, an open-worked dial and a column-wheel chronograph. All 186 parts are on show.
        </p>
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
          {FEATURES.map((f) => (
            <li key={f.label}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d={f.d} />
              </svg>
              <span>{f.label}</span>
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
            0{index + 1} / 0{MODELS.length}
          </span>
        </div>
      </div>
    </section>
  );
}
