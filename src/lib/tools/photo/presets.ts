/*
 * Sizes people are asked for (pure). A size stands here only with where it comes from and when it was read;
 * "usual" ones, which no office states, say so. Forms change: the page asks people to check their circular.
 */
export type Source = { name: string; url: string; /** ISO day it was read. */ on: string };
export type Head = { /** Crown to chin, as a part of the photo's height. */ size: number; /** Room above the hair. */ top: number; /** The band that is allowed, when a rule states one. */ min?: number; max?: number };
export type Preset = {
  key: string;
  use: "photo" | "sign";
  w: number;
  h: number;
  /** Most and least KB of the file; none: as small as looks good. */
  maxKb?: number;
  minKb?: number;
  /** For photos on paper: the same size in mm. */
  mm?: [number, number];
  head?: Head;
  /** The background the rule wants. */
  bg?: string;
  source?: Source;
};

const READ = "2026-12-29";
const BPSC: Source = { name: "BPSC, Teletalk", url: "https://bpsc.teletalk.com.bd/bcs45/validator.php", on: READ };
const INDIA: Source = { name: "indianvisaonline.gov.in", url: "https://indianvisaonline.gov.in/visa/VSS_IMAGE.pdf", on: READ };
const US: Source = { name: "travel.state.gov", url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html", on: READ };
const CZECH: Source = { name: "mzv.gov.cz", url: "https://mzv.gov.cz/jnp/en/information_for_aliens/supporting_documents_overview/photo.html", on: READ };
const LONDON: Source = { name: "Bangladesh High Commission, London", url: "https://bhclondon.org.uk/e-passport-application", on: READ };

/** Millimetres to pixels, for printing at 300 dots an inch. */
export const mmPx = (mm: number, dpi = 300) => Math.round((mm / 25.4) * dpi);
const paper = (w: number, h: number) => ({ w: mmPx(w), h: mmPx(h), mm: [w, h] as [number, number] });
const FACE: Head = { size: 0.66, top: 0.1 };

export const PRESETS: Preset[] = [
  { key: "job", use: "photo", w: 300, h: 300, maxKb: 100, head: { size: 0.62, top: 0.1 }, source: BPSC },
  { key: "sign", use: "sign", w: 300, h: 80, maxKb: 60, bg: "#ffffff", source: BPSC },
  { key: "passport", use: "photo", ...paper(40, 50), maxKb: 200, head: FACE },
  { key: "stamp", use: "photo", ...paper(20, 25), maxKb: 100, head: FACE },
  { key: "epassportChild", use: "photo", ...paper(89, 127), maxKb: 1000, head: { size: 0.5, top: 0.12 }, bg: "#c9ccd1", source: LONDON },
  { key: "schengen", use: "photo", ...paper(35, 45), maxKb: 200, head: { size: 0.75, top: 0.08, min: 0.7, max: 0.8 }, bg: "#eef0f2", source: CZECH },
  { key: "india", use: "photo", w: 600, h: 600, mm: [51, 51], maxKb: 300, minKb: 10, head: { size: 0.6, top: 0.1 }, bg: "#ffffff", source: INDIA },
  { key: "us", use: "photo", w: 600, h: 600, mm: [51, 51], maxKb: 240, head: { size: 0.6, top: 0.1 }, bg: "#ffffff", source: US },
];
export type PresetKey = "job" | "sign" | "passport" | "stamp" | "epassportChild" | "schengen" | "india" | "us";
export const presetOf = (key: string) => PRESETS.find((p) => p.key === key);

export const SIDE = [16, 6000] as const;
export const clampSize = (v: number) => Math.max(SIDE[0], Math.min(SIDE[1], Math.round(v) || SIDE[0]));
