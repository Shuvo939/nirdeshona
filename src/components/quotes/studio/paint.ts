import type { Back, Design } from "@/lib/quotes/studio/catalog";
import { alpha, mix } from "@/lib/quotes/studio/rules";

/*
 * Backgrounds and ornaments of the picture studio, all drawn here by our own code (photos: catalog.ts says
 * whose). Units are the picture's own (W × H); `u` is a thousand-and-eightieth of its shorter side.
 */

type Ctx = CanvasRenderingContext2D;
/** Space the ground or an ornament takes at the edges, in u. */
export type Inset = { x: number; top: number; bottom: number; left?: number };

/** The same "chance" every time: a picture must not change between the preview and the saved file. */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

let grain: HTMLCanvasElement | null = null;
function noise(ctx: Ctx, W: number, H: number, a: number) {
  if (!grain) {
    grain = document.createElement("canvas");
    grain.width = grain.height = 220;
    const g = grain.getContext("2d")!;
    const im = g.createImageData(220, 220);
    const r = dice(7);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = r() < 0.5 ? 0 : 255;
      im.data.set([v, v, v, r() * 90], i);
    }
    g.putImageData(im, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = ctx.createPattern(grain, "repeat")!;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, a));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

const at = (ctx: Ctx, x: number, y: number, turn: number, draw: () => void) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  draw();
  ctx.restore();
};
function disc(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}
/** A petal from the origin upward. */
function petal(ctx: Ctx, len: number, w: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(w, -len * 0.3, w * 0.8, -len * 0.75, 0, -len);
  ctx.bezierCurveTo(-w * 0.8, -len * 0.75, -w, -len * 0.3, 0, 0);
}
function ring(ctx: Ctx, n: number, r: number, draw: (i: number) => void, from = 0) {
  for (let i = 0; i < n; i++) at(ctx, 0, 0, from + (i * Math.PI * 2) / n, () => (ctx.translate(0, -r), draw(i)));
}

/** A round alpana, as painted on a courtyard floor. */
function medallion(ctx: Ctx, R: number, color: string) {
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = R * 0.016;
  disc(ctx, 0, 0, R * 0.06);
  ctx.fill();
  ring(ctx, 8, R * 0.09, () => (petal(ctx, R * 0.2, R * 0.055), ctx.fill()));
  disc(ctx, 0, 0, R * 0.34);
  ctx.stroke();
  ring(ctx, 16, R * 0.34, () => (disc(ctx, 0, -R * 0.045, R * 0.02), ctx.fill()));
  ring(ctx, 16, R * 0.42, (i) => (petal(ctx, R * 0.24, R * 0.075), i % 2 ? ctx.stroke() : ctx.fill()));
  disc(ctx, 0, 0, R * 0.7);
  ctx.lineWidth = R * 0.022;
  ctx.stroke();
  ctx.lineWidth = R * 0.016;
  ring(ctx, 24, R * 0.7, () => {
    ctx.beginPath();
    ctx.arc(0, -R * 0.055, R * 0.055, Math.PI * 0.05, Math.PI * 0.95, true);
    ctx.stroke();
  });
  ring(ctx, 24, R * 0.86, (i) => {
    if (i % 2) disc(ctx, 0, -R * 0.03, R * 0.018);
    else petal(ctx, R * 0.13, R * 0.04);
    ctx.fill();
  });
}

/** One stitched flower of a kantha. */
function stitched(ctx: Ctx, x: number, y: number, r: number) {
  at(ctx, x, y, 0, () => {
    ring(ctx, 8, r * 0.26, () => (petal(ctx, r * 0.74, r * 0.2), ctx.stroke()));
    disc(ctx, 0, 0, r * 0.15);
    ctx.fill();
  });
}

/** Even steps along a side, corners included. */
function along(len: number, edge: number, step: number) {
  const n = Math.max(2, Math.round((len - edge * 2) / step));
  return Array.from({ length: n + 1 }, (_, i) => edge + ((len - edge * 2) * i) / n);
}

/** A many-coloured flower of the rickshaw painters. */
function bloom(ctx: Ctx, r: number, outer: string, inner: string) {
  ring(ctx, 9, r * 0.2, () => {
    petal(ctx, r * 0.8, r * 0.27);
    ctx.fillStyle = outer;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = r * 0.035;
    ctx.stroke();
  });
  ring(ctx, 9, r * 0.1, () => (petal(ctx, r * 0.46, r * 0.15), (ctx.fillStyle = inner), ctx.fill()), 0.35);
  disc(ctx, 0, 0, r * 0.17);
  ctx.fillStyle = "#ffd23f";
  ctx.fill();
}
function leaf(ctx: Ctx, len: number, w: number, fill: string, vein: string) {
  petal(ctx, len, w);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = vein;
  ctx.lineWidth = len * 0.022;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -len * 0.82);
  ctx.stroke();
}

