export type Model = {
  id: string;
  name: string;
  variant: string;
  code: string;
  price: number;
  pieces: number;
  vars: Record<"--m1" | "--m2" | "--m3" | "--d1" | "--d2" | "--accent", string>;
};

// Monochrome system (charcoal + white); each model only tints the accent a little
const mono = { "--m1": "#ffffff", "--m2": "#c9ccd2", "--m3": "#5b5f67" };

export const MODELS: Model[] = [
  {
    id: "bleu",
    name: "Ossature",
    variant: "Bleu Nuit",
    code: "VM-41-RB",
    price: 4850,
    pieces: 88,
    vars: { ...mono, "--d1": "#2f6f96", "--d2": "#0b2232", "--accent": "#a9c3e6" },
  },
  {
    id: "noir",
    name: "Ossature",
    variant: "Noir Profond",
    code: "VM-41-RN",
    price: 4850,
    pieces: 88,
    vars: { ...mono, "--d1": "#3b3b40", "--d2": "#08080a", "--accent": "#f2f2f2" },
  },
  {
    id: "vert",
    name: "Ossature",
    variant: "Vert Sapin",
    code: "VM-41-YV",
    price: 5200,
    pieces: 50,
    vars: { ...mono, "--d1": "#2f6c4f", "--d2": "#0a2118", "--accent": "#b4d3bd" },
  },
  {
    id: "glacier",
    name: "Ossature",
    variant: "Glacier",
    code: "VM-41-SG",
    price: 4400,
    pieces: 120,
    vars: { ...mono, "--d1": "#9fb8c9", "--d2": "#2c4252", "--accent": "#cfe7f7" },
  },
];

export const formatPrice = (n: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
