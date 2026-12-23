"use client";

import { useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { MODELS } from "@/lib/models";
import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Craft } from "@/components/Craft";
import { Collection } from "@/components/Collection";
import { Specs } from "@/components/Specs";
import { Loader } from "@/components/Loader";

export default function Home() {
  const [index, setIndex] = useState(0);

  // The selected model's colours live in CSS variables on <html>.
  // Tweening them recolours every watch on the page at once.
  useGSAP(
    () => {
      gsap.to(document.documentElement, {
        ...MODELS[index].vars,
        duration: prefersReducedMotion() ? 0 : 1.1,
        ease: "power2.inOut",
      });
    },
    { dependencies: [index] }
  );

  return (
    <main>
      <Loader />
      <Nav />
      <Hero index={index} onSelect={setIndex} />
      <Craft />
      <Collection index={index} onSelect={setIndex} />
      <Specs index={index} />
    </main>
  );
}