function star8(ctx: Ctx, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const d = i % 2 ? r * 0.765 : r;
    ctx[i ? "lineTo" : "moveTo"](Math.sin(a) * d, -Math.cos(a) * d);
  }
  ctx.closePath();
}

const PATTERNS: Record<string, (ctx: Ctx, W: number, H: number, u: number, b: Back) => void> = {
  kantha(ctx, W, H, u, b) {
    ctx.strokeStyle = alpha(b.fg, 0.13);
    ctx.lineCap = "round";
    ctx.lineWidth = 3 * u;
    // Rows of running stitch over the whole cloth.
    ctx.setLineDash([15 * u, 13 * u]);
    for (let y = 172 * u, i = 0; y < H - 160 * u; y += 26 * u, i++) {
      ctx.lineDashOffset = i % 2 ? 14 * u : 0;
      ctx.beginPath();
      ctx.moveTo(160 * u, y);
      ctx.lineTo(W - 160 * u, y);
      ctx.stroke();
    }
    ctx.lineDashOffset = 0;
    ctx.strokeStyle = ctx.fillStyle = b.accent;
    ctx.lineWidth = 4.5 * u;
    ctx.setLineDash([22 * u, 13 * u]);
    for (const m of [32, 130]) ctx.strokeRect(m * u, m * u, W - m * 2 * u, H - m * 2 * u);
    ctx.setLineDash([]);
    ctx.lineWidth = 3 * u;
    const e = 81 * u;
    const xs = along(W, e, 98 * u);
    const ys = along(H, e, 98 * u);
    for (const y of [e, H - e]) xs.forEach((x) => stitched(ctx, x, y, 36 * u));
    for (const x of [e, W - e]) ys.slice(1, -1).forEach((y) => stitched(ctx, x, y, 36 * u));
  },
  jamdani(ctx, W, H, u, b) {
    const s = 90 * u;
    ctx.fillStyle = alpha(b.accent, 0.13);
    for (let y = 0, j = 0; y < H + s; y += s * 0.62, j++)
      for (let x = j % 2 ? s / 2 : 0; x < W + s; x += s) {
        at(ctx, x, y, Math.PI / 4, () => {
          for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ctx.fillRect(a * 8 * u - 6 * u, c * 8 * u - 6 * u, 12 * u, 12 * u);
        });
      }
    // The woven border, above and below.
    for (const [y0, dir] of [[0, 1], [H, -1]] as const) {
      ctx.save();
      ctx.translate(0, y0);
      ctx.scale(1, dir);
      ctx.fillStyle = b.accent;
      ctx.fillRect(0, 0, W, 104 * u);
      ctx.fillStyle = b.bg;
      const n = Math.round(W / (72 * u));
      const w = W / n;
      for (let i = 0; i < n; i++) {
        ctx.beginPath();
        ctx.moveTo((i + 0.5) * w, 14 * u);
        ctx.lineTo((i + 0.93) * w, 50 * u);
        ctx.lineTo((i + 0.5) * w, 86 * u);
        ctx.lineTo((i + 0.07) * w, 50 * u);
        ctx.fill();
        ctx.fillStyle = b.accent;
        at(ctx, (i + 0.5) * w, 50 * u, Math.PI / 4, () => ctx.fillRect(-9 * u, -9 * u, 18 * u, 18 * u));
        ctx.fillStyle = b.bg;
      }
      ctx.fillStyle = b.accent;
      ctx.fillRect(0, 112 * u, W, 5 * u);
      for (let i = 0; i < n * 2; i++) {
        ctx.beginPath();
        ctx.moveTo((i * w) / 2, 117 * u);
        ctx.lineTo(((i + 0.5) * w) / 2, 140 * u);
        ctx.lineTo(((i + 1) * w) / 2, 117 * u);
        ctx.fill();
      }
      ctx.restore();
    }
  },
  alpona(ctx, W, H, u, b) {
    noise(ctx, W, H, 0.12);
    for (const [x, y] of [[0, 0], [W, H]]) at(ctx, x, y, 0, () => medallion(ctx, 330 * u, alpha(b.accent, 0.95)));
    // Small feet of rice paste in the other corners.
    ctx.fillStyle = alpha(b.accent, 0.9);
    for (const [x, y, t] of [[W, 0, 0], [0, H, Math.PI]] as const)
      at(ctx, x, y, t, () => {
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5 - i; j++) (disc(ctx, -(46 + j * 40) * u, (46 + i * 40) * u, (9 - (i + j)) * u), ctx.fill());
      });
  },
  rickshaw(ctx, W, H, u, b) {
    // Rays from the middle.
    ctx.fillStyle = alpha("#ffffff", 0.07);
    const R = Math.hypot(W, H);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      ctx.beginPath();
      ctx.moveTo(W / 2, H / 2);
      ctx.lineTo(W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R);
      ctx.lineTo(W / 2 + Math.cos(a + Math.PI / 16) * R, H / 2 + Math.sin(a + Math.PI / 16) * R);
      ctx.fill();
    }
    const strip = (m: number, w: number, c: string) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = w * u;
      ctx.strokeRect((m + w / 2) * u, (m + w / 2) * u, W - (m * 2 + w) * u, H - (m * 2 + w) * u);
    };
    strip(0, 34, "#e4326f");
    strip(34, 10, "#ffd23f");
    strip(44, 20, "#ffffff");
    ctx.fillStyle = "#e4326f";
    for (const y of [54 * u, H - 54 * u]) along(W, 54 * u, 34 * u).forEach((x) => (disc(ctx, x, y, 6.5 * u), ctx.fill()));
    for (const x of [54 * u, W - 54 * u]) along(H, 54 * u, 34 * u).forEach((y) => (disc(ctx, x, y, 6.5 * u), ctx.fill()));
    strip(64, 5, "#ffd23f");
    const corner = (x: number, y: number, sx: number, sy: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      for (const [a, l] of [[1.75, 250], [2.15, 190], [2.95, 250], [2.55, 190], [2.35, 235]] as const) at(ctx, 96 * u, 96 * u, a, () => leaf(ctx, l * u, 40 * u, l === 235 ? "#ffd23f" : l > 200 ? "#2fa84f" : "#8fd14f", "#0b5a35"));
      at(ctx, 210 * u, 92 * u, 0.4, () => bloom(ctx, 66 * u, "#ff9f1c", "#e4326f"));
      at(ctx, 92 * u, 210 * u, 0.9, () => bloom(ctx, 66 * u, "#ffffff", "#ff5d8f"));
      at(ctx, 112 * u, 112 * u, 0, () => bloom(ctx, 104 * u, "#e4326f", "#ff9f1c"));
      ctx.restore();
    };
    corner(0, 0, 1, 1);
    corner(W, 0, -1, 1);
    corner(0, H, 1, -1);
    corner(W, H, -1, -1);
    void b;
  },
  stars8(ctx, W, H, u, b) {
    const s = 180 * u;
    ctx.lineWidth = 2.4 * u;
    const nx = Math.max(2, Math.round(W / s));
    const w = W / nx;
    const ny = Math.ceil(H / w);
    const y0 = (H - ny * w) / 2;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const y = y0 + j * w;
        // Strong at the edges, a breath in the middle where the words are.
        const far = Math.max(Math.abs(y - H / 2) / (H / 2), Math.abs(i * w - W / 2) / (W / 2) - 0.1);
        ctx.strokeStyle = alpha(b.accent, 0.07 + 0.3 * Math.max(0, far - 0.55));
        at(ctx, i * w, y, 0, () => {
          star8(ctx, w * 0.5);
          ctx.stroke();
          star8(ctx, w * 0.27);
          ctx.stroke();
          ring(ctx, 8, w * 0.27, () => (ctx.beginPath(), ctx.moveTo(0, 0), ctx.lineTo(0, -w * 0.115), ctx.stroke()), Math.PI / 8);
        });
      }
  },
  grid(ctx, W, H, u, b) {
    ctx.strokeStyle = alpha(b.fg, 0.06);
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    const s = W / Math.round(W / (90 * u));
    for (let x = s; x < W - 1; x += s) (ctx.moveTo(x, 0), ctx.lineTo(x, H));
    for (let y = s; y < H; y += s) (ctx.moveTo(0, y), ctx.lineTo(W, y));
    ctx.stroke();
    glow(ctx, W - 80 * u, 100 * u, 640 * u, b.accent, 0.34);
    glow(ctx, 0, H, 560 * u, "#6a7bff", 0.2);
  },
  waves(ctx, W, H, u, b) {
    const r = 74 * u;
    const top = H - 330 * u;
    // The sun going down behind the water.
    glow(ctx, W * 0.86, top + 30 * u, 300 * u, "#ffffff", 0.8);
    disc(ctx, W * 0.86, top + 30 * u, 92 * u);
    ctx.fillStyle = "#e9654f";
    ctx.fill();
    ctx.lineWidth = 4 * u;
    for (let y = top, j = 0; y < H + r; y += r * 0.5, j++)
      for (let x = j % 2 ? 0 : -r; x < W + r; x += r * 2) {
        const a = Math.min(1, (y - top) / (260 * u) + 0.18);
        disc(ctx, x + r, y + r, r);
        ctx.fillStyle = b.bg;
        ctx.fill();
        ctx.strokeStyle = alpha(b.accent, 0.62 * a);
        for (const k of [0.97, 0.68, 0.38]) (disc(ctx, x + r, y + r, r * k), ctx.stroke());
      }
  },
  flag(ctx, W, H, u) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#006a4e");
    g.addColorStop(1, "#00402f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    disc(ctx, W / 2, H * 0.44, Math.min(W * 0.4, H * 0.33));
    ctx.fillStyle = "#c5162e";
    ctx.fill();
    noise(ctx, W, H, 0.1);
    // Folds of the cloth.
    for (const [x, a] of [[0.18, 0.1], [0.55, 0.12], [0.9, 0.1]] as const) {
      const f = ctx.createLinearGradient(W * (x - 0.14), 0, W * (x + 0.14), 90 * u);
      f.addColorStop(0, "rgba(0,0,0,0)");
      f.addColorStop(0.5, `rgba(0,0,0,${a})`);
      f.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = f;
      ctx.fillRect(0, 0, W, H);
    }
  },
  oldpage(ctx, W, H, u, b) {
    const r = dice(41);
    for (let i = 0; i < 26; i++) glow(ctx, r() * W, r() * H, (120 + r() * 260) * u, r() < 0.5 ? "#fff3d2" : "#b98a4b", 0.13);
    noise(ctx, W, H, 0.22);
    // Foxing, and brown edges.
    for (let i = 0; i < 46; i++) glow(ctx, r() * W, r() * H, (3 + r() * 12) * u, "#7a4a1c", 0.3);
    const e = 190 * u;
    for (const [x0, y0, x1, y1] of [[0, 0, e, 0], [W, 0, W - e, 0], [0, 0, 0, e], [0, H, 0, H - e]]) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, alpha("#6d431a", 0.46));
      g.addColorStop(0.35, alpha("#8a5a26", 0.17));
      g.addColorStop(1, alpha("#8a5a26", 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.strokeStyle = alpha("#6d431a", 0.12);
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.52);
    ctx.lineTo(W, H * 0.515);
    ctx.stroke();
    void b;
  },
  ruled(ctx, W, H, u, b) {
    noise(ctx, W, H, 0.07);
    ctx.strokeStyle = alpha(b.accent, 0.6);
    ctx.lineWidth = 3 * u;
    for (const x of [134, 142]) {
      ctx.beginPath();
      ctx.moveTo(x * u, 0);
      ctx.lineTo(x * u, H);
      ctx.stroke();
    }
    for (const y of along(H, 150 * u, 520 * u)) {
      disc(ctx, 64 * u, y, 23 * u);
      ctx.fillStyle = "#d8d3c5";
      ctx.fill();
      ctx.save();
      ctx.clip();
      disc(ctx, 68 * u, y + 5 * u, 23 * u);
      ctx.fillStyle = "#bdb6a4";
      ctx.fill();
      ctx.restore();
    }
  },
  kraft(ctx, W, H, u) {
    const r = dice(11);
    noise(ctx, W, H, 0.3);
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = r() < 0.5 ? "rgba(90,52,18,0.16)" : "rgba(255,235,200,0.2)";
      ctx.lineWidth = 2 * u;
      const [x, y] = [r() * W, r() * H];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * 44 * u, y + (r() - 0.5) * 16 * u);
      ctx.stroke();
    }
    // A sheet pinned on the board.
    const m = 74 * u;
    at(ctx, W / 2, H / 2, -0.008, () => {
      ctx.save();
      ctx.shadowColor = "rgba(60,30,5,0.42)";
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = "#fffdf6";
      ctx.fillRect(-W / 2 + m, -H / 2 + m, W - m * 2, H - m * 2);
      ctx.restore();
      ctx.strokeStyle = "#b3312c";
      ctx.lineWidth = 5 * u;
      ctx.strokeRect(-W / 2 + m + 26 * u, -H / 2 + m + 26 * u, W - m * 2 - 52 * u, H - m * 2 - 52 * u);
      ctx.strokeStyle = "#1d6b4c";
      ctx.lineWidth = 2.5 * u;
      ctx.strokeRect(-W / 2 + m + 38 * u, -H / 2 + m + 38 * u, W - m * 2 - 76 * u, H - m * 2 - 76 * u);
    });
    for (const [x, y, t] of [[m + 26 * u, m + 20 * u, -0.7], [W - m - 26 * u, m + 20 * u, 0.7]] as const)
      at(ctx, x, y, t, () => {
        ctx.fillStyle = "rgba(255,214,110,0.86)";
        ctx.fillRect(-92 * u, -27 * u, 184 * u, 54 * u);
      });
  },
  wash(ctx, W, H, u) {
    const r = dice(5);
    const blot = (x: number, y: number, R: number, c: string) => {
      for (let k = 0; k < 7; k++) {
        ctx.beginPath();
        const n = 14;
        const p = Array.from({ length: n }, (_, i) => {
          const a = (i * Math.PI * 2) / n;
          const d = R * (0.62 + r() * 0.42);
          return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.86];
        });
        ctx.moveTo((p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2);
        for (let i = 0; i < n; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[(i + 1) % n][0]) / 2, (p[i][1] + p[(i + 1) % n][1]) / 2);
        ctx.fillStyle = alpha(c, 0.085);
        ctx.fill();
      }
    };
    blot(W * 0.02, H * 0.03, 430 * u, "#ef8a6b");
    blot(W * 0.36, -20 * u, 300 * u, "#f3b95f");
    blot(W, H * 0.12, 250 * u, "#f09aa9");
    blot(W * 0.98, H * 0.97, 470 * u, "#4d8fb8");
    blot(W * 0.6, H + 10 * u, 330 * u, "#53b0a0");
    blot(0, H * 0.9, 220 * u, "#8f7cc0");
    noise(ctx, W, H, 0.08);
  },
};

