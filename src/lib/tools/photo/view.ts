import type { Box } from "./face";
import type { Head } from "./presets";

/*
 * What the frame shows of a photo (pure). The frame stands still; the photo is moved, turned and made bigger
 * behind it. Places are parts of the photo after its quarter turns, so they hold for any size of file.
 */
export type View = { /** Middle of the frame on the photo. */ x: number; y: number; /** How much of the photo's width the frame is wide. */ span: number; /** Quarter turns to the right. */ turn: 0 | 1 | 2 | 3; /** A small tilt, in degrees. */ tilt: number };
export type Size = { w: number; h: number };

export const turned = (p: Size, turn: number): Size => (turn % 2 ? { w: p.h, h: p.w } : p);

/** The widest span that leaves no bare edge, and the span that shows the whole photo. */
export function spans(p: Size, frame: Size, tilt = 0): { cover: number; whole: number } {
  const t = (Math.abs(tilt) * Math.PI) / 180;
  const ratio = frame.w / frame.h;
  // The upright box round a tilted frame, for a frame one unit wide.
  const bw = Math.cos(t) + Math.sin(t) / ratio;
  const bh = Math.sin(t) + Math.cos(t) / ratio;
  const cover = Math.min(1 / bw, p.h / p.w / bh);
  return { cover, whole: Math.max(1, (p.h / p.w) * ratio) };
}

/** Keeps a view sensible: not too near, not lost in emptiness, and without bare edges when it need not have any. */
export function clampView(v: View, photo: Size, frame: Size, loose = false): View {
  const p = turned(photo, v.turn);
  const { cover, whole } = spans(p, frame, v.tilt);
  const span = Math.min(Math.max(v.span, cover / 12), whole * (loose ? 1.6 : 1));
  if (loose || span > cover + 1e-6) return { ...v, span, x: Math.min(1, Math.max(0, v.x)), y: Math.min(1, Math.max(0, v.y)) };
  const t = (Math.abs(v.tilt) * Math.PI) / 180;
  const h = ((span * p.w) / frame.w) * frame.h;
  const halfX = (span * p.w * Math.cos(t) + h * Math.sin(t)) / 2 / p.w;
  const halfY = (span * p.w * Math.sin(t) + h * Math.cos(t)) / 2 / p.h;
  const hold = (at: number, half: number) => (half >= 0.5 ? 0.5 : Math.min(1 - half, Math.max(half, at)));
  return { ...v, span, x: hold(v.x, halfX), y: hold(v.y, halfY) };
}

export const coverView = (photo: Size, frame: Size, v: Pick<View, "turn" | "tilt"> = { turn: 0, tilt: 0 }): View => ({ ...v, x: 0.5, y: 0.5, span: spans(turned(photo, v.turn), frame, v.tilt).cover });
export const wholeView = (photo: Size, frame: Size, v: Pick<View, "turn" | "tilt"> = { turn: 0, tilt: 0 }): View => ({ ...v, x: 0.5, y: 0.5, span: spans(turned(photo, v.turn), frame).whole });

/** The box after quarter turns to the right. */
export function turnBox(b: Box, turn: number): Box {
  let o = b;
  for (let i = 0; i < turn; i++) o = { x: 1 - o.y - o.h, y: o.x, w: o.h, h: o.w };
  return o;
}

/** The detector's box goes from the forehead to the chin: the hair stands about a fifth of it higher. */
export const CROWN = 0.2;

/** The head at the size and height the rule asks for, in the middle. */
export function faceView(face: Box, photo: Size, frame: Size, head: Head, v: Pick<View, "turn" | "tilt"> = { turn: 0, tilt: 0 }, loose = false): View {
  const p = turned(photo, v.turn);
  const f = turnBox(face, v.turn);
  const crown = (f.y - CROWN * f.h) * p.h;
  const chin = (f.y + f.h) * p.h;
  const frameH = (chin - crown) / head.size;
  const top = crown - head.top * frameH;
  return clampView({ ...v, x: f.x + f.w / 2, y: (top + frameH / 2) / p.h, span: ((frameH / frame.h) * frame.w) / p.w }, photo, frame, loose);
}

