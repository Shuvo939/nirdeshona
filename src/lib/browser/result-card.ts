/*
 * A result as a picture, drawn on this device: the browser joins the Bangla letters itself. The last line always
 * says that the person worked it out: it must never pass for a board's or a university's paper.
 */
export type CardData = { title: string; name: string; label: string; value: string; sub: string; lines: [name: string, value: string][]; note: string };

export async function drawResultCard(d: CardData, dark = false): Promise<Blob> {
  const W = 1080;
  const P = 72;
  const lines = d.lines.slice(0, 16);
  const cols = lines.length > 6 ? 2 : 1;
  const rows = Math.ceil(lines.length / cols);
  const H = 470 + (d.name ? 56 : 0) + rows * 66 + 130;
  const c = document.createElement("canvas");
  [c.width, c.height] = [W, H];
  const g = c.getContext("2d")!;
  const family = getComputedStyle(document.body).fontFamily;
  const font = (px: number, weight = 400) => (g.font = `${weight} ${px}px ${family}`);
  await Promise.all([document.fonts.load(`700 40px ${family}`), document.fonts.load(`400 30px ${family}`)]).catch(() => {});
  const ink = dark ? "#f4f4f5" : "#18181b";
  const soft = dark ? "#a1a1aa" : "#71717a";
  const line = dark ? "#33363d" : "#e4e4e7";
  g.fillStyle = dark ? "#1b1d22" : "#ffffff";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#15803d";
  g.fillRect(0, 0, W, 14);
  /** Cut with "…" where it doesn't fit. */
  const text = (s: string, x: number, y: number, max: number, align: CanvasTextAlign = "left") => {
    g.textAlign = align;
    let t = s;
    if (g.measureText(t).width > max) {
      const parts = [...new Intl.Segmenter("bn").segment(s)].map((p) => p.segment);
      while (parts.length > 1 && g.measureText(`${parts.join("")}…`).width > max) parts.pop();
      t = `${parts.join("").trimEnd()}…`;
    }
    g.fillText(t, x, y);
  };
  let y = 104;
  g.fillStyle = ink;
  font(42, 700);
  text(d.title, P, y, W - 2 * P);
  if (d.name) {
    y += 56;
    g.fillStyle = soft;
    font(34, 400);
    text(d.name, P, y, W - 2 * P);
  }
  y += 200;
  g.fillStyle = ink;
  font(190, 700);
  text(d.value, P - 6, y, W - 2 * P);
  const wide = g.measureText(d.value).width;
  g.fillStyle = "#15803d";
  if (dark) g.fillStyle = "#4ade80";
  font(44, 700);
  text(d.label, P + wide + 28, y, W - 2 * P - wide - 28);
  y += 62;
  g.fillStyle = soft;
  font(32, 400);
  text(d.sub, P, y, W - 2 * P);
  y += 40;
  const gap = 56;
  const cw = (W - 2 * P - (cols - 1) * gap) / cols;
  lines.forEach(([name, value], i) => {
    const x = P + Math.floor(i / rows) * (cw + gap);
    const at = y + (i % rows) * 66;
    g.fillStyle = line;
    g.fillRect(x, at, cw, 2);
    font(32, 700);
    g.fillStyle = ink;
    text(value, x + cw, at + 44, 260, "right");
    const vw = g.measureText(value).width;
    font(32, 400);
    text(name, x, at + 44, cw - vw - 20);
  });
  y += rows * 66;
  g.fillStyle = line;
  g.fillRect(P, y, W - 2 * P, 2);
  font(27, 400);
  g.fillStyle = soft;
  text(d.note, P, H - 48, W - 2 * P - 260);
  g.fillStyle = ink;
  font(27, 700);
  text("nirdeshona.com", W - P, H - 48, 250, "right");
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/png"));
}
