"use client";

import { gsap, prefersReducedMotion } from "./gsap";

/** Angles (degrees) for the hands at the current local time. */
export function timeAngles(now = new Date()) {
  const s = now.getSeconds() + now.getMilliseconds() / 1000;
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  return { hour: h * 30, minute: m * 6, second: s * 6 };
}

/**
 * Brings a watch to life: gears turn, the balance wheel swings, the rotor spins
 * and the hands show the real time with a sweeping seconds hand.
 * Call it inside useGSAP() so everything is reverted on unmount.
 */
export function startMechanism(root: Element, { introSpin = false, delay = 0 } = {}) {
  const q = gsap.utils.selector(root);
  const reduce = prefersReducedMotion();
  const t = timeAngles();
  const center = { transformOrigin: "50% 50%" };

  const hands: [string, number, number][] = [
    [".hand-hour", t.hour, 43200],
    [".hand-minute", t.minute, 3600],
    [".hand-second", t.second, 60],
  ];

  const startRunning = () => {
    const now = timeAngles();
    const latest = { ".hand-hour": now.hour, ".hand-minute": now.minute, ".hand-second": now.second } as Record<string, number>;
    hands.forEach(([sel, , period]) => {
      const start = latest[sel];
      gsap.fromTo(q(sel), { rotation: start, ...center }, { rotation: start + 360, duration: period, ease: "none", repeat: -1 });
    });
  };

  if (reduce) {
    hands.forEach(([sel, angle]) => gsap.set(q(sel), { rotation: angle, ...center }));
    return;
  }

  if (introSpin) {
    // hands sweep round once and land on the current time, then keep running
    const tl = gsap.timeline({ delay, onComplete: startRunning });
    hands.forEach(([sel, angle], i) => {
      tl.fromTo(q(sel), { rotation: angle - 360 - i * 90, ...center }, { rotation: angle, duration: 2.2, ease: "power3.inOut" }, 0);
    });
  } else {
    startRunning();
  }

  q("[data-spin]").forEach((el) => {
    const speed = Number((el as HTMLElement).dataset.spin);
    gsap.to(el, { rotation: 360 * Math.sign(speed), duration: 28 / Math.abs(speed), ease: "none", repeat: -1, ...center });
  });
  gsap.fromTo(q(".balance"), { rotation: -120, ...center }, { rotation: 120, duration: 0.22, ease: "sine.inOut", yoyo: true, repeat: -1 });
  gsap.to(q(".rotor"), { rotation: 360, duration: 16, ease: "none", repeat: -1, ...center });
}
