export type Model = {
  id: string;
  name: string;
  variant: string;
  code: string;
  price: number;
  pieces: number;
  vars: Record<"--m1" | "--m2" | "--m3" | "--d1" | "--d2" | "--accent", string>;
};

const roseGold = { "--m1": "#f8dcc6", "--m2": "#c98e6b", "--m3": "#6e402b" };
const yellowGold = { "--m1": "#fff0c4", "--m2": "#d4ad5b", "--m3": "#7a5d20" };
const steel = { "--m1": "#ffffff", "--m2": "#b8bdc6", "--m3": "#5a606b" };

export const MODELS: Model[] = [
  {
    id: "bleu",
    name: "Ossature",
    variant: "Bleu Nuit",
    code: "VM-41-RB",
    price: 4850,
    pieces: 88,
    vars: { ...roseGold, "--d1": "#2f6f96", "--d2": "#0b2232", "--accent": "#f0a27c" },
  },
  {
    id: "noir",
    name: "Ossature",
    variant: "Noir Profond",
    code: "VM-41-RN",
    price: 4850,
    pieces: 88,
    vars: { ...roseGold, "--d1": "#3b3b40", "--d2": "#08080a", "--accent": "#ff8a5c" },
  },
  {
    id: "vert",
    name: "Ossature",
    variant: "Vert Forêt",
    code: "VM-41-YV",
    price: 5200,
    pieces: 50,
    vars: { ...yellowGold, "--d1": "#2f6c4f", "--d2": "#0a2118", "--accent": "#f5d27a" },
  },
  {
    id: "glacier",
    name: "Ossature",
    variant: "Glacier",
    code: "VM-41-SG",
    price: 4400,
    pieces: 120,
    vars: { ...steel, "--d1": "#9fb8c9", "--d2": "#2c4252", "--accent": "#3fb6ff" },
  },
];

export const formatPrice = (n: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
