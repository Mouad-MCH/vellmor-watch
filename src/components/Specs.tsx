"use client";

import { useRef } from "react";
import { gsap, SplitText, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { BRAND } from "./watch/parts";
import { MODELS } from "@/lib/models";

export function Specs({ index }: { index: number }) {
  const root = useRef<HTMLElement>(null);
  const model = MODELS[index];
  const shown = useRef(index);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      gsap.set(".spec-row", { autoAlpha: 0, y: 24 });
      gsap.set(".spec-rule", { scaleX: 0, transformOrigin: "left" });
      ScrollTrigger.batch(".spec-row", {
        start: "top 90%",
        onEnter: (rows) =>
          gsap
            .timeline()
            .to(rows.map((r) => r.querySelector(".spec-rule")), { scaleX: 1, duration: 0.9, stagger: 0.08, ease: "power3.inOut" })
            .to(rows, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.6, ease: "power3.out" }, 0.15),
      });

      // Giant footer word: letters rise as the footer scrolls in
      const split = SplitText.create(".footer-word", { type: "chars", mask: "chars" });
      gsap.from(split.chars, {
        yPercent: 100,
        stagger: 0.06,
        ease: "power3.out",
        scrollTrigger: { trigger: ".footer", start: "top 85%", end: "bottom bottom", scrub: 1 },
      });
    },
    { scope: root }
  );

  // The model changed: the values roll over (only once the rows have scrolled in)
  useGSAP(
    () => {
      if (shown.current === index) return; // first mount (and StrictMode re-runs)
      shown.current = index;
      if (prefersReducedMotion()) return;
      gsap.from(".spec-row dd, .specs-model", { yPercent: 60, autoAlpha: 0, stagger: 0.04, duration: 0.6, ease: "power3.out" });
    },
    { scope: root, dependencies: [index] }
  );

  return (
    <section className="specs-wrap" ref={root}>
      <div className="specs" id="specs">
        <div className="specs-head">
          <span className="eyebrow">Specifications</span>
          <h2>The details.</h2>
          <p className="specs-model" key={model.id}>
            {model.variant.startsWith(model.name) ? model.variant : `${model.name} ${model.variant}`} · {model.code}
          </p>
        </div>
        <dl className="spec-list">
          {model.specs.map(([k, v], i) => (
            <div className="spec-row" key={i}>
              <span className="spec-rule" />
              <dt>{k}</dt>
              <dd key={model.id + k}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <footer className="footer">
        <div className="footer-cols">
          <p>Fictional brand, built as a GSAP + Next.js demo.</p>
          <a href="#top">Back to top ↑</a>
        </div>
        <div className="footer-word" aria-label={BRAND}>
          {BRAND}
        </div>
      </footer>
    </section>
  );
}
