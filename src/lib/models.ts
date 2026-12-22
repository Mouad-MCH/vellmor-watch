/**
 * The 7 models. Each one has its own exploded-view frame sequence in public/hero/<id>/
 * (120 WebP frames cut from an AI video + silhouette.png, a black cut-out of frame 1).
 *
 * All positions in `seq` are fractions of that sequence's frame (0..1 of width, 0..1 of height),
 * measured on the frames themselves:
 *  - head:  the closed watch in frame 1 (centre of the dial + size of the case), used to centre it under the number
 *  - parts: the exploded stack in the last frame (the core, without the strap), used to fit it on screen
 *  - callouts[].at: the part in the last frame, on the side its label goes;
 *    atRight: the point used when every label sits on the right (phones)
 */

export type Side = "left" | "right";
export type Callout = { id: string; side: Side; at: [number, number]; atRight?: [number, number]; title: string; line: string };

export type Seq = {
  dir: string;
  width: number; // frame size in px
  height: number;
  head: { cx: number; cy: number; w: number; h: number };
  parts: { x0: number; x1: number; y0: number; y1: number };
  callouts: Callout[];
  gutter?: [number, number]; // optional: keep label columns outside x0..x1 of the last frame
};

export type Model = {
  id: string;
  name: string;
  variant: string;
  code: string;
  price: number;
  pieces: number;
  size: string; // shown on the card
  description: string;
  features: [string, string, string];
  specs: [string, string][];
  seq: Seq;
  vars: Record<"--m1" | "--m2" | "--m3" | "--d1" | "--d2" | "--accent", string>;
};

// Monochrome system (charcoal + white); each model only tints the accent a little
const mono = { "--m1": "#ffffff", "--m2": "#c9ccd2", "--m3": "#5b5f67" };
const N = 120; // frames per sequence

// Shared label set for the four sporty chronographs (Ossature): same parts, different positions
const ossature = (p: {
  crystal: [number, number];
  bezel: [number, number];
  hands: [number, number];
  dial: [number, number];
  module: [number, number];
  movement: [number, number];
  case: [number, number];
  caseRight: [number, number];
  crown: [number, number];
  rotor: [number, number];
  caseback: [number, number];
  caseLine: string;
}): Callout[] => [
  { id: "crystal", side: "left", at: p.crystal, title: "Sapphire crystal", line: "Domed, anti-reflective" },
  { id: "bezel", side: "right", at: p.bezel, title: "Ceramic bezel", line: "6 titanium screws" },
  { id: "hands", side: "left", at: p.hands, title: "Hands", line: "Lume-filled, red chrono seconds" },
  { id: "dial", side: "right", at: p.dial, title: "Skeleton dial", line: "Open-worked, 3 sub-dials" },
  { id: "module", side: "left", at: p.module, title: "Chronograph module", line: "Column wheel, blued screws" },
  { id: "movement", side: "right", at: p.movement, title: "Movement", line: "Gold gear train, 28 jewels" },
  { id: "case", side: "left", at: p.case, atRight: p.caseRight, title: "Case", line: p.caseLine },
  { id: "crown", side: "right", at: p.crown, title: "Crown & pushers", line: "Screw-down crown" },
  { id: "rotor", side: "left", at: p.rotor, title: "Rotor", line: "Skeleton winding rotor" },
  { id: "caseback", side: "right", at: p.caseback, title: "Caseback", line: "Sapphire window, 100 m" },
];

const ossatureSpecs = (caseLine: string, strap: string): [string, string][] => [
  ["Calibre", "VM-02, automatic chronograph, skeletonised"],
  ["Frequency", "28,800 vph (4 Hz)"],
  ["Power reserve", "42 hours"],
  ["Case", caseLine],
  ["Thickness", "13.9 mm"],
  ["Crystal", "Sapphire, anti-reflective both sides"],
  ["Water resistance", "10 ATM / 100 m"],
  ["Strap", strap],
];

