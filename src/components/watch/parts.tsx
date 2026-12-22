// Every watch part is drawn top-down, centred on (0,0), in the same units,
// so the parts line up when stacked (assembled) or spread apart (exploded).
// Colours come from CSS variables (--m1..--m3 metal, --d1/--d2 dial, --accent),
// so one GSAP tween on those variables recolours every watch on the page.

import { circlePath, deg, gearPath, knurlPath, sectorPath } from "@/lib/geometry";

export const BRAND = "VELLMOR";

/** Round to 2 decimals: Math.cos/sin can differ in the last digit between Node and the browser,
 *  which breaks hydration when raw floats end up in SVG attributes. */
const rd = (n: number) => Math.round(n * 100) / 100;
export const CASE_R = 176;

type P = { p: string };

export function Defs({ p }: P) {
  const s = (v: string) => ({ stopColor: v });
  return (
    <defs>
      <linearGradient id={`${p}-metal`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style={s("var(--m1)")} />
        <stop offset="0.38" style={s("var(--m2)")} />
        <stop offset="0.52" style={s("var(--m3)")} />
        <stop offset="0.7" style={s("var(--m1)")} />
        <stop offset="1" style={s("var(--m2)")} />
      </linearGradient>
      <linearGradient id={`${p}-metalSide`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" style={s("var(--m3)")} />
        <stop offset="0.28" style={s("var(--m1)")} />
        <stop offset="0.5" style={s("var(--m2)")} />
        <stop offset="0.8" style={s("var(--m3)")} />
        <stop offset="1" stopColor="#1a1410" />
      </linearGradient>
      <linearGradient id={`${p}-steel`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f5f6f8" />
        <stop offset="0.4" stopColor="#b6bac2" />
        <stop offset="0.55" stopColor="#7d828c" />
        <stop offset="0.75" stopColor="#e4e6ea" />
        <stop offset="1" stopColor="#9a9ea7" />
      </linearGradient>
      <linearGradient id={`${p}-steelSide`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5d616a" />
        <stop offset="0.3" stopColor="#e9ebee" />
        <stop offset="0.55" stopColor="#a4a8b0" />
        <stop offset="1" stopColor="#2b2d33" />
      </linearGradient>
      <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fbe7a6" />
        <stop offset="0.45" stopColor="#d1a54c" />
        <stop offset="0.6" stopColor="#8e6a22" />
        <stop offset="1" stopColor="#e9c770" />
      </linearGradient>
      <radialGradient id={`${p}-dial`} cx="0.45" cy="0.4" r="0.7">
        <stop offset="0" style={s("var(--d1)")} />
        <stop offset="1" style={s("var(--d2)")} />
      </radialGradient>
      <radialGradient id={`${p}-floor`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#3a3d44" />
        <stop offset="1" stopColor="#101114" />
      </radialGradient>
      <linearGradient id={`${p}-glass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
        <stop offset="0.45" stopColor="#fff" stopOpacity="0.04" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.14" />
      </linearGradient>
      <linearGradient id={`${p}-leather`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#2b1a12" />
        <stop offset="0.3" stopColor="#5a3826" />
        <stop offset="0.7" stopColor="#4a2d1e" />
        <stop offset="1" stopColor="#24150e" />
      </linearGradient>
      <radialGradient id={`${p}-perl`} cx="0.35" cy="0.35" r="0.6">
        <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <pattern id={`${p}-perlage`} width="22" height="22" patternUnits="userSpaceOnUse">
        <circle cx="11" cy="11" r="10" fill={`url(#${p}-perl)`} stroke="#000" strokeOpacity="0.12" strokeWidth="0.6" />
      </pattern>
    </defs>
  );
}

/* ------------------------------------------------------------------ */

export function Strap({ p, side }: P & { side: "top" | "bottom" }) {
  const dir = side === "top" ? -1 : 1;
  const y0 = 150 * dir;
  const y1 = 360 * dir;
  return (
    <g>
      <path
        d={`M-74,${y0} L-68,${y1} Q0,${y1 + 14 * dir} 68,${y1} L74,${y0} Z`}
        fill={`url(#${p}-leather)`}
      />
      <path
        d={`M-62,${y0 + 30 * dir} L-57,${y1 - 6 * dir} M62,${y0 + 30 * dir} L57,${y1 - 6 * dir}`}
        stroke="#c9a27a"
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeDasharray="7 6"
      />
    </g>
  );
}

export function Lugs({ p }: P) {
  const lug = (sx: number, sy: number) => (
    <path
      key={`${sx}${sy}`}
      d={`M${sx * 72},${sy * 120} L${sx * 76},${sy * 214} Q${sx * 86},${sy * 226} ${sx * 98},${sy * 212} L${sx * 104},${sy * 118} Z`}
      fill={`url(#${p}-metal)`}
    />
  );
  return <g>{[lug(1, 1), lug(-1, 1), lug(1, -1), lug(-1, -1)]}</g>;
}

export function Crown({ p }: P) {
  return (
    <g>
      <rect x="0" y="-5" width="18" height="10" fill={`url(#${p}-steel)`} />
      <rect x="16" y="-20" width="30" height="40" rx="6" fill={`url(#${p}-metal)`} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={19 + i * 3} y="-20" width="1.4" height="40" fill="#000" opacity="0.25" />
      ))}
      <rect x="44" y="-16" width="5" height="32" rx="2" fill={`url(#${p}-metal)`} />
    </g>
  );
}

export function CaseTop({ p, lugs = false }: P & { lugs?: boolean }) {
  return (
    <g>
      {lugs && <Lugs p={p} />}
      <circle r="150" fill={`url(#${p}-floor)`} />
      <path d={circlePath(CASE_R) + circlePath(150)} fillRule="evenodd" fill={`url(#${p}-metal)`} />
      <circle r="163" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="1" />
    </g>
  );
}

export function Bezel({ p }: P) {
  return (
    <g>
      <path d={circlePath(170) + circlePath(150)} fillRule="evenodd" fill={`url(#${p}-metal)`} />
      <path d={knurlPath(166, 176, 96)} fill={`url(#${p}-metal)`} stroke="#000" strokeOpacity="0.25" strokeWidth="0.6" />
      <circle r="152" fill="none" stroke="var(--m3)" strokeWidth="2" />
    </g>
  );
}

export function Dial({ p }: P) {
  const rays = Array.from({ length: 96 }, (_, i) => deg(i * 3.75));
  return (
    <g>
      <path d={circlePath(148) + circlePath(72)} fillRule="evenodd" fill={`url(#${p}-dial)`} />
      {/* sunburst */}
      <g stroke="#fff" strokeWidth="1">
        {rays.map((a, i) => (
          <line key={i} x1={rd(Math.cos(a) * 74)} y1={rd(Math.sin(a) * 74)} x2={rd(Math.cos(a) * 147)} y2={rd(Math.sin(a) * 147)} strokeOpacity={i % 2 ? 0.035 : 0.07} />
        ))}
      </g>
      {/* minute track */}
      <g stroke="#fff" strokeOpacity="0.45">
        {Array.from({ length: 60 }, (_, i) => {
          const a = deg(i * 6);
          return <line key={i} x1={rd(Math.cos(a) * 140)} y1={rd(Math.sin(a) * 140)} x2={rd(Math.cos(a) * 146)} y2={rd(Math.sin(a) * 146)} strokeWidth={i % 5 ? 0.8 : 1.6} />;
        })}
      </g>
      {/* applied indexes */}
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 30})`}>
          {i === 0 ? (
            <>
              <rect x="-9" y="-136" width="6" height="26" rx="1.5" fill={`url(#${p}-metal)`} />
              <rect x="3" y="-136" width="6" height="26" rx="1.5" fill={`url(#${p}-metal)`} />
            </>
          ) : (
            <rect x="-3.5" y="-136" width="7" height="24" rx="1.5" fill={`url(#${p}-metal)`} />
          )}
        </g>
      ))}
      <circle r="72" fill="none" stroke={`url(#${p}-metal)`} strokeWidth="5" />
      <text y="-92" textAnchor="middle" fontSize="15" letterSpacing="5" fill="var(--m1)" style={{ fontFamily: "var(--font-serif)" }}>
        {BRAND}
      </text>
      <text y="104" textAnchor="middle" fontSize="7.5" letterSpacing="3" fill="#fff" fillOpacity="0.6" style={{ fontFamily: "var(--font-sans)" }}>
        AUTOMATIC
      </text>
    </g>
  );
}

