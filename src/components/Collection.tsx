"use client";

import { CSSProperties, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { formatPrice, MODELS } from "@/lib/models";

type Props = { index: number; onSelect: (i: number) => void };

export function Collection({ index, onSelect }: Props) {
  const root = useRef<HTMLElement>(null);

  const { contextSafe } = useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      gsap.from(".collection-head > *", {
        y: 40,
        autoAlpha: 0,
        stagger: 0.1,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: { trigger: ".collection-head", start: "top 80%" },
      });

      // Cards that enter together animate together
      gsap.set(".card", { autoAlpha: 0, y: 80 });
      ScrollTrigger.batch(".card", {
        start: "top 85%",
        onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, stagger: 0.12, duration: 1, ease: "power3.out", overwrite: true }),
        onLeaveBack: (els) => gsap.to(els, { autoAlpha: 0, y: 80, duration: 0.4, overwrite: true }),
      });
    },
    { scope: root }
  );

  // Hover: the watch lifts and turns towards the pointer
  const onMove = contextSafe((e: React.PointerEvent<HTMLElement>) => {
    const card = e.currentTarget;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(card.querySelector(".card-watch"), { rotationY: x * 26, rotationX: -y * 20, y: -10, scale: 1.04, duration: 0.6, ease: "power3.out" });
    gsap.to(card.querySelector(".card-shine"), { x: x * 120, y: y * 120, autoAlpha: 1, duration: 0.6 });
  });
  const onLeave = contextSafe((e: React.PointerEvent<HTMLElement>) => {
    const card = e.currentTarget;
    gsap.to(card.querySelector(".card-watch"), { rotationY: 0, rotationX: 0, y: 0, scale: 1, duration: 1, ease: "elastic.out(1, 0.5)" });
    gsap.to(card.querySelector(".card-shine"), { autoAlpha: 0, duration: 0.6 });
  });

  const choose = (i: number) => {
    onSelect(i);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <section className="collection" id="collection" ref={root}>
      <div className="collection-head">
        <span className="eyebrow">Collection</span>
        <h2>Seven watches. One obsession.</h2>
        <p>Pick a model to see it open up at the top of the page: four Ossature chronographs, a Classique dress watch and two Lunaire.</p>
      </div>

      <div className="cards">
        {MODELS.map((m, i) => (
          <article
            key={m.id}
            className={`card ${i === index ? "selected" : ""}`}
            style={m.vars as CSSProperties}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
          >
            <div className="card-shine" aria-hidden />
            <div className="card-watch">
              {/* eslint-disable-next-line @next/next/no-img-element -- local photo, sized by CSS */}
              <img className="card-photo" src={`/watch/photos/${m.id}.webp`} alt={`${m.name} ${m.variant}`} loading="lazy" />
            </div>
            <div className="card-info">
              <div>
                <p className="card-code">{m.code}</p>
                <h3>{m.variant}</h3>
                <p className="card-meta">{m.pieces} pieces · {m.size}</p>
              </div>
              <div className="card-buy">
                <span>{formatPrice(m.price)}</span>
                <button onClick={() => choose(i)}>{i === index ? "Selected" : "View"}</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
