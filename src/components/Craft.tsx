"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";

const STATS = [
  { value: 28800, label: "Vibrations per hour", format: (n: number) => n.toLocaleString("en-US") },
  { value: 42, label: "Hours power reserve", format: (n: number) => String(n) },
  { value: 21, label: "Ruby jewels", format: (n: number) => String(n) },
  { value: 186, label: "Hand-finished parts", format: (n: number) => String(n) },
];

const MARQUEE = ["Hand-assembled", "Skeletonised", "Automatic", "Sapphire", "Limited edition", "Made to be inherited"];

export function Craft() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduce = prefersReducedMotion();

      // Words light up one by one as you scroll through the paragraph
      const split = SplitText.create(".craft-statement", { type: "words" });
      if (!reduce) {
        gsap.fromTo(
          split.words,
          { opacity: 0.12 },
          {
            opacity: 1,
            stagger: 0.1,
            ease: "none",
            scrollTrigger: { trigger: ".craft-statement", start: "top 80%", end: "bottom 45%", scrub: true },
          }
        );
      }

      // Count-up numbers when the stats come into view
      gsap.utils.toArray<HTMLElement>(".stat").forEach((stat, i) => {
        const num = stat.querySelector(".stat-num")!;
        const counter = { v: 0 };
        const { value, format } = STATS[i];
        if (reduce) {
          num.textContent = format(value);
          return;
        }
        gsap
          .timeline({ scrollTrigger: { trigger: stat, start: "top 85%", once: true } })
          .from(stat, { y: 40, autoAlpha: 0, duration: 0.8, ease: "power3.out", delay: i * 0.08 })
          .to(counter, { v: value, duration: 2, ease: "power3.out", onUpdate: () => (num.textContent = format(Math.round(counter.v))) }, "<0.1")
          .from(stat.querySelector(".stat-line"), { scaleX: 0, transformOrigin: "left", duration: 1.2, ease: "power3.inOut" }, "<");
      });

      // Endless marquee; scrolling speeds it up and flips its direction
      if (!reduce) {
        const loop = gsap.to(".marquee-track", { xPercent: -50, duration: 30, ease: "none", repeat: -1 });
        ScrollTrigger.create({
          trigger: ".marquee",
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            const boost = 1 + Math.min(6, Math.abs(self.getVelocity()) / 300);
            gsap.to(loop, {
              timeScale: self.direction * boost,
              duration: 0.3,
              overwrite: true,
              onComplete: () => void gsap.to(loop, { timeScale: self.direction, duration: 1.2, overwrite: true }),
            });
          },
        });
      }
    },
    { scope: root }
  );

  return (
    <section className="craft" id="craft" ref={root}>
      <span className="eyebrow">Craft</span>
      <p className="craft-statement">
        Every Ossature is assembled by a single watchmaker. One hundred and eighty-six parts, bevelled, polished and
        regulated by hand, then left open so you can watch the work keep time.
      </p>

      <div className="stats">
        {STATS.map((s) => (
          <div className="stat" key={s.label}>
            <span className="stat-num">0</span>
            <span className="stat-line" />
            <span className="stat-label">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="marquee" aria-hidden>
        <div className="marquee-track">
          {[...MARQUEE, ...MARQUEE].map((w, i) => (
            <span key={i}>
              {w} <em>◆</em>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
