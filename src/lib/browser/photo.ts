import { jpegOf } from "./picture";

/*
 * A photo picked for the AI tutor: made smaller in the browser (at most 1400 px, JPEG) before it is sent, with a
 * small thumbnail for the conversation kept on this device. The photo itself is stored nowhere.
 */
export type Photo = { /** base64 without the data: prefix */ data: string; /** data: URL, about 5 KB */ thumb: string };

export function photoOf(c: HTMLCanvasElement): Photo {
  const full = jpegOf(c, 1400, 0.82);
  return { data: full.slice(full.indexOf(",") + 1), thumb: jpegOf(c, 220, 0.6) };
}