export const MODELS: Model[] = [
  {
    id: "bleu",
    name: "Ossature",
    variant: "Bleu Nuit",
    code: "VM-41-RB",
    price: 4850,
    pieces: 88,
    size: "44 mm",
    description: "Midnight-blue ceramic around an open-worked dial and a column-wheel chronograph. Every part is on show.",
    features: ["Skeleton dial", "42 h reserve", "Sapphire back"],
    specs: ossatureSpecs("44 mm midnight-blue ceramic", "Black rubber, folding clasp"),
    seq: {
      dir: "bleu",
      width: 960,
      height: 1280,
      head: { cx: 0.467, cy: 0.41, w: 0.65, h: 0.575 },
      parts: { x0: 0.25, x1: 0.75, y0: 0.05, y1: 0.97 },
      callouts: ossature({
        crystal: [0.345, 0.09], bezel: [0.7, 0.19], hands: [0.47, 0.27], dial: [0.66, 0.36],
        module: [0.36, 0.455], movement: [0.63, 0.55], case: [0.27, 0.64], caseRight: [0.6, 0.6],
        crown: [0.69, 0.655], rotor: [0.41, 0.77], caseback: [0.66, 0.88], caseLine: "44 mm blue ceramic",
      }),
    },
    vars: { ...mono, "--d1": "#2f6f96", "--d2": "#0b2232", "--accent": "#a9c3e6" },
  },
  {
    id: "noir",
    name: "Ossature",
    variant: "Noir Profond",
    code: "VM-41-RN",
    price: 4850,
    pieces: 88,
    size: "44 mm",
    description: "Black ceramic, an open-worked dial and a column-wheel chronograph. All 186 parts are on show.",
    features: ["Skeleton dial", "42 h reserve", "Sapphire back"],
    specs: ossatureSpecs("44 mm black ceramic", "Black rubber, folding clasp"),
    seq: {
      dir: "noir",
      width: 1228,
      height: 1280,
      head: { cx: 0.471, cy: 0.375, w: 0.547, h: 0.6 },
      parts: { x0: 0.27, x1: 0.75, y0: 0.02, y1: 0.95 },
      callouts: ossature({
        crystal: [0.334, 0.04], bezel: [0.7, 0.14], hands: [0.383, 0.206], dial: [0.676, 0.297],
        module: [0.334, 0.414], movement: [0.668, 0.516], case: [0.274, 0.633], caseRight: [0.69, 0.71],
        crown: [0.749, 0.625], rotor: [0.342, 0.79], caseback: [0.692, 0.906], caseLine: "44 mm black ceramic",
      }),
    },
    vars: { ...mono, "--d1": "#3b3b40", "--d2": "#08080a", "--accent": "#f2f2f2" },
  },
  {
    id: "vert",
    name: "Ossature",
    variant: "Vert Sapin",
    code: "VM-41-YV",
    price: 5200,
    pieces: 50,
    size: "44 mm",
    description: "Forest-green ceramic, a smoked skeleton dial and a chronograph you can watch at work.",
    features: ["Skeleton dial", "42 h reserve", "Sapphire back"],
    specs: ossatureSpecs("44 mm forest-green ceramic", "Green ribbed rubber, deployant clasp"),
    seq: {
      dir: "vert",
      width: 960,
      height: 1280,
      head: { cx: 0.45, cy: 0.4625, w: 0.59, h: 0.49 },
      parts: { x0: 0.25, x1: 0.73, y0: 0.06, y1: 0.97 },
      callouts: ossature({
        crystal: [0.35, 0.09], bezel: [0.7, 0.19], hands: [0.43, 0.3], dial: [0.665, 0.375],
        module: [0.36, 0.47], movement: [0.64, 0.57], case: [0.26, 0.665], caseRight: [0.6, 0.63],
        crown: [0.7, 0.675], rotor: [0.4, 0.79], caseback: [0.635, 0.875], caseLine: "44 mm green ceramic",
      }),
    },
    vars: { ...mono, "--d1": "#2f6c4f", "--d2": "#0a2118", "--accent": "#b4d3bd" },
  },
  {
    id: "rouge",
    name: "Ossature",
    variant: "Rouge Carmin",
    code: "VM-41-RC",
    price: 5200,
    pieces: 50,
    size: "44 mm",
    description: "Carmine-red ceramic, a smoked skeleton dial and a column-wheel chronograph inside.",
    features: ["Skeleton dial", "42 h reserve", "Sapphire back"],
    specs: ossatureSpecs("44 mm carmine-red ceramic", "Red ribbed rubber, deployant clasp"),
    seq: {
      dir: "rouge",
      width: 960,
      height: 1280,
      head: { cx: 0.458, cy: 0.4375, w: 0.61, h: 0.54 },
      parts: { x0: 0.25, x1: 0.74, y0: 0.07, y1: 0.97 },
      callouts: ossature({
        crystal: [0.35, 0.1], bezel: [0.7, 0.195], hands: [0.46, 0.29], dial: [0.66, 0.36],
        module: [0.36, 0.46], movement: [0.635, 0.57], case: [0.26, 0.64], caseRight: [0.6, 0.61],
        crown: [0.69, 0.645], rotor: [0.4, 0.775], caseback: [0.66, 0.86], caseLine: "44 mm red ceramic",
      }),
    },
    vars: { ...mono, "--d1": "#8a2b33", "--d2": "#2a0a0d", "--accent": "#e9b3b8" },
  },
  {
    id: "classique",
    name: "Classique",
    variant: "Noir Classique",
    code: "VM-40-NC",
    price: 6900,
    pieces: 30,
    size: "40 mm",
    description: "A slim black dress watch with a fully skeletonised hand-wound calibre and an alligator strap.",
    features: ["Skeleton bridges", "60 h reserve", "Hand-finished"],
    specs: [
      ["Calibre", "VM-07, manual winding, fully skeletonised"],
      ["Frequency", "21,600 vph (3 Hz)"],
      ["Power reserve", "60 hours"],
      ["Case", "40 mm black DLC steel"],
      ["Thickness", "9.4 mm"],
      ["Crystal", "Box sapphire, anti-reflective"],
      ["Water resistance", "3 ATM / 30 m"],
      ["Strap", "Black alligator, pin buckle"],
    ],
    seq: {
      dir: "classique",
      width: 720,
      height: 1280,
      head: { cx: 0.444, cy: 0.4625, w: 0.7, h: 0.4 },
      parts: { x0: 0.2, x1: 0.8, y0: 0.05, y1: 0.97 },
      callouts: [
        { id: "crystal", side: "left", at: [0.26, 0.088], title: "Sapphire crystal", line: "Box-shaped, anti-reflective" },
        { id: "bezel", side: "right", at: [0.77, 0.18], title: "Bezel", line: "Polished black DLC" },
        { id: "hands", side: "left", at: [0.3, 0.27], title: "Hands", line: "Faceted dauphine" },
        { id: "dial", side: "right", at: [0.73, 0.34], title: "Chapter ring", line: "Applied indices" },
        { id: "bridges", side: "left", at: [0.3, 0.44], title: "Bridges", line: "Hand-bevelled, skeletonised" },
        { id: "movement", side: "right", at: [0.69, 0.54], title: "Movement", line: "Gold wheels, 21 jewels" },
        { id: "case", side: "left", at: [0.21, 0.61], atRight: [0.66, 0.585], title: "Case", line: "40 mm black DLC steel" },
        { id: "crown", side: "right", at: [0.74, 0.65], title: "Crown", line: "Onion-shaped, engraved" },
        { id: "rotor", side: "left", at: [0.4, 0.76], title: "Winding wheel", line: "Sunray-finished" },
        { id: "caseback", side: "right", at: [0.73, 0.86], title: "Caseback", line: "Sapphire display window" },
      ],
    },
    vars: { ...mono, "--d1": "#3b3b40", "--d2": "#08080a", "--accent": "#f2f2f2" },
  },
  {
    id: "acier",
    name: "Lunaire",
    variant: "Lunaire Acier",
    code: "VM-42-LA",
    price: 5600,
    pieces: 120,
    size: "42 mm",
    description: "A steel chronograph with a tachymeter bezel, a black dial and a bracelet made for every day.",
    features: ["Tachymeter", "50 h reserve", "Steel bracelet"],
    specs: [
      ["Calibre", "VM-12, hand-wound chronograph"],
      ["Frequency", "21,600 vph (3 Hz)"],
      ["Power reserve", "50 hours"],
      ["Case", "42 mm brushed and polished steel"],
      ["Thickness", "13.2 mm"],
      ["Crystal", "Domed sapphire"],
      ["Water resistance", "5 ATM / 50 m"],
      ["Bracelet", "Steel, five links, folding clasp"],
    ],
    seq: {
      dir: "acier",
      width: 854,
      height: 1280,
      head: { cx: 0.489, cy: 0.431, w: 0.665, h: 0.4375 },
      parts: { x0: 0.31, x1: 0.69, y0: 0.04, y1: 0.96 },
      gutter: [0.1, 0.9],
      callouts: [
        { id: "crystal", side: "left", at: [0.35, 0.088], title: "Sapphire crystal", line: "Domed, scratch-resistant" },
        { id: "bezel", side: "right", at: [0.68, 0.205], title: "Tachymeter bezel", line: "Black aluminium insert" },
        { id: "hands", side: "left", at: [0.39, 0.3], title: "Hands", line: "Baton hands, red chrono seconds" },
        { id: "dial", side: "right", at: [0.665, 0.375], title: "Dial", line: "Black, 3 sub-dials" },
        { id: "module", side: "left", at: [0.375, 0.475], title: "Chronograph module", line: "Cam-operated, blued screws" },
        { id: "movement", side: "right", at: [0.63, 0.58], title: "Movement", line: "Gold-plated wheels, 17 jewels" },
        { id: "case", side: "left", at: [0.31, 0.675], atRight: [0.7, 0.69], title: "Case", line: "42 mm steel, crown guards" },
        { id: "bracelet", side: "right", at: [0.88, 0.675], title: "Bracelet", line: "Brushed steel links" },
        { id: "rotor", side: "left", at: [0.375, 0.81], title: "Caseback ring", line: "Steel, screw-down" },
        { id: "caseback", side: "right", at: [0.665, 0.89], title: "Caseback", line: "Sapphire display window" },
      ],
    },
    vars: { ...mono, "--d1": "#9fb8c9", "--d2": "#2c4252", "--accent": "#e3e6ea" },
  },
  {
    id: "lunaire",
    name: "Lunaire",
    variant: "Lunaire Noir",
    code: "VM-44-LN",
    price: 6200,
    pieces: 75,
    size: "44 mm",
    description: "Black ceramic from case to bezel, a co-axial chronograph inside and a nylon strap with white stitching.",
    features: ["Ceramic case", "60 h reserve", "Sapphire back"],
    specs: [
      ["Calibre", "VM-19, automatic co-axial chronograph"],
      ["Frequency", "28,800 vph (4 Hz)"],
      ["Power reserve", "60 hours"],
      ["Case", "44 mm black ceramic"],
      ["Thickness", "13.8 mm"],
      ["Crystal", "Domed sapphire, anti-reflective both sides"],
      ["Water resistance", "5 ATM / 50 m"],
      ["Strap", "Black nylon, white stitching"],
    ],
    seq: {
      dir: "lunaire",
      width: 720,
      height: 1280,
      head: { cx: 0.422, cy: 0.431, w: 0.867, h: 0.45 },
      parts: { x0: 0.22, x1: 0.76, y0: 0.07, y1: 0.96 },
      callouts: [
        { id: "crystal", side: "left", at: [0.31, 0.105], title: "Sapphire crystal", line: "Domed, anti-reflective" },
        { id: "bezel", side: "right", at: [0.72, 0.205], title: "Ceramic bezel", line: "Tachymeter scale" },
        { id: "hands", side: "left", at: [0.34, 0.3], title: "Hands", line: "Lume-filled, red chrono seconds" },
        { id: "dial", side: "right", at: [0.665, 0.37], title: "Dial", line: "Black ceramic, 2 sub-dials" },
        { id: "module", side: "left", at: [0.345, 0.47], title: "Chronograph module", line: "Column wheel, blued screws" },
        { id: "movement", side: "right", at: [0.665, 0.57], title: "Movement", line: "Gold rotor wheels, 54 jewels" },
        { id: "case", side: "left", at: [0.23, 0.65], atRight: [0.6, 0.62], title: "Case", line: "44 mm black ceramic" },
        { id: "crown", side: "right", at: [0.73, 0.66], title: "Crown & pushers", line: "Ceramic pushers" },
        { id: "rotor", side: "left", at: [0.36, 0.775], title: "Rotor", line: "Skeleton winding rotor" },
        { id: "caseback", side: "right", at: [0.68, 0.86], title: "Caseback", line: "Sapphire window" },
      ],
    },
    vars: { ...mono, "--d1": "#3b3b40", "--d2": "#08080a", "--accent": "#f2f2f2" },
  },
];

export const FRAMES = N;
export const frameSrc = (dir: string, i: number) => `/hero/${dir}/frame_${String(i + 1).padStart(4, "0")}.webp`;

export const formatPrice = (n: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
