"use client";

import { useRef } from "react";
import { gsap, SplitText, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { BRAND } from "./watch/parts";

const SPECS: [string, string][] = [
  ["Calibre", "VM-01, automatic, skeletonised"],
  ["Frequency", "28,800 vph (4 Hz)"],
  ["Power reserve", "42 hours"],
  ["Case", "41 mm stainless steel, PVD coated"],
  ["Thickness", "11.8 mm"],
  ["Crystal", "Sapphire, anti-reflective both sides"],
  ["Water resistance", "5 ATM / 50 m"],
  ["Strap", "Italian leather, quick-release spring bars"],
];

export function Specs() {
  const root = useRef<HTMLElement>(null);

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

  return (
    <section className="specs-wrap" ref={root}>
      <div className="specs" id="specs">
        <div className="specs-head">
          <span className="eyebrow">Specifications</span>
          <h2>The details.</h2>
        </div>
        <dl className="spec-list">
          {SPECS.map(([k, v]) => (
            <div className="spec-row" key={k}>
              <span className="spec-rule" />
              <dt>{k}</dt>
              <dd>{v}</dd>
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
