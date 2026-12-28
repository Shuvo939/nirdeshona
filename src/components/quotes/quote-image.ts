"use client";

/*
 * Draws a quote as a square-ish PNG (1080 × 1350, the shape social feeds show in full) and
 * downloads it. Text is laid out with the site's own Bengali font so it shapes correctly.
 */
const W = 1080;
const H = 1350;
const PAD = 110;

function lines(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n+/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > max && line) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);
  }
  return out;
}

export async function quoteImage(q: { text: string; author: string; source: string | null }, brand: { name: string; url: string }, dark: boolean, note: string | null = null): Promise<Blob | null> {
  const family = `"Hind Siliguri", system-ui, sans-serif`;
  try {
    await Promise.all([document.fonts.load(`700 60px "Hind Siliguri"`, q.text), document.fonts.load(`500 36px "Hind Siliguri"`, q.author)]);
  } catch {
    /* fall back to whatever font is there */
  }
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) return null;

  const bg = dark ? "#0c0c0d" : "#fafafa";
  const fg = dark ? "#ffffff" : "#0a0a0a";
  const soft = dark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.55)";
  const line = dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.045)";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // Drafting grid, as behind the site's page headers.
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 90) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = 0; y <= H; y += 90) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();
  // Soft glow in a corner.
  const g = ctx.createRadialGradient(W - 120, 140, 10, W - 120, 140, 520);
  g.addColorStop(0, "rgba(184,69,63,0.18)");
  g.addColorStop(1, "rgba(184,69,63,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Fit the quote: the largest size whose lines fit the space between the header and the footer.
  const areaTop = PAD + 60;
  const areaBottom = H - PAD - 110;
  const authorH = 70 + (q.source ? 40 : 0) + (note ? 44 : 0);
  let size = 84;
  let ls: string[] = [];
  for (; size >= 30; size -= 2) {
    ctx.font = `700 ${size}px ${family}`;
    ls = lines(ctx, q.text, W - PAD * 2);
    if (180 + ls.length * size * 1.55 + 40 + authorH <= areaBottom - areaTop) break;
  }
  const lh = size * 1.55;
  // Centre the whole block (mark, text, author) vertically.
  const blockH = 180 + ls.length * lh + 40 + authorH;
  let y = areaTop + Math.max(0, (areaBottom - areaTop - blockH) / 2);

  // Opening mark.
  ctx.fillStyle = "#b8453f";
  ctx.font = `700 220px Georgia, serif`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText("“", PAD - 14, y + 170);
  y += 180;

  ctx.fillStyle = fg;
  ctx.font = `700 ${size}px ${family}`;
  y += size;
  for (const l of ls) {
    ctx.fillText(l, PAD, y);
    y += lh;
  }

  // Author and source.
  y += 40 - lh + size * 0.9;
  ctx.fillStyle = "#b8453f";
  ctx.fillRect(PAD, y - 12, 56, 5);
  ctx.fillStyle = fg;
  ctx.font = `600 40px ${family}`;
  ctx.fillText(q.author, PAD + 76, y);
  if (q.source) {
    ctx.fillStyle = soft;
    ctx.font = `400 32px ${family}`;
    ctx.fillText(q.source.length > 48 ? `${q.source.slice(0, 47)}…` : q.source, PAD + 76, y + 50);
  }
  // A picture travels without the page: an unsure source is said on it too.
  if (note) {
    ctx.fillStyle = soft;
    ctx.font = `400 28px ${family}`;
    ctx.fillText(note, PAD + 76, y + (q.source ? 94 : 50));
  }

  // Footer.
  ctx.fillStyle = soft;
  ctx.font = `600 34px ${family}`;
  ctx.fillText(brand.name, PAD, H - PAD + 10);
  ctx.textAlign = "right";
  ctx.font = `400 30px ${family}`;
  ctx.fillText(brand.url, W - PAD, H - PAD + 10);

  return new Promise((r) => c.toBlob((b) => r(b), "image/png"));
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