/** Hands point up (12 o'clock). Each group has an invisible circle so its centre is the pivot. */
export function Hands({ p }: P) {
  return (
    <g>
      <g className="hand-hour">
        <circle r="96" fill="none" />
        <path d="M-7,20 L-5,-58 L0,-86 L5,-58 L7,20 Z" fill={`url(#${p}-metal)`} />
        <rect x="-2" y="-64" width="4" height="40" rx="2" fill="#fff" opacity="0.85" />
      </g>
      <g className="hand-minute">
        <circle r="130" fill="none" />
        <path d="M-5.5,22 L-4,-100 L0,-128 L4,-100 L5.5,22 Z" fill={`url(#${p}-metal)`} />
        <rect x="-1.5" y="-108" width="3" height="78" rx="1.5" fill="#fff" opacity="0.85" />
      </g>
      <g className="hand-second">
        <circle r="140" fill="none" />
        <line y1="32" y2="-138" stroke="var(--accent)" strokeWidth="2" />
        <circle cy="26" r="5" fill="var(--accent)" />
      </g>
      <circle r="9" fill={`url(#${p}-metal)`} />
      <circle r="3" fill="#1a1a1a" />
    </g>
  );
}

export function Jewel({ x, y, r = 4 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r + 2} fill="#d9d9d9" opacity="0.6" />
      <circle cx={x} cy={y} r={r} fill="#b0143e" />
      <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.35} fill="#ff8fb0" />
    </g>
  );
}

