/**
 * COSMIC catalogue — every distinct fragrance found on 2026-12-24.
 *
 * Primary source: the product pages and the "the cosmic universe" block on
 * kyliecosmetics.com (read in a real browser on 2026-12-24). Sizes, pen sprays,
 * refills and gift sets are formats of these three scents, not new fragrances.
 * Anything not confirmed by a source is listed under `unconfirmed` instead of
 * being filled in. See docs/research.md for the full source log.
 */

export type NoteKind = "note" | "accord" | "essence";

export interface Note {
  /** Name exactly as the brand writes it (lowercase on the brand site). */
  name: string;
  /** "accord" and "essence" are the brand's own words. An accord is a composed impression, not an ingredient. */
  kind: NoteKind;
  /** Interpretive colour used only for the abstract visual. Not a claim about the juice. */
  hue: string;
}

export interface MaterialParams {
  color: string;
  metalness: number;
  roughness: number;
  transmission: number;
  thickness: number;
  clearcoat: number;
  iridescence: number;
  attenuationColor: string;
  /** 0..1 how visible the inner liquid is (only clear glass shows it). */
  liquid: number;
  liquidColor: string;
  capColor: string;
  capMetalness: number;
  capRoughness: number;
}

export interface Palette {
  /** top of the backdrop gradient */
  bgA: string;
  /** bottom of the backdrop gradient */
  bgB: string;
  /** soft studio light behind the object */
  glow: string;
  ink: string;
  muted: string;
  accent: string;
}

export interface Fragrance {
  id: "cosmic" | "cosmic-2-0" | "cosmic-intense";
  /** Official product name. */
  officialName: string;
  /** Short display name used in the interface. */
  name: string;
  order: number;
  /** Brand wording: "the first / second / third fragrance". */
  position: string;
  launch: { date: string; label: string; evidence: string };
  family: string;
  /** "about the scent" — three words given by the brand. */
  character: [string, string, string];
  /** Short editorial line written for this concept, paraphrasing brand copy. */
  line: string;
  notes: { opening: Note[]; heart: Note[]; base: Note[] };
  bottle: { summary: string; source: string };
  sizes: string[];
  officialUrl: string;
  sources: { label: string; url: string; accessed: string }[];
  unconfirmed: string[];
  palette: Palette;
  material: MaterialParams;
}

const ACCESSED = "2026-12-24";

