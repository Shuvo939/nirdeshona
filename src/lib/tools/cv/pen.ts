/*
 * A line drawn by hand as a shape that is thicker where the hand was slow, as a pen on paper is (pure).
 * With a real pen its pressure decides. Returns an SVG path to be filled.
 */
export type Dot = { x: number; y: number; /** Milliseconds. */ t: number; /** 0 to 1 from a pen; null from a finger or a mouse. */ p: number | null };

const f = (n: number) => n.toFixed(1);
const disc = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;

export function strokePath(dots: Dot[], width: number): string {
  if (!dots.length) return "";
  if (dots.length < 3) return dots.map((d) => disc(d.x, d.y, width * 0.6)).join("");
  // Smoothed twice: a mouse is jerky.
  let pts = dots;
  for (let n = 0; n < 2; n++) pts = pts.map((d, i) => (i && i < pts.length - 1 ? { ...d, x: (pts[i - 1].x + 2 * d.x + pts[i + 1].x) / 4, y: (pts[i - 1].y + 2 * d.y + pts[i + 1].y) / 4 } : d));
  let w = width * 0.7;
  const half = pts.map((d, i) => {
    const b = pts[Math.max(0, i - 1)];
    const speed = Math.hypot(d.x - b.x, d.y - b.y) / Math.max(1, d.t - b.t);
    const want = d.p !== null ? width * (0.3 + d.p * 1.2) : width * Math.max(0.35, 1.15 - speed * 0.16);
    w += (want - w) * 0.25;
    // It starts and ends thin.
    return (w * Math.min(1, 0.45 + i * 0.12, 0.45 + (pts.length - 1 - i) * 0.12)) / 2;
  });
  const out: string[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const far = Math.hypot(b.x - a.x, b.y - a.y);
    out.push(disc(b.x, b.y, half[i]));
    if (far < 0.5) continue;
    const [nx, ny] = [-(b.y - a.y) / far, (b.x - a.x) / far];
    // Turned the same way as the discs, so where they lie over each other nothing is cut out.
    out.push(`M${f(a.x + nx * half[i - 1])} ${f(a.y + ny * half[i - 1])}L${f(b.x + nx * half[i])} ${f(b.y + ny * half[i])}L${f(b.x - nx * half[i])} ${f(b.y - ny * half[i])}L${f(a.x - nx * half[i - 1])} ${f(a.y - ny * half[i - 1])}Z`);
  }
  return out.join("");
}
