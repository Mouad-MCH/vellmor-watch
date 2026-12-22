"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { BRAND } from "./watch/parts";

export function Nav() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(".nav > *", { y: -24, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: "power3.out", delay: 0.3 });

      // hide the nav when scrolling down, show it when scrolling up
      const show = gsap.from(root.current, { yPercent: -110, paused: true, duration: 0.35, ease: "power2.out" }).progress(1);
      let lastY = 0;
      const onScroll = () => {
        const y = window.scrollY;
        if (y > lastY && y > 120) show.reverse();
        else show.play();
        root.current?.classList.toggle("scrolled", y > 40);
        lastY = y;
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => window.removeEventListener("scroll", onScroll);
    },
    { scope: root }
  );

  return (
    <nav className="nav" ref={root}>
      <a href="#top" className="logo">
        {BRAND}
      </a>
      <div className="nav-actions">
        <ul className="nav-links">
          <li><a href="#top">Anatomy</a></li>
          <li><a href="#craft">Craft</a></li>
          <li><a href="#collection">Collection</a></li>
          <li><a href="#specs">Specs</a></li>
        </ul>
        <button className="icon-btn" aria-label="Bag">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
            <path d="M6 8h12l-1 12H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          <span className="badge">0</span>
        </button>
      </div>
    </nav>
  );
}
