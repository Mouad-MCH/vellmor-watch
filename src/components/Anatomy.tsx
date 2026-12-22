"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";

/**
 * Exploded view rendered in Blender (blender/build_watch.py --mode anim):
 * 96 transparent WebP frames, scrubbed on a canvas by ScrollTrigger.
 * anchors.json gives, per frame, where each part sits on screen (0..1 of the frame).
 * Labels sit in two columns beside the watch; each one is spaced so no two overlap,
 * and a leader line runs from the dot on the part to its label.
 */

const FRAMES = 96;
const SRC = (i: number) => `/anatomy/frame_${String(i + 1).padStart(4, "0")}.webp`;

type Anchors = { frames: number; width: number; height: number; parts: Record<string, [number, number][]> };
type Side = "left" | "right";
type Callout = { part: string; side: Side; title: string; lines: string[] };

const CALLOUTS: Callout[] = [
  { part: "crystal", side: "left", title: "Sapphire crystal", lines: ["Scratch resistant", "Anti-reflective coating"] },
  { part: "bezel", side: "right", title: "Bezel", lines: ["316L stainless steel", "Coin-edge knurling"] },
  { part: "hands", side: "left", title: "Hands", lines: ["Dauphine, hand-polished", "Lume-filled tips"] },
  { part: "dial", side: "right", title: "Dial", lines: ["Sunburst finish", "Applied indexes"] },
  { part: "bridge", side: "left", title: "Skeleton bridge", lines: ["Open-worked by hand", "Blued screws"] },
  { part: "gears", side: "right", title: "Gear train", lines: ["21 jewels", "28,800 vibrations / hour"] },
  { part: "plate", side: "left", title: "Main plate", lines: ["Perlage finish", "Free-sprung balance"] },
  { part: "case", side: "left", title: "Case", lines: ["41 mm, satin & polished"] },
  { part: "crown", side: "right", title: "Crown", lines: ["Signed, screw-down"] },
  { part: "rotor", side: "right", title: "Rotor", lines: ["Bi-directional winding", "42 h power reserve"] },
  { part: "caseback", side: "left", title: "Caseback", lines: ["Sapphire window", "Water resistant 5 ATM"] },
];

const GAP = 14; // min space between two label blocks
const ELBOW = 28; // horizontal run of the leader line next to the label