const BACK_INSET: Record<string, Inset> = {
  kantha: { x: 172, top: 176, bottom: 168 },
  jamdani: { x: 96, top: 196, bottom: 176 },
  alpona: { x: 120, top: 210, bottom: 150 },
  rickshaw: { x: 130, top: 250, bottom: 178 },
  waves: { x: 100, top: 110, bottom: 110 },
  ruled: { x: 84, left: 184, top: 96, bottom: 84 },
  kraft: { x: 160, top: 168, bottom: 150 },
  oldpage: { x: 122, top: 122, bottom: 112 },
};
const FRAME_INSET: Inset[] = [{ x: 128, top: 128, bottom: 118 }, { x: 134, top: 190, bottom: 124 }, { x: 128, top: 128, bottom: 118 }];
const DECO_INSET = {
  corner: [{ x: 112, top: 118, bottom: 108 }, { x: 112, top: 160, bottom: 112 }, { x: 104, top: 150, bottom: 104 }],
  flower: [{ x: 100, top: 214, bottom: 170 }, { x: 100, top: 100, bottom: 222 }, { x: 100, top: 172, bottom: 100 }],
  alpana: [{ x: 100, top: 236, bottom: 100 }, { x: 104, top: 226, bottom: 226 }, { x: 100, top: 130, bottom: 122 }],
} satisfies Record<string, Inset[]>;

