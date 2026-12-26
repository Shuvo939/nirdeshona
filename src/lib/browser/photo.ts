/*
 * A photo picked for the AI tutor: made smaller in the browser (at most 1400 px, JPEG) before it is sent, with a
 * small thumbnail for the conversation kept on this device. The photo itself is stored nowhere.
 */
export type Photo = { /** base64 without the data: prefix */ data: string; /** data: URL, about 5 KB */ thumb: string };

function draw(img: ImageBitmap, max: number, quality: number): string {
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  const g = c.getContext("2d")!;
  // Transparent pictures (screenshots, drawings) get a white page behind them.
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}

/** Null when the file is not a picture this browser can read. */
export async function readPhoto(file: File): Promise<Photo | null> {
  try {
    const img = await createImageBitmap(file, { imageOrientation: "from-image" });
    const full = draw(img, 1400, 0.82);
    const thumb = draw(img, 220, 0.6);
    img.close();
    return { data: full.slice(full.indexOf(",") + 1), thumb };
  } catch {
    return null;
  }
}
