"use client";

import { ReactNode, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { startMechanism } from "@/lib/mechanism";
import { Bezel, Bridge, CaseTop, Caseback, Crown, Crystal, Defs, Dial, Gears, Hands, Plate, Rotor } from "./watch/parts";

const K = 0.42; // vertical squash: how steeply we look down at each part

type Side = "metal" | "steel" | "dial" | "glass" | null;

type LayerDef = {
  id: string;
  side: Side;
  sideR: number;
  depth: number;
  assembled: number; // y offset (svg units) when the watch is put together
  render: (p: string) => ReactNode;
};

const LAYERS: LayerDef[] = [
  { id: "crystal", side: "glass", sideR: 150, depth: 6, assembled: -24, render: (p) => <Crystal p={p} /> },
  { id: "bezel", side: "metal", sideR: 176, depth: 12, assembled: -18, render: (p) => <Bezel p={p} /> },
  { id: "dial", side: "dial", sideR: 148, depth: 4, assembled: -8, render: (p) => (<><Dial p={p} /><Hands p={p} /></>) },
  { id: "bridge", side: "metal", sideR: 140, depth: 8, assembled: -2, render: (p) => <Bridge p={p} /> },
  { id: "gears", side: null, sideR: 0, depth: 0, assembled: 2, render: (p) => <Gears p={p} thickness={14} /> },
  { id: "plate", side: "steel", sideR: 142, depth: 10, assembled: 8, render: (p) => <Plate p={p} /> },
  { id: "case", side: "metal", sideR: 176, depth: 46, assembled: -12, render: (p) => <CaseTop p={p} lugs /> },
  { id: "rotor", side: null, sideR: 0, depth: 0, assembled: 34, render: (p) => <Rotor p={p} /> },
  { id: "caseback", side: "steel", sideR: 170, depth: 14, assembled: 42, render: (p) => <Caseback p={p} /> },
];

type Callout = { layer: number; side: "left" | "right"; shift?: number; title: string; lines: string[] };

const CALLOUTS: Callout[] = [
  { layer: 0, side: "left", title: "Sapphire crystal", lines: ["Scratch resistant", "Anti-reflective coating"] },
  { layer: 1, side: "right", title: "Bezel", lines: ["316L stainless steel", "Coin-edge knurling"] },
  { layer: 2, side: "left", title: "Dial", lines: ["Sunburst finish", "Applied indexes"] },
  { layer: 3, side: "right", title: "Skeleton bridge", lines: ["Open-worked by hand", "Bevelled edges"] },
  { layer: 4, side: "left", title: "Gear train", lines: ["21 jewels", "28,800 vibrations / hour"] },
  { layer: 5, side: "right", title: "Main plate", lines: ["Perlage finish", "Free-sprung balance"] },
  { layer: 6, side: "left", title: "Case", lines: ["41 mm, PVD coated", "Satin & polished"] },
  { layer: 6, side: "right", shift: 0.45, title: "Crown", lines: ["Signed, screw-down", "Sets time & winds"] },
  { layer: 7, side: "right", shift: 0.2, title: "Rotor", lines: ["Bi-directional winding", "42 h power reserve"] },
  { layer: 8, side: "left", title: "Caseback", lines: ["Sapphire window", "Water resistant 5 ATM"] },
];

const SIDE_FILL: Record<Exclude<Side, null>, (p: string) => string> = {
  metal: (p) => `url(#${p}-metalSide)`,
  steel: (p) => `url(#${p}-steelSide)`,
  dial: () => "var(--m3)",
  glass: () => "rgba(255,255,255,0.16)",
};

function Layer({ def, p }: { def: LayerDef; p: string }) {
  const { side, sideR: R, depth } = def;
  const ry = R * K;
  return (
    <svg className="layer-svg" viewBox={`-230 ${-230 * K} 460 ${460 * K + depth}`} overflow="visible" aria-hidden>
      <Defs p={p} />
      {side && (
        <path
          d={`M${-R},0 A${R},${ry} 0 0 0 ${R},0 L${R},${depth} A${R},${ry} 0 0 1 ${-R},${depth} Z`}
          fill={SIDE_FILL[side](p)}
        />
      )}
      <g transform={`scale(1,${K})`}>{def.render(p)}</g>
    </svg>
  );
}

export function Anatomy() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      startMechanism(el);

      const layers = gsap.utils.toArray<HTMLElement>(".layer", el);
      const callouts = gsap.utils.toArray<HTMLElement>(".callout", el);
      const crown = el.querySelector(".crown-part");

      // All measurements are functions so they recalculate on resize (invalidateOnRefresh)
      const layerW = () => el.querySelector<HTMLElement>(".layer")!.offsetWidth;
      const spacing = () => Math.min((window.innerHeight * 0.8) / (LAYERS.length - 1), layerW() * 0.4);
      const explodedY = (i: number) => (i - (LAYERS.length - 1) / 2) * spacing() + window.innerHeight * 0.035;
      const assembledY = (i: number) => LAYERS[i].assembled * (layerW() / 460);
      const caseIndex = LAYERS.findIndex((l) => l.id === "case");

      gsap.set(layers, { xPercent: -50, yPercent: -50, y: (i) => assembledY(i) });
      gsap.set(crown, { yPercent: -50, x: () => layerW() * 0.36, y: () => assembledY(caseIndex) + layerW() * 0.04 });
      gsap.set(callouts, { yPercent: -50, y: (i) => explodedY(CALLOUTS[i].layer) + (CALLOUTS[i].shift ?? 0) * spacing() });
      gsap.set(".callout-line", { scaleX: 0 });
      gsap.set(".callout-text", { autoAlpha: 0 });

      if (prefersReducedMotion()) {
        gsap.set(layers, { y: (i) => explodedY(i) });
        gsap.set(crown, { x: () => layerW() * 0.6, y: () => explodedY(caseIndex) });
        gsap.set(".callout-line", { scaleX: 1 });
        gsap.set(".callout-text", { autoAlpha: 1 });
        return;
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

      tl.addLabel("explode")
        .to(".anatomy-head", { autoAlpha: 0, y: -30, duration: 0.6 }, "explode")
        .to(layers, { y: (i) => explodedY(i), duration: 2.4, stagger: { each: 0.05, from: "center" } }, "explode")
        .to(crown, { x: () => layerW() * 0.62, y: () => explodedY(caseIndex) + spacing() * 0.12, duration: 2.4 }, "explode")
        .addLabel("labels", "explode+=1.6");

      CALLOUTS.forEach((c, i) => {
        const at = `labels+=${i * 0.22}`;
        tl.to(callouts[i].querySelector(".callout-line"), { scaleX: 1, duration: 0.5, ease: "power3.out" }, at)
          .fromTo(
            callouts[i].querySelector(".callout-text"),
            { autoAlpha: 0, x: c.side === "left" ? -24 : 24 },
            { autoAlpha: 1, x: 0, duration: 0.5, ease: "power3.out" },
            `${at}+=0.15`
          );
      });

      tl.to(".anatomy-title", { autoAlpha: 0.08, scale: 1.08, duration: 1 }, "labels")
        .to({}, { duration: 0.8 }); // short hold at the end before unpinning

      // keep the layout right after fonts load
      document.fonts?.ready.then(() => ScrollTrigger.refresh());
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
          <h2>Ten parts. One heartbeat.</h2>
          <p className="anatomy-hint">Scroll to take it apart ↓</p>
        </header>

        <div className="anatomy-stage">
          {LAYERS.map((def, i) => (
            <div key={def.id} className={`layer layer-${def.id}`} style={{ zIndex: 40 - i }}>
              <Layer def={def} p={`an${i}`} />
            </div>
          ))}

          <div className="crown-part" style={{ zIndex: 41 }}>
            <svg viewBox="0 -24 54 48" aria-hidden>
              <Defs p="ancr" />
              <Crown p="ancr" />
            </svg>
          </div>

          {CALLOUTS.map((c) => (
            <div key={c.title} className={`callout ${c.side}`}>
              <div className="callout-text">
                <h4>{c.title}</h4>
                {c.lines.map((l) => (
                  <p key={l}>{l}</p>
                ))}
              </div>
              <div className="callout-line">
                <span className="dot" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
