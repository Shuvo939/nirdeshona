/** Made small enough to keep; what is see-through stays so. */
export async function logoUrl(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 420 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const png = c.toDataURL("image/png");
  return png.length < 390_000 ? png : c.toDataURL("image/jpeg", 0.8);
}