function Screw({ x, y, p, a = 30 }: P & { x: number; y: number; a?: number }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${a})`}>
      <circle r="6.5" fill={`url(#${p}-steel)`} stroke="#000" strokeOpacity="0.3" strokeWidth="0.6" />
      <rect x="-5" y="-1" width="10" height="2" fill="#2a2a2a" />
    </g>
  );
}

export function Bridge({ p }: P) {
  const d =
    circlePath(140) +
    sectorPath(34, 122, deg(-75), deg(15)) +
    sectorPath(34, 122, deg(45), deg(135)) +
    sectorPath(34, 122, deg(165), deg(255)) +
    circlePath(16);
  return (
    <g>
      <path d={d} fillRule="evenodd" fill={`url(#${p}-metal)`} stroke="var(--m3)" strokeWidth="1.5" />
      <Screw p={p} x={0} y={-128} />
      <Screw p={p} x={110} y={66} a={70} />
      <Screw p={p} x={-112} y={62} a={-20} />
      <Screw p={p} x={24} y={0} a={10} />
      <Jewel x={-26} y={-6} />
      <Jewel x={0} y={26} />
    </g>
  );
}

export const GEARS = [
  { x: -38, y: 34, r: 62, teeth: 48, spokes: 5, metal: "gold", speed: 1 },
  { x: 52, y: -22, r: 40, teeth: 32, spokes: 4, metal: "steel", speed: -1.6 },
  { x: 30, y: 80, r: 26, teeth: 20, spokes: 4, metal: "gold", speed: 2.4 },
  { x: -62, y: -62, r: 30, teeth: 15, spokes: 3, metal: "steel", speed: -3 },
  { x: 84, y: 48, r: 20, teeth: 16, spokes: 3, metal: "gold", speed: -3.2 },
];

export function Gears({ p, thickness = 0 }: P & { thickness?: number }) {
  return (
    <g>
      {GEARS.map((g, i) => (
        <g key={i} transform={`translate(${g.x},${g.y})`}>
          {thickness > 0 && (
            <path d={gearPath(g.r, g.teeth, g.spokes)} fillRule="evenodd" fill="#000" opacity="0.55" transform={`translate(0,${thickness})`} />
          )}
          <g data-spin={g.speed}>
            <path d={gearPath(g.r, g.teeth, g.spokes)} fillRule="evenodd" fill={`url(#${p}-${g.metal})`} stroke="#000" strokeOpacity="0.25" strokeWidth="0.6" />
          </g>
          <Jewel x={0} y={0} r={3.5} />
        </g>
      ))}
    </g>
  );
}