export function Anatomy() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const canvas = el.querySelector<HTMLCanvasElement>(".anatomy-canvas")!;
      const ctx = canvas.getContext("2d")!;
      const texts = gsap.utils.toArray<HTMLElement>(".callout-text", el);
      const paths = gsap.utils.toArray<SVGPathElement>(".callout-lines path", el);
      const dots = gsap.utils.toArray<SVGCircleElement>(".callout-lines circle", el);

      const images: HTMLImageElement[] = [];
      let anchors: Anchors | null = null;
      const seq = { frame: 0 };
      const reveal = CALLOUTS.map(() => ({ v: 0 })); // 0 = hidden, 1 = fully drawn
      let box = { x: 0, y: 0, w: 0, h: 0 }; // where the frame is drawn, in CSS px
      let heights: number[] = [];
      let alive = true;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const { clientWidth: cw, clientHeight: ch } = canvas;
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const ratio = 1000 / 1250;
        const h = Math.min(ch * 1.04, (cw * 0.98) / ratio);
        const w = h * ratio;
        box = { x: (cw - w) / 2, y: (ch - h) / 2, w, h };
        heights = texts.map((t) => t.offsetHeight);
        draw();
      };

      // index of the nearest frame that has loaded, so scrubbing never shows a blank canvas
      const nearestLoaded = (i: number) => {
        for (let d = 0; d < FRAMES; d++) {
          for (const j of [i - d, i + d]) {
            const img = images[j];
            if (img && img.complete && img.naturalWidth) return j;
          }
        }
        return -1;
      };

      const layoutLabels = (frame: number) => {
        if (!anchors) return;
        const vw = canvas.clientWidth;
        const vh = canvas.clientHeight;
        const pts = CALLOUTS.map((c) => {
          const p = anchors!.parts[c.part]?.[frame] ?? [0.5, 0.5];
          return { x: box.x + p[0] * box.w, y: box.y + p[1] * box.h };
        });
        const textW = texts[0]?.offsetWidth ?? 190;

        (["left", "right"] as Side[]).forEach((side) => {
          const ids = CALLOUTS.map((c, k) => (c.side === side ? k : -1)).filter((k) => k >= 0);
          // column just outside the outermost anchor on this side, kept on screen
          const col =
            side === "left"
              ? Math.max(16 + textW, Math.min(...ids.map((k) => pts[k].x)) - 60)
              : Math.min(vw - 16 - textW, Math.max(...ids.map((k) => pts[k].x)) + 60);

          // stack labels top to bottom by anchor height, pushing down to avoid overlap
          ids.sort((a, b) => pts[a].y - pts[b].y);
          const ys: number[] = [];
          ids.forEach((k, n) => {
            const half = heights[k] / 2;
            const min = n === 0 ? 16 + half : ys[n - 1] + heights[ids[n - 1]] / 2 + GAP + half;
            ys.push(Math.max(pts[k].y, min));
          });
          // if the stack runs off the bottom, push it back up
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
            const d = `M${a.x.toFixed(1)},${a.y.toFixed(1)} L${ex.toFixed(1)},${ty.toFixed(1)} L${(col - dir * 8).toFixed(1)},${ty.toFixed(1)}`;
            paths[k].setAttribute("d", d);
            const len = paths[k].getTotalLength();
            paths[k].style.strokeDasharray = `${len}`;
            paths[k].style.strokeDashoffset = `${len * (1 - Math.min(1, r * 1.6))}`;
          });
        });
      };

      const draw = () => {
        ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
        const j = nearestLoaded(Math.round(seq.frame));
        if (j < 0) return;
        ctx.drawImage(images[j], box.x, box.y, box.w, box.h);
        layoutLabels(j); // labels follow the frame actually on screen
      };

      for (let i = 0; i < FRAMES; i++) {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => alive && draw();
        img.src = SRC(i);
        images.push(img);
      }
      fetch("/anatomy/anchors.json")
        .then((r) => r.json())
        .then((a: Anchors) => {
          anchors = a;
          if (alive) draw();
        })
        .catch(() => {});

      resize();
      window.addEventListener("resize", resize);
      document.fonts?.ready.then(() => {
        if (!alive) return;
        resize();
        ScrollTrigger.refresh();
      });
      const cleanup = () => {
        alive = false;
        window.removeEventListener("resize", resize);
      };

      if (prefersReducedMotion()) {
        seq.frame = FRAMES - 1;
        reveal.forEach((r) => (r.v = 1));
        gsap.set(".anatomy-head", { autoAlpha: 0 });
        draw();
        return cleanup;
      }

      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "+=380%",
          pin: ".anatomy-pin",
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });

      // the Blender animation has its own easing baked in, so scrub it linearly
      tl.addLabel("explode")
        .to(".anatomy-head", { autoAlpha: 0, y: -30, duration: 0.6 }, "explode")
        .to(seq, { frame: FRAMES - 1, duration: 3.4, ease: "none", onUpdate: draw }, "explode")
        .addLabel("labels", "explode+=2.3");

      reveal.forEach((r, i) => {
        tl.to(r, { v: 1, duration: 0.6, ease: "power2.out", onUpdate: draw }, `labels+=${i * 0.1}`);
      });

      tl.to(".anatomy-title", { autoAlpha: 0.08, scale: 1.08, duration: 1 }, "labels").to({}, { duration: 0.8 });

      return cleanup;
    },
    { scope: root }
  );

  return (
    <section className="anatomy" ref={root} id="anatomy">
      <div className="anatomy-pin">
        <div className="anatomy-title" aria-hidden>
          Anatomy
        </div>
        <header className="anatomy-head">
          <span className="eyebrow">The calibre VM-01</span>
          <h2>Eleven parts. One heartbeat.</h2>
          <p className="anatomy-hint">Scroll to take it apart ↓</p>
        </header>

        <div className="anatomy-stage">
          <canvas className="anatomy-canvas" role="img" aria-label="Exploded view of the Vellmor watch, rendered in Blender" />

          <svg className="callout-lines" aria-hidden>
            {CALLOUTS.map((c) => (
              <g key={c.part}>
                <path d="M0,0" />
                <circle r="3" style={{ opacity: 0 }} />
              </g>
            ))}
          </svg>

          {CALLOUTS.map((c) => (
            <div key={c.part} className={`callout-text ${c.side}`} style={{ opacity: 0 }}>
              <h4>{c.title}</h4>
              {c.lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
