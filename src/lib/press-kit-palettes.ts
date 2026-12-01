// Colour palettes for the Book Promo. No imports, so the form can use it.
// Every palette keeps readable text: light accent on a dark background, dark ink on the accent banners.

export type PromoPalette = {
  label: string;
  /** Genres it suits, shown under the name. */
  suits: string;
  accent: string;
  /** Background top, middle and bottom. */
  top: string; mid: string; bottom: string;
  /** Text on the accent banners. */
  ink: string;
};

export const PALETTES = {
  classic: { label: "Classic Gold",    suits: "Thriller, suspense, general", accent: "#d4a94a", top: "#0d3550", mid: "#06141f", bottom: "#030a11", ink: "#06141f" },
  mystery: { label: "Noir Crimson",    suits: "Mystery, crime",              accent: "#e0525e", top: "#2d3139", mid: "#14171d", bottom: "#08090c", ink: "#14090b" },
  romance: { label: "Rose & Plum",     suits: "Romance",                     accent: "#eda5b8", top: "#4d2043", mid: "#260e21", bottom: "#12060f", ink: "#260e21" },
  scifi:   { label: "Cyan & Indigo",   suits: "Science fiction",             accent: "#4fd6e8", top: "#1d2263", mid: "#0b0d2e", bottom: "#04051a", ink: "#04051a" },
  fantasy: { label: "Emerald",         suits: "Fantasy",                     accent: "#6fdcae", top: "#175a42", mid: "#0b2b21", bottom: "#04150f", ink: "#04150f" },
  kids:    { label: "Sunny Skies",     suits: "Children's, middle grade",    accent: "#ffc83d", top: "#2278c2", mid: "#10447f", bottom: "#0a2b57", ink: "#0a2b57" },
} satisfies Record<string, PromoPalette>;

export type PaletteKey = keyof typeof PALETTES;
export const DEFAULT_PALETTE: PaletteKey = "classic";
export const PALETTE_KEYS = Object.keys(PALETTES) as [PaletteKey, ...PaletteKey[]];

export function paletteFor(key: string | null | undefined): PromoPalette {
  return PALETTES[(key as PaletteKey) in PALETTES ? (key as PaletteKey) : DEFAULT_PALETTE];
}
export const paletteKey = (key: string | null | undefined): PaletteKey =>
  (key as PaletteKey) in PALETTES ? (key as PaletteKey) : DEFAULT_PALETTE;