export const fragrances: Fragrance[] = [
  {
    id: "cosmic",
    officialName: "Cosmic Kylie Jenner Eau de Parfum",
    name: "Cosmic",
    order: 1,
    position: "The original",
    launch: {
      date: "2024-03-07",
      label: "March 2024",
      evidence:
        "Published on kyliecosmetics.com on 2024-03-07; Cosmetics Business (2024-03-04) and The Zoe Report (2024-03-07) report the 7 March launch.",
    },
    family: "Ambery floral",
    character: ["warm", "comforting", "enveloping"],
    line: "A skin-close floral, warmed by amber and vanilla musk.",
    notes: {
      opening: [
        { name: "star jasmine", kind: "note", hue: "#f4ecdc" },
        { name: "blood orange", kind: "note", hue: "#e0562f" },
      ],
      heart: [
        { name: "golden amber accord", kind: "accord", hue: "#d8a242" },
        { name: "red peony accord", kind: "accord", hue: "#c63c5c" },
      ],
      base: [
        { name: "vanilla musk accord", kind: "accord", hue: "#efe0c4" },
        { name: "cedarwood", kind: "note", hue: "#8b5a3d" },
      ],
    },
    bottle: {
      summary:
        "Clear sculptural glass with a blush-toned juice, a thick glass base and a reflective sphere for a cap.",
      source:
        "Brand: \"designed to look like a piece of art from another world\" and \"formed to fit perfectly in the palm of your hand\". Glass, juice and cap colours are observed from official product photography.",
    },
    sizes: ["30 ml", "50 ml", "100 ml", "150 ml refill", "10 ml pen spray"],
    officialUrl: "https://kyliecosmetics.com/products/cosmic-by-kylie-jenner-eau-de-parfum",
    sources: [
      {
        label: "kyliecosmetics.com — product page",
        url: "https://kyliecosmetics.com/products/cosmic-by-kylie-jenner-eau-de-parfum",
        accessed: ACCESSED,
      },
      {
        label: "Cosmetics Business — Kylie Cosmetics unveils debut perfume Cosmic (2024-03-04)",
        url: "https://cosmeticsbusiness.com/kylie-cosmetics-unveils-debut-perfume-cosmic",
        accessed: ACCESSED,
      },
      {
        label: "The Zoe Report — Scent Stories interview (2024-03-07)",
        url: "https://www.thezoereport.com/beauty/kylie-jenner-cosmic-fragrance-interview",
        accessed: ACCESSED,
      },
    ],
    unconfirmed: [
      "Backdrop colours follow the outer box as seen in brand photography, picked by eye: not an official colour specification. Box textures and typography were not verified.",
      "Each size has its own bottle shape (Cosmetics Business); this concept models one approximate shape.",
    ],
    palette: {
      bgA: "#ead4d8",
      bgB: "#bf8e9b",
      glow: "#fff5f3",
      ink: "#2a171c",
      muted: "#6a4a53",
      accent: "#8e4f5f",
    },
    material: {
      color: "#ffffff",
      metalness: 0,
      roughness: 0.015,
      transmission: 1,
      thickness: 2.6,
      clearcoat: 1,
      iridescence: 0.08,
      attenuationColor: "#f0c4ca",
      liquid: 1,
      liquidColor: "#e9b9bf",
      capColor: "#5b3a42",
      capMetalness: 1,
      capRoughness: 0.12,
    },
  },
  {
    id: "cosmic-2-0",
    officialName: "Cosmic Kylie Jenner 2.0 Eau de Parfum",
    name: "Cosmic 2.0",
    order: 2,
    position: "The second fragrance",
    launch: {
      date: "2025-02-27",
      label: "Early 2025",
      evidence:
        "Product record published on kyliecosmetics.com on 2025-02-27. Cosmetics Business (2026-01-12) says 2.0 debuted a year after the original.",
    },
    family: "Floral amber",
    character: ["fresh", "bright", "sweet"],
    line: "Dawn in a chrome form: bright pear and lavender over warm amber.",
    notes: {
      opening: [
        { name: "pear accord", kind: "accord", hue: "#d9dc8c" },
        { name: "pink pepper essence", kind: "essence", hue: "#e88ea3" },
      ],
      heart: [
        { name: "vanilla orchid accord", kind: "accord", hue: "#f0e4f1" },
        { name: "lavender essence", kind: "essence", hue: "#9d8bd8" },
      ],
      base: [
        { name: "amber accord", kind: "accord", hue: "#c98b3b" },
        { name: "sandalwood accord", kind: "accord", hue: "#b98b66" },
      ],
    },
    bottle: {
      summary: "The original sculptural bottle, made in chrome, with a chrome sphere cap.",
      source: "Brand: \"housed in a chrome edition of our original sculptural bottle\".",
    },
    sizes: ["30 ml", "50 ml", "100 ml", "10 ml pen spray"],
    officialUrl: "https://kyliecosmetics.com/products/cosmic-kylie-jenner-2-0-eau-de-parfum",
    sources: [
      {
        label: "kyliecosmetics.com — product page",
        url: "https://kyliecosmetics.com/products/cosmic-kylie-jenner-2-0-eau-de-parfum",
        accessed: ACCESSED,
      },
      {
        label: "Cosmetics Business — Cosmic Intense announcement, recaps 2.0 (2026-01-12)",
        url: "https://www.cosmeticsbusiness.com/kylie-cosmetics-unveils-third-fragrance-cosmic-intense",
        accessed: ACCESSED,
      },
    ],
    unconfirmed: [
      "Exact public launch day: the brand store record says 2025-02-27; press does not give a date.",
      "Backdrop colours follow the outer box as seen in brand photography, picked by eye: not an official colour specification.",
    ],
    palette: {
      bgA: "#050506",
      bgB: "#5e3b32",
      glow: "#3b2a28",
      ink: "#eef0f6",
      muted: "#a9b0c2",
      accent: "#cfd6e8",
    },
    material: {
      color: "#d7dae2",
      metalness: 1,
      roughness: 0.07,
      transmission: 0,
      thickness: 0,
      clearcoat: 0.2,
      iridescence: 0.08,
      attenuationColor: "#ffffff",
      liquid: 0,
      liquidColor: "#d7dae2",
      capColor: "#e3e6ec",
      capMetalness: 1,
      capRoughness: 0.05,
    },
  },
  {
    id: "cosmic-intense",
    officialName: "Cosmic Kylie Jenner Intense Eau de Parfum",
    name: "Cosmic Intense",
    order: 3,
    position: "The third fragrance",
    launch: {
      date: "2026-01-21",
      label: "January 2026",
      evidence:
        "Published on kyliecosmetics.com on 2026-01-21; Cosmetics Business (2026-01-12) gives 21 January for the brand site and 25 January for Ulta Beauty.",
    },
    family: "Ambery gourmand",
    character: ["creamy", "warm", "rich"],
    line: "The original, amplified: more vanilla, deeper amber, a red that does not whisper.",
    notes: {
      opening: [
        { name: "star jasmine", kind: "note", hue: "#f4ecdc" },
        { name: "blood orange", kind: "note", hue: "#e0562f" },
      ],
      heart: [
        { name: "golden amber accord", kind: "accord", hue: "#d8a242" },
        { name: "benzoin", kind: "note", hue: "#9c5b2f" },
      ],
      base: [
        { name: "vanilla musk accord", kind: "accord", hue: "#f0dcb3" },
      ],
    },
    bottle: {
      summary: "The sculptural bottle in an opaque, fiery red with a red sphere cap.",
      source: "Brand: \"housed in a fiery red sculptural bottle to reflect its intensity\".",
    },
    sizes: ["30 ml", "50 ml", "100 ml", "10 ml pen spray (press)"],
    officialUrl: "https://kyliecosmetics.com/products/cosmic-kylie-jenner-intense-eau-de-parfum",
    sources: [
      {
        label: "kyliecosmetics.com — product page",
        url: "https://kyliecosmetics.com/products/cosmic-kylie-jenner-intense-eau-de-parfum",
        accessed: ACCESSED,
      },
      {
        label: "Cosmetics Business — Kylie Cosmetics unveils third fragrance Cosmic Intense (2026-01-12)",
        url: "https://www.cosmeticsbusiness.com/kylie-cosmetics-unveils-third-fragrance-cosmic-intense",
        accessed: ACCESSED,
      },
      {
        label: "The Moodie Davitt Report — Coty expands Kylie Cosmetics fragrance offer (2026-01-28)",
        url: "https://moodiedavittreport.com/coty-expands-kylie-cosmetics-fragrance-offer-with-cosmic-intense/",
        accessed: ACCESSED,
      },
    ],
    unconfirmed: [
      "Base notes: the brand's summary says \"vanilla and musk accord\", its notes block says \"vanilla musk accord\". This concept uses the notes block.",
      "The 10 ml pen spray appears in press (Cosmetics Business) but was not seen on the brand store.",
      "Backdrop colours follow the outer box as seen in brand photography, picked by eye: not an official colour specification.",
    ],
    palette: {
      bgA: "#6e0910",
      bgB: "#c4141d",
      glow: "#ff7a5c",
      ink: "#fff1eb",
      muted: "#ffc9bb",
      accent: "#ffb09c",
    },
    material: {
      color: "#c2111b",
      metalness: 0,
      roughness: 0.16,
      transmission: 0,
      thickness: 0,
      clearcoat: 1,
      iridescence: 0,
      attenuationColor: "#ffffff",
      liquid: 0,
      liquidColor: "#c2111b",
      capColor: "#c2111b",
      capMetalness: 0,
      capRoughness: 0.12,
    },
  },
];

