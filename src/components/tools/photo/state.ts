import { clampView, coverView, faceView, turned, wholeView, type Size, type View } from "@/lib/tools/photo/view";
import type { FileType } from "@/lib/browser/photo-desk";
import type { Box } from "@/lib/tools/photo/face";
import type { Ink } from "@/lib/tools/photo/ink";
import type { Want } from "@/lib/tools/pack/model";
import { PRESETS, presetOf } from "@/lib/tools/photo/presets";

import type { Stroke } from "@/lib/browser/photo-desk";

/** The four jobs one photo at a time is opened for; many photos have a page of their own. */
export type Job = "resize" | "passport" | "signature" | "background";

/** Everything that was chosen for a photo; one step back is one of these. */
export type Choice = {
  /** A preset's key, "keep" (its own size) or "custom". */
  preset: string;
  /** The file's size in pixels. */
  frame: Size;
  maxKb: number | null;
  minKb: number | null;
  type: FileType;
  view: View;
  /** "keep": the photo's own; "none": nothing; or a colour. */
  bg: string;
  light: number;
  contrast: number;
  strokes: Stroke[];
  ink: Ink;
  strength: number;
};

const FIRST: Record<Job, string> = { resize: "job", passport: "passport", signature: "sign", background: "keep" };

export function firstChoice(job: Job, photo: Size): Choice {
  const base: Choice = { preset: "keep", frame: photo, maxKb: null, minKb: null, type: "jpg", view: wholeView(photo, photo), bg: "keep", light: 0, contrast: 0, strokes: [], ink: "black", strength: 50 };
  const c = toPreset(base, FIRST[job], photo, null);
  return job === "background" ? { ...c, bg: "#ffffff" } : job === "signature" ? { ...c, bg: "#ffffff" } : c;
}

/** The size an application asks for, when the studio was opened from its pack. */
export function wanted(c: Choice, want: Want, photo: Size, sign: boolean): Choice {
  if (c.type === "jpg" && c.frame.w === want.w && c.frame.h === want.h && c.maxKb === (want.maxKb ?? null) && c.minKb === (want.minKb ?? null)) return c;
  const same = PRESETS.find((p) => p.w === want.w && p.h === want.h && p.maxKb === want.maxKb && p.minKb === want.minKb && (p.use === "sign") === sign);
  if (same) return toPreset(c, same.key, photo, null);
  const frame = want.w && want.h ? { w: want.w, h: want.h } : c.frame;
  const next = { ...c, preset: "custom", frame, maxKb: want.maxKb ?? null, minKb: want.minKb ?? null, type: "jpg" as const };
  return sign ? { ...next, view: wholeView(photo, frame) } : placed(next, photo, null);
}

/** Another size: the photo is placed in it anew, by its face where the size asks for one. */
export function toPreset(c: Choice, key: string, photo: Size, face: Box | null): Choice {
  if (key === "keep") {
    const frame = turned(photo, c.view.turn);
    return { ...c, preset: key, frame, maxKb: c.maxKb, minKb: null, view: wholeView(photo, frame, { turn: c.view.turn, tilt: 0 }) };
  }
  const p = presetOf(key);
  if (!p) return { ...c, preset: "custom" };
  return placed({ ...c, preset: key, frame: { w: p.w, h: p.h }, maxKb: p.maxKb ?? null, minKb: p.minKb ?? null, type: c.bg === "none" ? c.type : "jpg" }, photo, face);
}

/** A head is nearer the top of a photo than its middle: less is cut there than below. */
const upper = (v: View, photo: Size, frame: Size): View => clampView({ ...v, y: 0.5 - (0.5 - (v.span * turned(photo, v.turn).w * frame.h) / frame.w / turned(photo, v.turn).h / 2) / 2 }, photo, frame);

export function placed(c: Choice, photo: Size, face: Box | null): Choice {
  const p = presetOf(c.preset);
  const v = { turn: c.view.turn, tilt: c.view.tilt };
  if (p?.use === "sign") return { ...c, view: wholeView(photo, c.frame, v) };
  return { ...c, view: face && p?.head ? faceView(face, photo, c.frame, p.head, v, c.bg !== "keep") : upper(coverView(photo, c.frame, v), photo, c.frame) };
}