/** Moves the photo by pixels on a frame drawn `width` pixels wide, along the tilt it has. */
export function moveView(v: View, dx: number, dy: number, width: number, photo: Size, frame: Size, loose = false): View {
  const p = turned(photo, v.turn);
  const k = (v.span * p.w) / width;
  const t = (-v.tilt * Math.PI) / 180;
  const mx = (dx * Math.cos(t) - dy * Math.sin(t)) * k;
  const my = (dx * Math.sin(t) + dy * Math.cos(t)) * k;
  return clampView({ ...v, x: v.x - mx / p.w, y: v.y - my / p.h }, photo, frame, loose);
}

type Ctx = Pick<CanvasRenderingContext2D, "translate" | "rotate" | "scale">;
/** Sets a drawing of `frame` size so that the photo, drawn at 0, 0 in its own size, falls where the view says. */
export function place(ctx: Ctx, v: View, photo: Size, frame: Size): void {
  const p = turned(photo, v.turn);
  const k = frame.w / (v.span * p.w);
  ctx.translate(frame.w / 2, frame.h / 2);
  ctx.rotate((v.tilt * Math.PI) / 180);
  ctx.scale(k, k);
  ctx.translate(-v.x * p.w, -v.y * p.h);
  if (v.turn === 1) ctx.translate(p.w, 0);
  if (v.turn === 2) ctx.translate(p.w, p.h);
  if (v.turn === 3) ctx.translate(0, p.h);
  ctx.rotate((v.turn * Math.PI) / 2);
}

/** The point of the photo (its own pixels, before turning) under a point of the frame. */
export function pointAt(v: View, photo: Size, frame: Size, X: number, Y: number): { x: number; y: number } {
  const p = turned(photo, v.turn);
  const k = (v.span * p.w) / frame.w;
  const t = (-v.tilt * Math.PI) / 180;
  const dx = (X - frame.w / 2) * k;
  const dy = (Y - frame.h / 2) * k;
  const x = v.x * p.w + dx * Math.cos(t) - dy * Math.sin(t);
  const y = v.y * p.h + dx * Math.sin(t) + dy * Math.cos(t);
  if (v.turn === 1) return { x: y, y: photo.h - x };
  if (v.turn === 2) return { x: photo.w - x, y: photo.h - y };
  if (v.turn === 3) return { x: photo.w - y, y: x };
  return { x, y };
}

/** Cuts the frame down to a part of itself (in frame pixels): the photo under that part stays where it is. */
export function cropView(v: View, photo: Size, frame: Size, cut: { x: number; y: number; w: number; h: number }): { view: View; frame: Size } {
  const p = turned(photo, v.turn);
  const k = (v.span * p.w) / frame.w;
  const t = (-v.tilt * Math.PI) / 180;
  const dx = cut.x + cut.w / 2 - frame.w / 2;
  const dy = cut.y + cut.h / 2 - frame.h / 2;
  const view = { ...v, x: v.x + ((dx * Math.cos(t) - dy * Math.sin(t)) * k) / p.w, y: v.y + ((dx * Math.sin(t) + dy * Math.cos(t)) * k) / p.h, span: (v.span * cut.w) / frame.w };
  return { view, frame: { w: Math.max(16, Math.round(cut.w)), h: Math.max(16, Math.round(cut.h)) } };
}

/** How the head stands in the frame now: its size and the room above, as parts of the height, and how far off the middle. */
export function headNow(face: Box, v: View, photo: Size, frame: Size): { size: number; top: number; off: number } {
  const p = turned(photo, v.turn);
  const f = turnBox(face, v.turn);
  const h = ((v.span * p.w) / frame.w) * frame.h;
  const crown = (f.y - CROWN * f.h) * p.h;
  return { size: ((1 + CROWN) * f.h * p.h) / h, top: (crown - (v.y * p.h - h / 2)) / h, off: (f.x + f.w / 2 - v.x) / v.span };
}
