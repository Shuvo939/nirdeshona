/** One picture on one A4 page, as a PDF: written by hand, so nobody downloads a library for it. */
export async function a4Pdf(jpeg: Blob, w: number, h: number): Promise<Blob> {
  const img = new Uint8Array(await jpeg.arrayBuffer());
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const at: number[] = [];
  let size = 0;
  const add = (x: string | Uint8Array) => {
    const b = typeof x === "string" ? enc.encode(x) : x;
    parts.push(b);
    size += b.length;
  };
  const obj = (n: number, body: () => void) => {
    at[n] = size;
    add(`${n} 0 obj\n`);
    body();
    add("\nendobj\n");
  };
  const page = "q 595.28 0 0 841.89 0 0 cm /Im Do Q";
  add("%PDF-1.4\n");
  obj(1, () => add("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => add("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
  obj(3, () => add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im 5 0 R >> >> /Contents 4 0 R >>"));
  obj(4, () => add(`<< /Length ${page.length} >>\nstream\n${page}\nendstream`));
  obj(5, () => {
    add(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`);
    add(img);
    add("\nendstream");
  });
  const xref = size;
  add(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((n) => `${String(at[n]).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}
