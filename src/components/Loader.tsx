"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { MODELS } from "@/lib/models";
import { beginPreload, getSeq, reveal } from "@/lib/preload";

/**
 * Opening screen: a watch bezel whose 60 minute ticks light up as the first model loads,
 * a red seconds hand sweeping round, and technical-drawing guide lines across the screen.
 * When the first sequence, its silhouette and the fonts are in (and at least MIN_TIME has passed),
 * the hand stops at 12, the screen opens like an iris from the centre and the hero intro plays.
 */

const MIN_TIME = 1.5; // s
const MAX_TIME = 15; // s: open anyway on a very slow connection
const TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2;
  const long = i % 5 === 0;
  const r1 = 92;
  const r2 = long ? 80 : 86;
  const p = (r: number) => [(100 + Math.sin(a) * r).toFixed(2), (100 - Math.cos(a) * r).toFixed(2)];
  const [x1, y1] = p(r1);
  const [x2, y2] = p(r2);
  return { x1, y1, x2, y2, long };
});

export function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useGSAP(
    () => {
      const el = root.current!;
      const html = document.documentElement;
      html.classList.add("is-loading");
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
      beginPreload();

      const ticks = gsap.utils.toArray<SVGLineElement>(".ld-tick", el);
      const pct = el.querySelector<HTMLElement>(".ld-pct")!;
      const hand = el.querySelector<SVGGElement>(".ld-hand")!;
      const reduced = prefersReducedMotion();

      // what we wait for: the first model's frames + silhouette (90%), the fonts (10%)
      const seq = getSeq(MODELS[0].seq.dir);
      let fonts = false;
      document.fonts?.ready.then(() => (fonts = true));
      if (!document.fonts) fonts = true;
      const target = () => (seq.loaded / seq.total) * 0.9 + (fonts ? 0.1 : 0);

      const t0 = performance.now();
      let shown = 0;
      let lit = -1;
      let leaving = false;
      const render = () => {
        const n = Math.round(shown * 60);
        if (n !== lit) {
          ticks.forEach((t, i) => t.classList.toggle("on", i < n));
          lit = n;
        }
        pct.textContent = String(Math.round(shown * 100)).padStart(3, "0");
      };

      const spin = reduced ? null : gsap.to(hand, { rotation: 360, duration: 3, ease: "none", repeat: -1, svgOrigin: "100 100" });
      const intro = reduced ? null : gsap.from(".ld-ring, .ld-guides > *", { scale: 0.85, autoAlpha: 0, duration: 0.9, ease: "back.out(1.6)", stagger: 0.04 });

      const tick = () => {
        const elapsed = (performance.now() - t0) / 1000;
        const timeCap = Math.min(1, elapsed / MIN_TIME);
        const goal = elapsed > MAX_TIME ? 1 : Math.min(target(), timeCap);
        shown += (goal - shown) * 0.12;
        if (goal >= 1 && shown > 0.995) shown = 1;
        render();
        if (shown === 1 && !leaving) {
          leaving = true;
          gsap.ticker.remove(tick);
          leave();
        }
      };
      gsap.ticker.add(tick);

      const done = () => {
        html.classList.remove("is-loading");
        reveal();
        setGone(true);
      };

      const leave = () => {
        if (reduced) {
          gsap.to(el, { autoAlpha: 0, duration: 0.6, onComplete: done });
          return;
        }
        // the hand finishes its turn and stops at 12, then the iris opens from the centre
        const rot = Number(gsap.getProperty(hand, "rotation")) % 360;
        spin?.kill();
        gsap
          .timeline({ onComplete: done })
          .fromTo(hand, { rotation: rot }, { rotation: 360, duration: 0.25 + ((360 - rot) / 360) * 0.6, ease: "power2.out", svgOrigin: "100 100" })
          .addLabel("open", "+=0.15")
          .to(el, { "--iris": "150vmax", duration: 1.3, ease: "power3.inOut" }, "open")
          .to(".ld-ring", { scale: 1.6, autoAlpha: 0, duration: 1.1, ease: "power2.in" }, "open")
          .to(".ld-guides, .ld-foot", { autoAlpha: 0, duration: 0.6 }, "open")
          // start the hero intro while the iris is still opening
          .add(() => reveal(), "open+=0.5");
      };

      return () => {
        gsap.ticker.remove(tick);
        intro?.kill();
        html.classList.remove("is-loading");
      };
    },
    { scope: root }
  );

  if (gone) return null;

  return (
    <div className="loader" ref={root} role="progressbar" aria-label="Loading Vellmor" aria-valuemin={0} aria-valuemax={100}>
      <div className="ld-frame">
        {/* technical-drawing guides: lines through the edges of the ring, dots where they cross */}
        <div className="ld-guides" aria-hidden>
          <span className="ld-h ld-top" />
          <span className="ld-h ld-bottom" />
          <span className="ld-v ld-left" />
          <span className="ld-v ld-right" />
          <span className="ld-h ld-mid" />
          <span className="ld-v ld-cen" />
          <i className="ld-dot" style={{ left: 0, top: 0 }} />
          <i className="ld-dot" style={{ left: "100%", top: 0 }} />
          <i className="ld-dot" style={{ left: 0, top: "100%" }} />
          <i className="ld-dot" style={{ left: "100%", top: "100%" }} />
          <i className="ld-dot" style={{ left: "50%", top: 0 }} />
          <i className="ld-dot" style={{ left: "50%", top: "100%" }} />
          <i className="ld-dot" style={{ left: 0, top: "50%" }} />
          <i className="ld-dot" style={{ left: "100%", top: "50%" }} />
        </div>

        <svg className="ld-ring" viewBox="0 0 200 200" aria-hidden>
          <circle className="ld-outer" cx="100" cy="100" r="97" />
          <circle className="ld-inner" cx="100" cy="100" r="70" />
          {TICKS.map((t, i) => (
            <line key={i} className={`ld-tick${t.long ? " long" : ""}`} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} />
          ))}
          <g className="ld-hand">
            <line x1="100" y1="114" x2="100" y2="16" />
            <circle cx="100" cy="100" r="3.2" />
          </g>
        </svg>
      </div>

      <div className="ld-foot">
        <span className="ld-brand">VELLMOR</span>
        <span className="ld-cap">Haute horlogerie · Est. 2026</span>
        <span className="ld-pct">000</span>
      </div>
    </div>
  );
}