/** The room left for the words, whatever is around them. */
export function insetOf(d: Pick<Design, "bg" | "deco">): Required<Inset> {
  const all: Inset[] = [{ x: 96, top: 100, bottom: 96 }];
  if (BACK_INSET[d.bg]) all.push(BACK_INSET[d.bg]);
  if (d.deco.frame) all.push(FRAME_INSET[d.deco.frame - 1]);
  for (const k of ["corner", "flower", "alpana"] as const) if (d.deco[k]) all.push(DECO_INSET[k][d.deco[k]! - 1]);
  const x = Math.max(...all.map((i) => i.x));
  return { x, top: Math.max(...all.map((i) => i.top)), bottom: Math.max(...all.map((i) => i.bottom)), left: Math.max(x, ...all.map((i) => i.left ?? 0)) };
}

/** Blurred by drawing small and large again: works in every browser and costs next to nothing. */
function photo(ctx: Ctx, W: number, H: number, img: CanvasImageSource & { width: number; height: number }, focus: number, blur: number, k: number) {
  const r = Math.max(W / img.width, H / img.height);
  const [w, h] = [W / r, H / r];
  const [sx, sy] = [(img.width - w) * focus, (img.height - h) / 2];
  if (blur < 4) return ctx.drawImage(img, sx, sy, w, h, 0, 0, W, H);
  let c: HTMLCanvasElement | null = null;
  // Halved step by step, then grown the same way: smooth, without squares.
  const end = Math.max(9, (W * Math.min(1, k)) / (1 + blur * 0.55));
  const sizes: number[] = [];
  for (let s = Math.min(W * k, 640); s > end; s /= 2) sizes.push(s);
  sizes.push(end);
  for (const s of [...sizes, ...sizes.slice(0, -1).reverse()]) {
    const n = document.createElement("canvas");
    n.width = Math.max(2, Math.round(s));
    n.height = Math.max(2, Math.round((s * H) / W));
    const g = n.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    if (c) g.drawImage(c, 0, 0, n.width, n.height);
    else g.drawImage(img, sx, sy, w, h, 0, 0, n.width, n.height);
    c = n;
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(c!, 0, 0, W, H);
}

/** The ground. `img`: the photo, when the ground is one (null: not here yet, its colour stands in). */
export function paintBack(ctx: Ctx, W: number, H: number, b: Back, o: { img?: (CanvasImageSource & { width: number; height: number }) | null; blur: number; dim: number; k: number }) {
  const u = Math.min(W, H) / 1080;
  ctx.fillStyle = b.bg;
  ctx.fillRect(0, 0, W, H);
  if (b.kind === "gradient") {
    const g = ctx.createLinearGradient(W * 0.1, 0, W * 0.9, H);
    const all = [b.bg, ...(b.to ?? [])];
    all.forEach((c, i) => g.addColorStop(i / (all.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    glow(ctx, W * 0.9, H * 0.08, 620 * u, mix(b.to?.at(-1) ?? b.bg, "#ffffff", 0.5), 0.3);
    glow(ctx, W * 0.05, H * 0.95, 560 * u, b.bg, 0.45);
  } else if (b.kind === "photo") {
    if (o.img) photo(ctx, W, H, o.img, b.at ?? 0.5, o.blur, o.k);
    if (o.dim) {
      ctx.fillStyle = `rgba(8,9,12,${(o.dim / 100) * 0.9})`;
      ctx.fillRect(0, 0, W, H);
    }
  } else PATTERNS[b.id]?.(ctx, W, H, u, b);
}

/** Lines of the notebook, under the words wherever those stand. */
export function paintRules(ctx: Ctx, W: number, H: number, first: number, step: number, color: string, u: number) {
  if (step < 8 * u) return;
  ctx.strokeStyle = alpha(color, 0.17);
  ctx.lineWidth = 2.4 * u;
  ctx.beginPath();
  for (let y = first % step; y < H; y += step) (ctx.moveTo(0, y), ctx.lineTo(W, y));
  ctx.stroke();
}

// Ornaments ---------------------------------------------------------------------------------------------------

/** An opening quotation mark, `s` high, its top left at the origin. */
export function quoteMark(ctx: Ctx, s: number) {
  for (const x of [0, s * 0.62]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 0.44, 0);
    ctx.bezierCurveTo(x + s * 0.14, s * 0.1, x, s * 0.34, x, s * 0.66);
    ctx.arc(x + s * 0.24, s * 0.72, s * 0.24, Math.PI, Math.PI * 1.62, true);
    ctx.bezierCurveTo(x + s * 0.2, s * 0.36, x + s * 0.3, s * 0.18, x + s * 0.5, s * 0.09);
    ctx.closePath();
    ctx.fill();
  }
}
export const MARK_WIDTH = 1.1;

/** The divider between the words and the name, its middle (or left end) at the origin. */
export function divider(ctx: Ctx, form: number, u: number, color: string, centred: boolean) {
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = 3.5 * u;
  const w = 210 * u;
  ctx.save();
  if (!centred) ctx.translate(w / 2, 0);
  ctx.beginPath();
  if (form === 1) (ctx.moveTo(-w * 0.28, 0), ctx.lineTo(w * 0.28, 0), (ctx.lineWidth = 6 * u), ctx.stroke());
  else if (form === 2) {
    for (const s of [-1, 1]) (ctx.moveTo(s * 26 * u, 0), ctx.lineTo((s * w) / 2, 0));
    ctx.stroke();
    at(ctx, 0, 0, Math.PI / 4, () => ctx.fillRect(-9 * u, -9 * u, 18 * u, 18 * u));
  } else {
    for (const s of [-1, 1]) {
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * 30 * u, -34 * u, s * 66 * u, 30 * u, s * 100 * u, 0);
      ctx.bezierCurveTo(s * 118 * u, -20 * u, s * 94 * u, -30 * u, s * 88 * u, -14 * u);
    }
    ctx.stroke();
    disc(ctx, 0, 0, 7 * u);
    ctx.fill();
  }
  ctx.restore();
}

function lotus(ctx: Ctx, r: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.03;
  ctx.lineJoin = "round";
  for (const [a, l, w] of [[-1.25, 0.86, 0.17], [1.25, 0.86, 0.17], [-0.86, 0.95, 0.2], [0.86, 0.95, 0.2], [-0.44, 1, 0.22], [0.44, 1, 0.22], [0, 1.05, 0.24]])
    at(ctx, 0, 0, a, () => {
      petal(ctx, r * l, r * w);
      ctx.fillStyle = alpha(color, 0.16);
      ctx.fill();
      ctx.stroke();
    });
}
function branch(ctx: Ctx, u: number, color: string) {
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = 4 * u;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(70 * u, -60 * u, 120 * u, -150 * u, 128 * u, -270 * u);
  ctx.stroke();
  for (const [x, y, a, l] of [[36, -34, -0.7, 78], [54, -54, 1.5, 84], [84, -98, -0.55, 82], [98, -128, 1.35, 78], [116, -186, -0.5, 70], [121, -206, 1.1, 64], [128, -266, 0.15, 70]]) at(ctx, x * u, y * u, a, () => (petal(ctx, l * u, l * 0.23 * u), ctx.fill()));
}
function blossom(ctx: Ctx, r: number, color: string, heart: string) {
  ctx.fillStyle = color;
  ring(ctx, 5, 0, () => (petal(ctx, r, r * 0.5), ctx.fill()));
  ctx.fillStyle = heart;
  disc(ctx, 0, 0, r * 0.2);
  ctx.fill();
}
const curl = (ctx: Ctx, u: number) => {
  ctx.beginPath();
  ctx.moveTo(8 * u, 170 * u);
  ctx.bezierCurveTo(8 * u, 60 * u, 60 * u, 8 * u, 170 * u, 8 * u);
  ctx.moveTo(8 * u, 170 * u);
  ctx.bezierCurveTo(40 * u, 190 * u, 62 * u, 150 * u, 34 * u, 140 * u);
  ctx.moveTo(170 * u, 8 * u);
  ctx.bezierCurveTo(190 * u, 40 * u, 150 * u, 62 * u, 140 * u, 34 * u);
  ctx.moveTo(40 * u, 66 * u);
  ctx.bezierCurveTo(70 * u, 100 * u, 110 * u, 96 * u, 104 * u, 64 * u);
  ctx.bezierCurveTo(100 * u, 44 * u, 74 * u, 54 * u, 82 * u, 72 * u);
  ctx.stroke();
};
/** The same in all four corners. */
function corners(ctx: Ctx, W: number, H: number, m: number, draw: () => void, only?: number[]) {
  [[m, m, 1, 1], [W - m, m, -1, 1], [W - m, H - m, -1, -1], [m, H - m, 1, -1]].forEach(([x, y, sx, sy], i) => {
    if (only && !only.includes(i)) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    draw();
    ctx.restore();
  });
}

/** Frame, corners, flowers and alpana around the words. */
export function ornaments(ctx: Ctx, W: number, H: number, deco: Design["deco"], accent: string, fg: string) {
  const u = Math.min(W, H) / 1080;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = ctx.fillStyle = accent;
  const box = (m: number, w: number) => {
    ctx.lineWidth = w * u;
    ctx.strokeRect(m * u, m * u, W - m * 2 * u, H - m * 2 * u);
  };
  if (deco.frame === 1) {
    box(44, 4);
    box(58, 2);
    corners(ctx, W, H, 51 * u, () => at(ctx, 0, 0, Math.PI / 4, () => ctx.fillRect(-13 * u, -13 * u, 26 * u, 26 * u)));
  } else if (deco.frame === 2) {
    // An arch over the words, as over a door.
    for (const [m, w] of [[46, 5], [64, 2]]) {
      const top = m * u;
      const s = 210 * u;
      ctx.lineWidth = w * u;
      ctx.beginPath();
      ctx.moveTo(m * u, H - m * u);
      ctx.lineTo(m * u, top + s);
      ctx.bezierCurveTo(m * u, top + s * 0.36, W * 0.3, top + s * 0.46, W * 0.42, top + s * 0.18);
      ctx.quadraticCurveTo(W * 0.47, top + s * 0.08, W / 2, top - (m === 46 ? 16 : 10) * u);
      ctx.quadraticCurveTo(W * 0.53, top + s * 0.08, W * 0.58, top + s * 0.18);
      ctx.bezierCurveTo(W * 0.7, top + s * 0.46, W - m * u, top + s * 0.36, W - m * u, top + s);
      ctx.lineTo(W - m * u, H - m * u);
      ctx.closePath();
      ctx.stroke();
    }
  } else if (deco.frame === 3) {
    ctx.lineWidth = 26 * u;
    ctx.beginPath();
    ctx.roundRect(49 * u, 49 * u, W - 98 * u, H - 98 * u, 44 * u);
    ctx.stroke();
  }
  if (deco.corner === 1) {
    ctx.lineWidth = 9 * u;
    ctx.lineCap = "butt";
    corners(ctx, W, H, 54 * u, () => (ctx.beginPath(), ctx.moveTo(0, 130 * u), ctx.lineTo(0, 0), ctx.lineTo(130 * u, 0), ctx.stroke()));
  } else if (deco.corner === 2) {
    ctx.lineWidth = 5 * u;
    corners(ctx, W, H, 40 * u, () => curl(ctx, u));
  } else if (deco.corner === 3) {
    corners(ctx, W, H, 0, () => {
      disc(ctx, 0, 0, 150 * u);
      ctx.fill();
      ctx.strokeStyle = alpha(accent, 0.5);
      ctx.lineWidth = 10 * u;
      for (const r of [184, 216]) (disc(ctx, 0, 0, r * u), ctx.stroke());
    }, [1, 3]);
  }
  if (deco.flower === 1) {
    corners(ctx, W, H, 0, () => (at(ctx, 128 * u, 90 * u, Math.PI * 0.62, () => branch(ctx, u * 0.62, alpha(accent, 0.85))), at(ctx, 118 * u, 118 * u, 0.3, () => blossom(ctx, 54 * u, accent, "#ffd66b")), at(ctx, 196 * u, 96 * u, 0.9, () => blossom(ctx, 30 * u, mix(accent, "#ffffff", 0.35), "#ffd66b"))), [0, 2]);
  } else if (deco.flower === 2) {
    // Water lilies along the lower edge.
    at(ctx, W * 0.86, H + 6 * u, 0, () => lotus(ctx, 190 * u, accent));
    at(ctx, W * 0.66, H + 12 * u, 0, () => lotus(ctx, 116 * u, alpha(accent, 0.8)));
    at(ctx, W * 0.99, H + 14 * u, 0, () => lotus(ctx, 120 * u, alpha(accent, 0.7)));
  } else if (deco.flower === 3) {
    const r = dice(3);
    for (let i = 0; i < 15; i++) at(ctx, ((i + 0.2 + r() * 0.6) * W) / 15, (24 + r() * 100 * (i % 3 ? 1 : 0.4)) * u, r() * 6, () => blossom(ctx, (16 + r() * 22) * u, i % 3 ? accent : mix(accent, fg, 0.45), "#ffd66b"));
  }
  if (deco.alpana === 1) at(ctx, W / 2, 0, 0, () => medallion(ctx, 225 * u, accent));
  else if (deco.alpana === 2) corners(ctx, W, H, 0, () => medallion(ctx, 215 * u, accent));
  else if (deco.alpana === 3) {
    // A row of half rounds along the lower edge, under the address.
    const n = Math.round(W / (108 * u));
    const w = W / n;
    ctx.lineWidth = 4 * u;
    for (const y of [0, H])
      for (let i = 0; i < n; i++)
        at(ctx, (i + 0.5) * w, y, y ? 0 : Math.PI, () => {
          for (const k of [0.46, 0.3]) (ctx.beginPath(), ctx.arc(0, 0, w * k, Math.PI, 0), ctx.stroke());
          for (const a of [-0.9, -0.3, 0.3, 0.9]) at(ctx, 0, 0, a, () => (ctx.translate(0, -w * 0.5), petal(ctx, w * 0.2, w * 0.05), ctx.fill()));
          disc(ctx, 0, 0, w * 0.13);
          ctx.fill();
        });
  }
}