export function Balance({ p }: P) {
  // hairspring: archimedean spiral
  let spiral = "M0,0";
  for (let t = 0; t <= 6 * Math.PI; t += 0.2) {
    const r = 3 + t * 1.05;
    spiral += ` L${(Math.cos(t) * r).toFixed(2)},${(Math.sin(t) * r).toFixed(2)}`;
  }
  return (
    <g className="balance">
      <circle r="36" fill="none" stroke={`url(#${p}-gold)`} strokeWidth="6" />
      {[0, 120, 240].map((a) => (
        <rect key={a} x="-2" y="-34" width="4" height="34" fill={`url(#${p}-gold)`} transform={`rotate(${a})`} />
      ))}
      {Array.from({ length: 8 }, (_, i) => {
        const a = deg(i * 45);
        return <circle key={i} cx={rd(Math.cos(a) * 38)} cy={rd(Math.sin(a) * 38)} r="2.4" fill={`url(#${p}-steel)`} />;
      })}
      <path d={spiral} fill="none" stroke="#d6d9de" strokeWidth="0.9" opacity="0.9" />
      <Jewel x={0} y={0} r={3} />
    </g>
  );
}

export function Plate({ p }: P) {
  return (
    <g>
      <circle r="142" fill={`url(#${p}-steel)`} />
      <circle r="142" fill={`url(#${p}-perlage)`} />
      <circle r="142" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="1.5" />
      <g transform="translate(34,-44)">
        <Balance p={p} />
      </g>
      <Jewel x={-90} y={-30} />
      <Jewel x={70} y={92} />
    </g>
  );
}

export function Rotor({ p }: P) {
  return (
    <g className="rotor">
      <circle r="140" fill="none" />
      <path d={sectorPath(34, 138, deg(180), deg(360))} fill={`url(#${p}-steel)`} stroke="#000" strokeOpacity="0.3" />
      <path d={sectorPath(118, 138, deg(180), deg(360))} fill={`url(#${p}-metal)`} />
      <text y="-70" textAnchor="middle" fontSize="20" letterSpacing="6" fill="#4a4d55" style={{ fontFamily: "var(--font-serif)" }}>
        {BRAND}
      </text>
      <circle r="30" fill={`url(#${p}-gold)`} />
      <Jewel x={0} y={0} r={5} />
    </g>
  );
}

export function Caseback({ p }: P) {
  const ringId = `${p}-ring`;
  return (
    <g>
      <circle r="170" fill={`url(#${p}-steel)`} />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} r={124 + i * 3.3} fill="none" stroke="#000" strokeOpacity="0.06" />
      ))}
      <path id={ringId} d="M-146,0 A146,146 0 1,1 146,0 A146,146 0 1,1 -146,0" fill="none" />
      <text fontSize="10" letterSpacing="3.2" fill="#3e4148" style={{ fontFamily: "var(--font-sans)" }}>
        <textPath href={`#${ringId}`}>
          {BRAND} Ã‚Â· STAINLESS STEEL Ã‚Â· SAPPHIRE CRYSTAL Ã‚Â· WATER RESISTANT 5 ATM Ã‚Â· No. 041/088 Ã‚Â·
        </textPath>
      </text>
      <circle r="116" fill="#16181d" />
      <circle r="116" fill={`url(#${p}-glass)`} stroke={`url(#${p}-metal)`} strokeWidth="5" />
    </g>
  );
}

export function Crystal({ p }: P) {
  return (
    <g>
      <circle r="150" fill={`url(#${p}-glass)`} stroke="#fff" strokeOpacity="0.35" strokeWidth="1.5" />
      <path d="M-118,-70 A136,136 0 0 1 -40,-130" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="7" strokeLinecap="round" />
      <path d="M96,96 A136,136 0 0 1 60,122" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}
