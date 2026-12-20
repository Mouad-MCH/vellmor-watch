// Small helpers to build SVG path data for watch parts.

const pt = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;

/** A full circle as path data (two arcs), handy for even-odd cut-outs. */
export function circlePath(r: number, cx = 0, cy = 0) {
  return `M${cx + r},${cy} A${r},${r} 0 1 0 ${cx - r},${cy} A${r},${r} 0 1 0 ${cx + r},${cy} Z`;
}

/** Annular sector between radii r1 < r2 and angles a1 < a2 (radians). */
export function sectorPath(r1: number, r2: number, a1: number, a2: number) {
  const large = a2 - a1 > Math.PI ? 1 : 0;
  return `M${pt(r1, a1)} L${pt(r2, a1)} A${r2},${r2} 0 ${large} 1 ${pt(r2, a2)} L${pt(r1, a2)} A${r1},${r1} 0 ${large} 0 ${pt(r1, a1)} Z`;
}

/** Toothed gear with spoked windows and a centre hole. Use fillRule="evenodd". */
export function gearPath(r: number, teeth: number, spokes = 5, toothDepth = Math.max(3, r * 0.09)) {
  const steps = teeth * 4;
  let d = "";
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    // tooth profile: top, top, root, root
    const rr = i % 4 < 2 ? r : r - toothDepth;
    d += (i === 0 ? "M" : "L") + pt(rr, a);
  }
  d += " Z ";

  // spoke windows
  const inner = r * 0.26;
  const outer = r - toothDepth - r * 0.14;
  const gap = 0.32 / Math.max(1, spokes / 5); // spoke width in radians
  for (let s = 0; s < spokes; s++) {
    const a1 = (s / spokes) * Math.PI * 2 + gap / 2;
    const a2 = ((s + 1) / spokes) * Math.PI * 2 - gap / 2;
    d += sectorPath(inner, outer, a1, a2) + " ";
  }
  d += circlePath(r * 0.1);
  return d;
}

/** Knurled / coin edge as many small rectangles around a ring. */
export function knurlPath(rInner: number, rOuter: number, count: number) {
  let d = "";
  const w = (Math.PI * 2) / count / 2.2;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    d += `M${pt(rInner, a - w)} L${pt(rOuter, a - w)} L${pt(rOuter, a + w)} L${pt(rInner, a + w)} Z `;
  }
  return d;
}

export const deg = (d: number) => (d * Math.PI) / 180;