/** Non-variant looks used by the narrative scenes. */
export const clayMaterial: MaterialParams = {
  color: "#b48a7e",
  metalness: 0,
  roughness: 0.92,
  transmission: 0,
  thickness: 0,
  clearcoat: 0,
  iridescence: 0,
  attenuationColor: "#ffffff",
  liquid: 0,
  liquidColor: "#b48a7e",
  capColor: "#b48a7e",
  capMetalness: 0,
  capRoughness: 0.9,
};

export const scenePalettes: Record<"velvet" | "matter" | "studio" | "closing", Palette> = {
  // the opening follows the campaign portrait: night blue around her face
  velvet: { bgA: "#0a1923", bgB: "#142b38", glow: "#d9e6ee", ink: "#f4f1ef", muted: "#c4cbcf", accent: "#e8c4ca" },
  // the making: dusk mauve, the Cosmic box colour in low light
  matter: { bgA: "#3b242b", bgB: "#86565f", glow: "#f0c3c9", ink: "#fbf1f1", muted: "#ecd0d3", accent: "#f6cdd3" },
  studio: { bgA: "#ddd1cc", bgB: "#b6a39e", glow: "#fff8f4", ink: "#1f1718", muted: "#584a4c", accent: "#7d5a62" },
  closing: { bgA: "#100c0d", bgB: "#2b2022", glow: "#7d5f64", ink: "#f4ece9", muted: "#b9a8a6", accent: "#d9b8bd" },
};

export const OFFICIAL_SITE = "https://kyliecosmetics.com/";
