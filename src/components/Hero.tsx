"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { startMechanism } from "@/lib/mechanism";
import { formatPrice, MODELS } from "@/lib/models";
import { Watch } from "./watch/Watch";

type Props = { index: number; onSelect: (i: number) => void };

export function Hero({ index, onSelect }: Props) {
  const root = useRef<HTMLElement>(null);
  const model = MODELS[index];
  const first = useRef(true);

  // 1) Intro timeline (runs once) + mouse tilt + scroll parallax
  const { contextSafe } = useGSAP(
    () => {
      const el = root.current!;
      startMechanism(el.querySelector(".hero-watch")!, { introSpin: true, delay: 0.6 });
      if (prefersReducedMotion()) return;

      const title = SplitText.create(".hero-title", { type: "chars", mask: "chars" });

      gsap
        .timeline({ defaults: { ease: "power3.out", duration: 0.9 } })
        .from(".hero-glow", { scale: 0.4, autoAlpha: 0, duration: 1.8, ease: "power2.out" }, 0)
        .from(".hero-watch-inner", { yPercent: 18, scale: 0.82, rotation: -18, autoAlpha: 0, duration: 1.8, ease: "expo.out" }, 0.2)
        .from(title.chars, { yPercent: 110, stagger: 0.05, duration: 1 }, 0.5)
        .from(".hero-left .reveal", { y: 24, autoAlpha: 0, stagger: 0.1 }, 0.7)
        .from(".hero-right > *", { x: 20, autoAlpha: 0, stagger: 0.1 }, 0.9)
        .from(".hero-bottom > *", { y: 20, autoAlpha: 0, stagger: 0.1 }, 1)
        .from(".tick", { scaleY: 0, transformOrigin: "bottom", stagger: 0.015, duration: 0.4 }, 1.1);

      // tilt the watch towards the pointer (quickTo = fast repeated updates)
      const watch = el.querySelector(".hero-watch-tilt");
      const rx = gsap.quickTo(watch, "rotationX", { duration: 0.8, ease: "power3.out" });
      const ry = gsap.quickTo(watch, "rotationY", { duration: 0.8, ease: "power3.out" });
      const onMove = (e: PointerEvent) => {
        ry(((e.clientX / window.innerWidth) - 0.5) * 22);
        rx(-((e.clientY / window.innerHeight) - 0.5) * 16);
      };
      window.addEventListener("pointermove", onMove);

      // scroll away: watch drifts up and shrinks, text fades
      gsap.timeline({ scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } })
        .to(".hero-watch", { yPercent: -18, scale: 0.85, ease: "none" }, 0)
        .to(".hero-left, .hero-right, .hero-bottom", { autoAlpha: 0, y: -60, ease: "none" }, 0);

      return () => window.removeEventListener("pointermove", onMove);
    },
    { scope: root }
  );

  // 2) When the model changes: re-split the new title and bring it in
  useGSAP(
    () => {
      if (first.current) {
        first.current = false;
        return;
      }
      if (prefersReducedMotion()) return;
      const title = SplitText.create(".hero-title", { type: "chars", mask: "chars" });
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(title.chars, { yPercent: 110, stagger: 0.035, duration: 0.7 })
        .from(".hero-variant, .hero-price, .hero-code", { y: 16, autoAlpha: 0, stagger: 0.06, duration: 0.5 }, 0.1)
        .fromTo(".hero-watch-inner", { rotation: -25, scale: 0.94 }, { rotation: 0, scale: 1, duration: 1.4, ease: "elastic.out(1, 0.6)" }, 0);
    },
    { scope: root, dependencies: [index], revertOnUpdate: true }
  );

  const go = contextSafe((i: number) => {
    if (i === index) return;
    if (prefersReducedMotion()) return onSelect(i);
    gsap.to(root.current!.querySelectorAll(".hero-title, .hero-variant, .hero-price, .hero-code"), {
      y: -14,
      autoAlpha: 0,
      duration: 0.25,
      stagger: 0.03,
      onComplete: () => {
        gsap.set(root.current!.querySelectorAll(".hero-title, .hero-variant, .hero-price, .hero-code"), { clearProps: "all" });
        onSelect(i);
      },
    });
  });

  const prev = (index - 1 + MODELS.length) % MODELS.length;
  const next = (index + 1) % MODELS.length;

  return (
    <section className="hero" ref={root} id="top">
      <div className="hero-glow" aria-hidden />

      <div className="hero-left">
        <span className="pill reveal">
          Limited to <b>{model.pieces}</b> pieces
        </span>
        <div className="reveal">
          <p className="hero-code">{model.code}</p>
          <h1 className="hero-title" key={`t-${model.id}`}>
            {model.name}
          </h1>
          <p className="hero-variant">{model.variant}</p>
        </div>
        <p className="hero-price reveal">{formatPrice(model.price)}</p>
        <a className="btn-primary reveal" href="#collection">
          Buy now
        </a>
      </div>

      <div className="hero-watch">
        <div className="hero-watch-tilt">
          <div className="hero-watch-inner">
            <Watch className="watch-svg" />
          </div>
        </div>
      </div>

      <div className="hero-right">
        <span className="available">● Available</span>
        <button className="icon-btn" aria-label="Add to wishlist">♡</button>
        <button className="icon-btn" aria-label="Share">↗</button>
      </div>

      <div className="hero-bottom">
        <button className="model-nav" onClick={() => go(prev)}>
          ← {MODELS[prev].variant}
        </button>
        <div className="ticks" role="tablist" aria-label="Choose a model">
          {MODELS.map((m, i) => (
            <button key={m.id} role="tab" aria-selected={i === index} className={`tick-group ${i === index ? "active" : ""}`} onClick={() => go(i)}>
              <span className="tick-num">0{i + 1}</span>
              {Array.from({ length: 5 }, (_, j) => (
                <span key={j} className="tick" />
              ))}
            </button>
          ))}
        </div>
        <button className="model-nav" onClick={() => go(next)}>
          {MODELS[next].variant} →
        </button>
      </div>
    </section>
  );
}
