/** Service catalogue and rates. Later this list comes from the database. */
export type Unit = "kg" | "piece" | "pair" | "sq ft";

export type Service = {
  id: string;
  name: string;
  /** Rupees per unit */
  rate: number;
  unit: Unit;
  note: string;
  examples: string;
  photo: string;
  /** SVG path: card icon, also shown if the photo cannot load */
  glyph: string;
};

const pexels = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=640`;

export const SERVICES: Service[] = [
  {
    id: "wash-fold",
    name: "Wash & Fold",
    rate: 85,
    unit: "kg",
    note: "Washed, dried and folded",
    examples: "T-shirts, trousers, towels, bedsheets",
    photo: pexels(4210372),
    glyph: "M8 3L3 6l2 4 3-1v11h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0",
  },
  {
    id: "dry-clean",
    name: "Dry Cleaning",
    rate: 149,
    unit: "piece",
    note: "Delicate and tailored clothes",
    examples: "Shirts, dresses, sarees, suits",
    photo: pexels(5380086),
    glyph: "M12 8V6.500a2 2 0 1 0-2-2M12 8l9 6.500a1 1 0 0 1-.6 1.800H3.600A1 1 0 0 1 3 14.500L12 8",
  },
  {
    id: "stain",
    name: "Stain Removal",
    rate: 99,
    unit: "piece",
    note: "For marked items",
    examples: "Add it to an item with a mark",
    photo: pexels(5591578),
    glyph: "M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11",
  },
  {
    id: "blazer",
    name: "Blazer Cleaning",
    rate: 349,
    unit: "piece",
    note: "Blazers and suit jackets",
    examples: "Blazers and suit jackets",
    photo: pexels(7778886),
    glyph: "M9 3L4 7l2 14h12l2-14-5-4-3 6zM12 12v9",
  },
  {
    id: "shoe",
    name: "Shoe Cleaning",
    rate: 299,
    unit: "pair",
    note: "Everyday footwear",
    examples: "Sports shoes and everyday shoes",
    photo: pexels(3651833),
    glyph: "M3 16v-5l4 1 3-4 3 3h4a4 4 0 0 1 4 4v1zM3 19h18",
  },
  {
    id: "curtain",
    name: "Curtain Cleaning",
    rate: 20,
    unit: "sq ft",
    note: "Charged by area",
    examples: "Measure length × height in feet",
    photo: pexels(7424254),
    glyph: "M3 4h18M5 4v16M19 4v16M5 9c4 0 5 4 7 4s3-4 7-4",
  },
  {
    id: "carpet",
    name: "Carpet Cleaning",
    rate: 80,
    unit: "sq ft",
    note: "Charged by area",
    examples: "Measure length × width in feet",
    photo: pexels(4107284),
    glyph: "M4 6h16v12H4zM7 9h10v6H7zM2 8v8M22 8v8",
  },
];

/** Services without a fixed rate: the customer asks on WhatsApp. */
export const ON_REQUEST = [
  {
    id: "iron",
    name: "Iron & Press",
    note: "Ironing is priced on request",
    glyph: "M3 18h18l-2-7a6 6 0 0 0-6-5H7a4 4 0 0 0-4 4zM8 14h6",
  },
];

/** Services offered in the "Start your pickup" box. */
export const QUICK_PICK_IDS = ["wash-fold", "dry-clean", "shoe", "curtain"];

export const UNIT_LABEL: Record<Unit, string> = {
  kg: "kg",
  piece: "pieces",
  pair: "pairs",
  "sq ft": "sq ft",
};

export const quantityStep = (unit: Unit) => (unit === "kg" ? 0.5 : 1);

export const startingQuantity = (unit: Unit) => (unit === "kg" ? 3 : unit === "sq ft" ? 20 : 1);

export function clampQuantity(unit: Unit, value: number) {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return unit === "kg"
    ? Math.min(100, Math.round(value * 10) / 10)
    : Math.min(1000, Math.floor(value));
}
