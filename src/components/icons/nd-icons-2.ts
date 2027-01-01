import { createLucideIcon, type IconNode } from "lucide-react";

/*
 * Nirdeshona's own icons, part two (see ./nd-icons): the everyday controls (close, chevrons, check, copy, undo…) and the
 * rarer ones. Close and the chevrons carry a heavier stroke of their own, so they stay
 * easy to find and tap whatever strokeWidth the caller passes.
 */

const T = { fill: "currentColor", fillOpacity: 0.14, stroke: "none" } as const;
const BOLD = { strokeWidth: 2.2 } as const;
const i = (name: string, node: IconNode) => createLucideIcon(name, node);
const FLIP_X = { transform: "matrix(-1 0 0 1 24 0)" } as const;
const FLIP_Y = { transform: "matrix(1 0 0 -1 0 24)" } as const;
const flip = (node: IconNode, by: Record<string, string>): IconNode => node.map(([tag, attrs]) => [tag, { ...attrs, ...by }]);

/* ---------------------------------------------------------------- close, back, chevrons, arrows */

/** Close: drawn heavier than the rest so it is easy to find; callers keep it in the muted text colour. */
export const X = i("nd-x", [["path", { d: "M6.5 6.5l11 11M17.5 6.5l-11 11", strokeWidth: 2.6, key: "a" }]]);
const chevL: IconNode = [["path", { d: "M14.5 5.5 8 12l6.5 6.5", ...BOLD, key: "a" }]];
export const ChevronLeft = i("nd-chevron-left", chevL);
export const ChevronRight = i("nd-chevron-right", flip(chevL, FLIP_X));
const chevD: IconNode = [["path", { d: "M5.5 9 12 15.5 18.5 9", strokeWidth: 2.4, key: "a" }]];
export const ChevronDown = i("nd-chevron-down", chevD);
export const ChevronUp = i("nd-chevron-up", flip(chevD, FLIP_Y));
export const ArrowUp = i("nd-arrow-up", [
  ["path", { d: "m5 12 7-7 7 7", key: "a" }],
  ["path", { d: "M12 19V5", key: "b" }],
]);
export const ArrowDown = i("nd-arrow-down", [
  ["path", { d: "M12 5v14", key: "a" }],
  ["path", { d: "m19 12-7 7-7-7", key: "b" }],
]);
export const ArrowUpRight = i("nd-arrow-up-right", [
  ["path", { d: "M7 7h10v10", key: "a" }],
  ["path", { d: "M7 17 17 7", key: "b" }],
]);
export const ArrowLeftRight = i("nd-arrow-left-right", [
  ["path", { d: "M8 3 4 7l4 4", key: "a" }],
  ["path", { d: "M4 7h16", key: "b" }],
  ["path", { d: "m16 21 4-4-4-4", key: "c" }],
  ["path", { d: "M20 17H4", key: "d" }],
]);
export const ArrowBigUp = i("nd-arrow-big-up", [
  ["path", { d: "M9 19a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-6a1 1 0 0 1 1-1h3.293a.707.707 0 0 0 .5-1.207l-7.086-7.086a1 1 0 0 0-1.414 0l-7.086 7.086a.707.707 0 0 0 .5 1.207H8a1 1 0 0 1 1 1z", ...T, key: "t0" }],
  ["path", { d: "M9 19a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-6a1 1 0 0 1 1-1h3.293a.707.707 0 0 0 .5-1.207l-7.086-7.086a1 1 0 0 0-1.414 0l-7.086 7.086a.707.707 0 0 0 .5 1.207H8a1 1 0 0 1 1 1z", key: "a" }],
]);
export const ArrowBigDown = i("nd-arrow-big-down", [
  ["path", { d: "M9 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6a1 1 0 0 0 1 1h3.293a.707.707 0 0 1 .5 1.207l-7.086 7.086a1 1 0 0 1-1.414 0l-7.086-7.086a.707.707 0 0 1 .5-1.207H8a1 1 0 0 0 1-1z", ...T, key: "t0" }],
  ["path", { d: "M9 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6a1 1 0 0 0 1 1h3.293a.707.707 0 0 1 .5 1.207l-7.086 7.086a1 1 0 0 1-1.414 0l-7.086-7.086a.707.707 0 0 1 .5-1.207H8a1 1 0 0 0 1-1z", key: "a" }],
]);
export const CornerDownLeft = i("nd-corner-down-left", [
  ["path", { d: "M20 4v7a4 4 0 0 1-4 4H4", key: "a" }],
  ["path", { d: "m9 10-5 5 5 5", key: "b" }],
]);
export const ExternalLink = i("nd-external-link", [
  ["path", { d: "M15 3h6v6", key: "a" }],
  ["path", { d: "M10 14 21 3", key: "b" }],
  ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", key: "c" }],
]);

/* ---------------------------------------------------------------- state: done, wrong, warning, busy */

export const Check = i("nd-check", [["path", { d: "M5 12.5l4.5 4.5L19 7.5", strokeWidth: 2.4, key: "a" }]]);
export const CheckCheck = i("nd-check-check", [
  ["path", { d: "M18 6 7 17l-5-5", key: "a" }],
  ["path", { d: "m22 10-7.5 7.5L13 16", key: "b" }],
]);
export const CircleCheck = i("nd-circle-check", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "m16 9-5.5 5.5L8 12", key: "b" }],
]);
export const CircleX = i("nd-circle-x", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "m15 9-6 6", key: "b" }],
  ["path", { d: "m9 9 6 6", key: "c" }],
]);
export const CircleAlert = i("nd-circle-alert", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["line", { x1: 12, x2: 12, y1: 8, y2: 12, key: "b" }],
  ["line", { x1: 12, x2: 12.01, y1: 16, y2: 16, key: "c" }],
]);
export const CircleMinus = i("nd-circle-minus", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "M8 12h8", key: "b" }],
]);
export const Circle = i("nd-circle", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
]);
export const CircleDashed = i("nd-circle-dashed", [
  ["path", { d: "M10.1 2.182a10 10 0 0 1 3.8 0", key: "a" }],
  ["path", { d: "M13.9 21.818a10 10 0 0 1-3.8 0", key: "b" }],
  ["path", { d: "M17.609 3.721a10 10 0 0 1 2.69 2.7", key: "c" }],
  ["path", { d: "M2.182 13.9a10 10 0 0 1 0-3.8", key: "d" }],
  ["path", { d: "M20.279 17.609a10 10 0 0 1-2.7 2.69", key: "e" }],
  ["path", { d: "M21.818 10.1a10 10 0 0 1 0 3.8", key: "f" }],
  ["path", { d: "M3.721 6.391a10 10 0 0 1 2.7-2.69", key: "g" }],
  ["path", { d: "M6.391 20.279a10 10 0 0 1-2.69-2.7", key: "h" }],
]);
export const TriangleAlert = i("nd-triangle-alert", [
  ["path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3", ...T, key: "t0" }],
  ["path", { d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3", key: "a" }],
  ["path", { d: "M12 9v4", key: "b" }],
  ["path", { d: "M12 17h.01", key: "c" }],
]);
export const Ban = i("nd-ban", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "M4.929 4.929 19.07 19.071", key: "b" }],
]);
/** Busy: a faint ring with one bold arc (spins with animate-spin). */
export const LoaderCircle = i("nd-loader", [
  ["circle", { cx: 12, cy: 12, r: 8.5, strokeOpacity: 0.2, key: "a" }],
  ["path", { d: "M12 3.5a8.5 8.5 0 0 1 8.5 8.5", strokeWidth: 2.4, key: "b" }],
]);
export const Minus = i("nd-minus", [
  ["path", { d: "M5 12h14", key: "a" }],
]);
export const Square = i("nd-square", [
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2, ...T, key: "t0" }],
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2, key: "a" }],
]);
export const SquareCheck = i("nd-square-check", [
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2, ...T, key: "t0" }],
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2, key: "a" }],
  ["path", { d: "m16 9-5.5 5.5L8 12", key: "b" }],
]);
export const Percent = i("nd-percent", [
  ["line", { x1: 19, x2: 5, y1: 5, y2: 19, key: "a" }],
  ["circle", { cx: 6.5, cy: 6.5, r: 2.5, key: "b" }],
  ["circle", { cx: 17.5, cy: 17.5, r: 2.5, key: "c" }],
]);

/* ---------------------------------------------------------------- undo, redo, refresh, repeat */

export const RotateCcw = i("nd-rotate-ccw", [
  ["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", key: "a" }],
  ["path", { d: "M3 3v5h5", key: "b" }],
]);
export const RotateCw = i("nd-rotate-cw", [
  ["path", { d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8", key: "a" }],
  ["path", { d: "M21 3v5h-5", key: "b" }],
]);
export const RefreshCw = i("nd-refresh-cw", [
  ["path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8", key: "a" }],
  ["path", { d: "M21 3v5h-5", key: "b" }],
  ["path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16", key: "c" }],
  ["path", { d: "M8 16H3v5", key: "d" }],
]);
export const History = i("nd-history", [
  ["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", key: "a" }],
  ["path", { d: "M3 3v5h5", key: "b" }],
  ["path", { d: "M12 7v5l4 2", key: "c" }],
]);
export const Undo2 = i("nd-undo-2", [
  ["path", { d: "M9 14 4 9l5-5", key: "a" }],
  ["path", { d: "M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11", key: "b" }],
]);
export const Repeat = i("nd-repeat", [
  ["path", { d: "m17 2 4 4-4 4", key: "a" }],
  ["path", { d: "M3 11v-1a4 4 0 0 1 4-4h14", key: "b" }],
  ["path", { d: "m7 22-4-4 4-4", key: "c" }],
  ["path", { d: "M21 13v1a4 4 0 0 1-4 4H3", key: "d" }],
]);
export const Shuffle = i("nd-shuffle", [
  ["path", { d: "m18 14 4 4-4 4", key: "a" }],
  ["path", { d: "m18 2 4 4-4 4", key: "b" }],
  ["path", { d: "M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22", key: "c" }],
  ["path", { d: "M2 6h1.972a4 4 0 0 1 3.6 2.2", key: "d" }],
  ["path", { d: "M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45", key: "e" }],
]);
export const Reply = i("nd-reply", [
  ["path", { d: "M20 18v-2a4 4 0 0 0-4-4H4", key: "a" }],
  ["path", { d: "m9 17-5-5 5-5", key: "b" }],
]);

/* ---------------------------------------------------------------- copy, link, files, folders */

export const Copy = i("nd-copy", [
  ["rect", { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2, ...T, key: "t0" }],
  ["rect", { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2, key: "a" }],
  ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "b" }],
]);
export const Link2 = i("nd-link-2", [
  ["path", { d: "M9 17H7A5 5 0 0 1 7 7h2", key: "a" }],
  ["path", { d: "M15 7h2a5 5 0 1 1 0 10h-2", key: "b" }],
  ["line", { x1: 8, x2: 16, y1: 12, y2: 12, key: "c" }],
]);
export const Paperclip = i("nd-paperclip", [
  ["path", { d: "m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551", key: "a" }],
]);
export const FileDown = i("nd-file-down", [
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", ...T, key: "t0" }],
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["path", { d: "M12 18v-6", key: "c" }],
  ["path", { d: "m9 15 3 3 3-3", key: "d" }],
]);
export const FileUp = i("nd-file-up", [
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", ...T, key: "t0" }],
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["path", { d: "M12 12v6", key: "c" }],
  ["path", { d: "m15 15-3-3-3 3", key: "d" }],
]);
export const FilePlus2 = i("nd-file-plus-2", [
  ["path", { d: "M11.35 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v5.35", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["path", { d: "M14 19h6", key: "c" }],
  ["path", { d: "M17 16v6", key: "d" }],
]);
export const FileCheck2 = i("nd-file-check-2", [
  ["path", { d: "M10.5 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v6", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["path", { d: "m14 20 2 2 4-4", key: "c" }],
]);
export const FilePen = i("nd-file-pen", [
  ["path", { d: "M10.378 12.622a1 1 0 0 1 3 3.003L8.36 20.637a2 2 0 0 1-.854.506l-2.867.837a.5.5 0 0 1-.62-.62l.836-2.869a2 2 0 0 1 .506-.853z", ...T, key: "t0" }],
  ["path", { d: "M12.659 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v9.34", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["path", { d: "M10.378 12.622a1 1 0 0 1 3 3.003L8.36 20.637a2 2 0 0 1-.854.506l-2.867.837a.5.5 0 0 1-.62-.62l.836-2.869a2 2 0 0 1 .506-.853z", key: "c" }],
]);
export const FileQuestion = i("nd-file-question", [
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", ...T, key: "t0" }],
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", key: "a" }],
  ["path", { d: "M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5", key: "b" }],
  ["path", { d: "M12 17h.01", key: "c" }],
]);
export const FileCode2 = i("nd-file-code-2", [
  ["path", { d: "M4 12.15V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2h-3.35", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["path", { d: "m5 16-3 3 3 3", key: "c" }],
  ["path", { d: "m9 22 3-3-3-3", key: "d" }],
]);
export const FileJson = i("nd-file-json", [
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", ...T, key: "t0" }],
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["path", { d: "M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1", key: "c" }],
  ["path", { d: "M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1", key: "d" }],
]);
export const FileImage = i("nd-file-image", [
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", ...T, key: "t0" }],
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["circle", { cx: 10, cy: 12, r: 2, key: "c" }],
  ["path", { d: "m20 17-1.296-1.296a2.41 2.41 0 0 0-3.408 0L9 22", key: "d" }],
]);
export const FileType = i("nd-file-type", [
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", ...T, key: "t0" }],
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["path", { d: "M11 18h2", key: "c" }],
  ["path", { d: "M12 12v6", key: "d" }],
  ["path", { d: "M9 13v-.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 .5.5v.5", key: "e" }],
]);
export const FileBarChart = i("nd-file-bar-chart", [
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", ...T, key: "t0" }],
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["path", { d: "M8 18v-2", key: "c" }],
  ["path", { d: "M12 18v-4", key: "d" }],
  ["path", { d: "M16 18v-6", key: "e" }],
]);
export const Files = i("nd-files", [
  ["path", { d: "M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8", key: "a" }],
  ["path", { d: "M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z", key: "b" }],
  ["path", { d: "M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1", key: "c" }],
]);
export const FolderOpen = i("nd-folder-open", [
  ["path", { d: "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2", ...T, key: "t0" }],
  ["path", { d: "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2", key: "a" }],
]);
export const Archive = i("nd-archive", [
  ["rect", { width: 20, height: 5, x: 2, y: 3, rx: 1, ...T, key: "t0" }],
  ["rect", { width: 20, height: 5, x: 2, y: 3, rx: 1, key: "a" }],
  ["path", { d: "M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8", key: "b" }],
  ["path", { d: "M10 12h4", key: "c" }],
]);
export const Save = i("nd-save", [
  ["path", { d: "M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z", ...T, key: "t0" }],
  ["path", { d: "M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z", key: "a" }],
  ["path", { d: "M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7", key: "b" }],
  ["path", { d: "M7 3v4a1 1 0 0 0 1 1h7", key: "c" }],
]);
export const HardDrive = i("nd-hard-drive", [
  ["path", { d: "M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z", ...T, key: "t0" }],
  ["path", { d: "M10 16h.01", key: "a" }],
  ["path", { d: "M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z", key: "b" }],
  ["path", { d: "M21.946 12.013H2.054", key: "c" }],
  ["path", { d: "M6 16h.01", key: "d" }],
]);
export const Printer = i("nd-printer", [
  ["rect", { x: 6, y: 14, width: 12, height: 8, rx: 1, ...T, key: "t0" }],
  ["path", { d: "M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2", key: "a" }],
  ["path", { d: "M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6", key: "b" }],
  ["rect", { x: 6, y: 14, width: 12, height: 8, rx: 1, key: "c" }],
]);
export const StickyNote = i("nd-sticky-note", [
  ["path", { d: "M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z", ...T, key: "t0" }],
  ["path", { d: "M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z", key: "a" }],
  ["path", { d: "M15 3v5a1 1 0 0 0 1 1h5", key: "b" }],
]);
export const Receipt = i("nd-receipt", [
  ["path", { d: "M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z", ...T, key: "t0" }],
  ["path", { d: "M13 16H8", key: "a" }],
  ["path", { d: "M14 8H8", key: "b" }],
  ["path", { d: "M16 12H8", key: "c" }],
  ["path", { d: "M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z", key: "d" }],
]);

/* ---------------------------------------------------------------- images */

export const Image = i("nd-image", [
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2, ry: 2, ...T, key: "t0" }],
  ["rect", { width: 18, height: 18, x: 3, y: 3, rx: 2, ry: 2, key: "a" }],
  ["circle", { cx: 9, cy: 9, r: 2, key: "b" }],
  ["path", { d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21", key: "c" }],
]);
export const ImagePlus = i("nd-image-plus", [
  ["path", { d: "M16 5h6", key: "a" }],
  ["path", { d: "M19 2v6", key: "b" }],
  ["path", { d: "M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5", key: "c" }],
  ["path", { d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21", key: "d" }],
  ["circle", { cx: 9, cy: 9, r: 2, key: "e" }],
]);
export const ImageUp = i("nd-image-up", [
  ["path", { d: "M10.3 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10l-3.1-3.1a2 2 0 0 0-2.814.014L6 21", key: "a" }],
  ["path", { d: "m14 19.5 3-3 3 3", key: "b" }],
  ["path", { d: "M17 22v-5.5", key: "c" }],
  ["circle", { cx: 9, cy: 9, r: 2, key: "d" }],
]);
export const ImageDown = i("nd-image-down", [
  ["path", { d: "M10.3 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10l-3.1-3.1a2 2 0 0 0-2.814.014L6 21", key: "a" }],
  ["path", { d: "m14 19 3 3v-5.5", key: "b" }],
  ["path", { d: "m17 22 3-3", key: "c" }],
  ["circle", { cx: 9, cy: 9, r: 2, key: "d" }],
]);
export const Images = i("nd-images", [
  ["rect", { x: 8, y: 2, width: 14, height: 14, rx: 2, ...T, key: "t0" }],
  ["path", { d: "m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16", key: "a" }],
  ["path", { d: "M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2", key: "b" }],
  ["circle", { cx: 13, cy: 7, r: 1, fill: "currentColor", key: "c" }],
  ["rect", { x: 8, y: 2, width: 14, height: 14, rx: 2, key: "d" }],
]);
export const Crop = i("nd-crop", [
  ["path", { d: "M6 2v14a2 2 0 0 0 2 2h14", key: "a" }],
  ["path", { d: "M18 22V8a2 2 0 0 0-2-2H2", key: "b" }],
]);
export const FlipHorizontal2 = i("nd-flip-horizontal-2", [
  ["path", { d: "M20.288 16.703A1 1 0 0 0 22 16V8a1 1 0 0 0-1.712-.703l-3.99 3.991a1 1 0 0 0-.001 1.424z", ...T, key: "t0" }],
  ["path", { d: "M12 14v2", key: "a" }],
  ["path", { d: "M12 20v2", key: "b" }],
  ["path", { d: "M12 2v2", key: "c" }],
  ["path", { d: "M12 8v2", key: "d" }],
  ["path", { d: "M20.288 16.703A1 1 0 0 0 22 16V8a1 1 0 0 0-1.712-.703l-3.99 3.991a1 1 0 0 0-.001 1.424z", key: "e" }],
  ["path", { d: "M3.712 16.703A1 1 0 0 1 2 16V8a1 1 0 0 1 1.712-.703l3.99 3.991a1 1 0 0 1 .001 1.424z", key: "f" }],
]);

/* ---------------------------------------------------------------- see, hide, pin, flag */

export const EyeOff = i("nd-eye-off", [
  ["path", { d: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49", key: "a" }],
  ["path", { d: "M14.084 14.158a3 3 0 0 1-4.242-4.242", key: "b" }],
  ["path", { d: "M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143", key: "c" }],
  ["path", { d: "m2 2 20 20", key: "d" }],
]);
export const Pin = i("nd-pin", [
  ["path", { d: "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z", ...T, key: "t0" }],
  ["path", { d: "M12 17v5", key: "a" }],
  ["path", { d: "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z", key: "b" }],
]);
export const PinOff = i("nd-pin-off", [
  ["path", { d: "M12 17v5", key: "a" }],
  ["path", { d: "M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89", key: "b" }],
  ["path", { d: "m2 2 20 20", key: "c" }],
  ["path", { d: "M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11", key: "d" }],
]);
export const Quote = i("nd-quote", [
  ["path", { d: "M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z", ...T, key: "t0" }],
  ["path", { d: "M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z", key: "a" }],
  ["path", { d: "M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z", key: "b" }],
]);
export const Hash = i("nd-hash", [
  ["line", { x1: 4, x2: 20, y1: 9, y2: 9, key: "a" }],
  ["line", { x1: 4, x2: 20, y1: 15, y2: 15, key: "b" }],
  ["line", { x1: 10, x2: 8, y1: 3, y2: 21, key: "c" }],
  ["line", { x1: 16, x2: 14, y1: 3, y2: 21, key: "d" }],
]);
export const AtSign = i("nd-at-sign", [
  ["circle", { cx: 12, cy: 12, r: 4, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 4, key: "a" }],
  ["path", { d: "M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8", key: "b" }],
]);
export const Crosshair = i("nd-crosshair", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["line", { x1: 22, x2: 18, y1: 12, y2: 12, key: "b" }],
  ["line", { x1: 6, x2: 2, y1: 12, y2: 12, key: "c" }],
  ["line", { x1: 12, x2: 12, y1: 6, y2: 2, key: "d" }],
  ["line", { x1: 12, x2: 12, y1: 22, y2: 18, key: "e" }],
]);
export const Compass = i("nd-compass", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z", key: "b" }],
]);

/* ---------------------------------------------------------------- menus, sliders, handles */

export const Ellipsis = i("nd-ellipsis", [
  ["circle", { cx: 12, cy: 12, r: 1, key: "a" }],
  ["circle", { cx: 19, cy: 12, r: 1, key: "b" }],
  ["circle", { cx: 5, cy: 12, r: 1, key: "c" }],
]);
export const EllipsisVertical = i("nd-ellipsis-vertical", [
  ["circle", { cx: 12, cy: 12, r: 1, key: "a" }],
  ["circle", { cx: 12, cy: 5, r: 1, key: "b" }],
  ["circle", { cx: 12, cy: 19, r: 1, key: "c" }],
]);
export const GripVertical = i("nd-grip-vertical", [
  ["circle", { cx: 9, cy: 12, r: 1, key: "a" }],
  ["circle", { cx: 9, cy: 5, r: 1, key: "b" }],
  ["circle", { cx: 9, cy: 19, r: 1, key: "c" }],
  ["circle", { cx: 15, cy: 12, r: 1, key: "d" }],
  ["circle", { cx: 15, cy: 5, r: 1, key: "e" }],
  ["circle", { cx: 15, cy: 19, r: 1, key: "f" }],
]);
export const SlidersHorizontal = i("nd-sliders-horizontal", [
  ["path", { d: "M10 5H3", key: "a" }],
  ["path", { d: "M12 19H3", key: "b" }],
  ["path", { d: "M14 3v4", key: "c" }],
  ["path", { d: "M16 17v4", key: "d" }],
  ["path", { d: "M21 12h-9", key: "e" }],
  ["path", { d: "M21 19h-5", key: "f" }],
  ["path", { d: "M21 5h-7", key: "g" }],
  ["path", { d: "M8 10v4", key: "h" }],
  ["path", { d: "M8 12H3", key: "i" }],
]);
export const Settings2 = i("nd-settings-2", [
  ["path", { d: "M14 17H5", key: "a" }],
  ["path", { d: "M19 7h-9", key: "b" }],
  ["circle", { cx: 17, cy: 17, r: 3, key: "c" }],
  ["circle", { cx: 7, cy: 7, r: 3, key: "d" }],
]);
export const ListTree = i("nd-list-tree", [
  ["path", { d: "M8 5h13", key: "a" }],
  ["path", { d: "M13 12h8", key: "b" }],
  ["path", { d: "M13 19h8", key: "c" }],
  ["path", { d: "M3 10a2 2 0 0 0 2 2h3", key: "d" }],
  ["path", { d: "M3 5v12a2 2 0 0 0 2 2h3", key: "e" }],
]);
export const Maximize2 = i("nd-maximize-2", [
  ["path", { d: "M15 3h6v6", key: "a" }],
  ["path", { d: "m21 3-7 7", key: "b" }],
  ["path", { d: "m3 21 7-7", key: "c" }],
  ["path", { d: "M9 21H3v-6", key: "d" }],
]);
export const Minimize2 = i("nd-minimize-2", [
  ["path", { d: "m14 10 7-7", key: "a" }],
  ["path", { d: "M20 10h-6V4", key: "b" }],
  ["path", { d: "m3 21 7-7", key: "c" }],
  ["path", { d: "M4 14h6v6", key: "d" }],
]);
export const Maximize = i("nd-maximize", [
  ["path", { d: "M8 3H5a2 2 0 0 0-2 2v3", key: "a" }],
  ["path", { d: "M21 8V5a2 2 0 0 0-2-2h-3", key: "b" }],
  ["path", { d: "M3 16v3a2 2 0 0 0 2 2h3", key: "c" }],
  ["path", { d: "M16 21h3a2 2 0 0 0 2-2v-3", key: "d" }],
]);
export const Minimize = i("nd-minimize", [
  ["path", { d: "M8 3v3a2 2 0 0 1-2 2H3", key: "a" }],
  ["path", { d: "M21 8h-3a2 2 0 0 1-2-2V3", key: "b" }],
  ["path", { d: "M3 16h3a2 2 0 0 1 2 2v3", key: "c" }],
  ["path", { d: "M16 21v-3a2 2 0 0 1 2-2h3", key: "d" }],
]);
export const ZoomIn = i("nd-zoom-in", [
  ["circle", { cx: 11, cy: 11, r: 8, ...T, key: "t0" }],
  ["circle", { cx: 11, cy: 11, r: 8, key: "a" }],
  ["line", { x1: 21, x2: 16.65, y1: 21, y2: 16.65, key: "b" }],
  ["line", { x1: 11, x2: 11, y1: 8, y2: 14, key: "c" }],
  ["line", { x1: 8, x2: 14, y1: 11, y2: 11, key: "d" }],
]);
export const ZoomOut = i("nd-zoom-out", [
  ["circle", { cx: 11, cy: 11, r: 8, ...T, key: "t0" }],
  ["circle", { cx: 11, cy: 11, r: 8, key: "a" }],
  ["line", { x1: 21, x2: 16.65, y1: 21, y2: 16.65, key: "b" }],
  ["line", { x1: 8, x2: 14, y1: 11, y2: 11, key: "c" }],
]);
export const MousePointerClick = i("nd-mouse-pointer-click", [
  ["path", { d: "M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z", ...T, key: "t0" }],
  ["path", { d: "M14 4.1 12 6", key: "a" }],
  ["path", { d: "m5.1 8-2.9-.8", key: "b" }],
  ["path", { d: "m6 12-1.9 2", key: "c" }],
  ["path", { d: "M7.2 2.2 8 5.1", key: "d" }],
  ["path", { d: "M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z", key: "e" }],
]);
export const TextCursorInput = i("nd-text-cursor-input", [
  ["path", { d: "M12 20h-1a2 2 0 0 1-2-2 2 2 0 0 1-2 2H6", key: "a" }],
  ["path", { d: "M13 8h7a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-7", key: "b" }],
  ["path", { d: "M5 16H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h1", key: "c" }],
  ["path", { d: "M6 4h1a2 2 0 0 1 2 2 2 2 0 0 1 2-2h1", key: "d" }],
  ["path", { d: "M9 6v12", key: "e" }],
]);
export const Keyboard = i("nd-keyboard", [
  ["rect", { width: 20, height: 16, x: 2, y: 4, rx: 2, ...T, key: "t0" }],
  ["path", { d: "M10 8h.01", key: "a" }],
  ["path", { d: "M12 12h.01", key: "b" }],
  ["path", { d: "M14 8h.01", key: "c" }],
  ["path", { d: "M16 12h.01", key: "d" }],
  ["path", { d: "M18 8h.01", key: "e" }],
  ["path", { d: "M6 8h.01", key: "f" }],
  ["path", { d: "M7 16h10", key: "g" }],
  ["path", { d: "M8 12h.01", key: "h" }],
  ["rect", { width: 20, height: 16, x: 2, y: 4, rx: 2, key: "i" }],
]);

/* ---------------------------------------------------------------- people */

export const UserPlus = i("nd-user-plus", [
  ["circle", { cx: 9, cy: 7, r: 4, ...T, key: "t0" }],
  ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "a" }],
  ["circle", { cx: 9, cy: 7, r: 4, key: "b" }],
  ["line", { x1: 19, x2: 19, y1: 8, y2: 14, key: "c" }],
  ["line", { x1: 22, x2: 16, y1: 11, y2: 11, key: "d" }],
]);
export const UserMinus = i("nd-user-minus", [
  ["circle", { cx: 9, cy: 7, r: 4, ...T, key: "t0" }],
  ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "a" }],
  ["circle", { cx: 9, cy: 7, r: 4, key: "b" }],
  ["line", { x1: 22, x2: 16, y1: 11, y2: 11, key: "c" }],
]);
export const UserCheck = i("nd-user-check", [
  ["circle", { cx: 9, cy: 7, r: 4, ...T, key: "t0" }],
  ["path", { d: "m16 11 2 2 4-4", key: "a" }],
  ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "b" }],
  ["circle", { cx: 9, cy: 7, r: 4, key: "c" }],
]);
export const UserX = i("nd-user-x", [
  ["circle", { cx: 9, cy: 7, r: 4, ...T, key: "t0" }],
  ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "a" }],
  ["circle", { cx: 9, cy: 7, r: 4, key: "b" }],
  ["line", { x1: 17, x2: 22, y1: 8, y2: 13, key: "c" }],
  ["line", { x1: 22, x2: 17, y1: 8, y2: 13, key: "d" }],
]);
export const UserPen = i("nd-user-pen", [
  ["path", { d: "M21.378 16.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z", ...T, key: "t0" }],
  ["path", { d: "M11.5 15H7a4 4 0 0 0-4 4v2", key: "a" }],
  ["path", { d: "M21.378 16.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z", key: "b" }],
  ["circle", { cx: 10, cy: 7, r: 4, key: "c" }],
]);
export const UserCog = i("nd-user-cog", [
  ["circle", { cx: 9, cy: 7, r: 4, ...T, key: "t0" }],
  ["path", { d: "M10 15H6a4 4 0 0 0-4 4v2", key: "a" }],
  ["path", { d: "m14.305 16.53.923-.382", key: "b" }],
  ["path", { d: "m15.228 13.852-.923-.383", key: "c" }],
  ["path", { d: "m16.852 12.228-.383-.923", key: "d" }],
  ["path", { d: "m16.852 17.772-.383.924", key: "e" }],
  ["path", { d: "m19.148 12.228.383-.923", key: "f" }],
  ["path", { d: "m19.53 18.696-.382-.924", key: "g" }],
  ["path", { d: "m20.772 13.852.924-.383", key: "h" }],
  ["path", { d: "m20.772 16.148.924.383", key: "i" }],
  ["circle", { cx: 18, cy: 15, r: 3, key: "j" }],
  ["circle", { cx: 9, cy: 7, r: 4, key: "k" }],
]);
export const UserRoundSearch = i("nd-user-round-search", [
  ["circle", { cx: 10, cy: 8, r: 5, ...T, key: "t0" }],
  ["circle", { cx: 10, cy: 8, r: 5, key: "a" }],
  ["path", { d: "M2 21a8 8 0 0 1 10.434-7.62", key: "b" }],
  ["circle", { cx: 18, cy: 18, r: 3, key: "c" }],
  ["path", { d: "m22 22-1.9-1.9", key: "d" }],
]);

/* ---------------------------------------------------------------- talk, mail, send */

export const MessageSquareReply = i("nd-message-square-reply", [
  ["path", { d: "M22 17a2 2 0 01-2 2H6.828a2 2 0 00-1.414.586l-2.202 2.202A.7.7 0 012 21.286V5a2 2 0 012-2h16a2 2 0 012 2z", ...T, key: "t0" }],
  ["path", { d: "M22 17a2 2 0 01-2 2H6.828a2 2 0 00-1.414.586l-2.202 2.202A.7.7 0 012 21.286V5a2 2 0 012-2h16a2 2 0 012 2z", key: "a" }],
  ["path", { d: "M16 14v-1a2 2 0 00-2-2H8", key: "b" }],
  ["path", { d: "m11 8-3 3 3 3", key: "c" }],
]);
export const MessageSquareQuote = i("nd-message-square-quote", [
  ["path", { d: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z", ...T, key: "t0" }],
  ["path", { d: "M14 14a2 2 0 0 0 2-2V8h-2", key: "a" }],
  ["path", { d: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z", key: "b" }],
  ["path", { d: "M8 14a2 2 0 0 0 2-2V8H8", key: "c" }],
]);
export const MessageCircleHeart = i("nd-message-circle-heart", [
  ["path", { d: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719", ...T, key: "t0" }],
  ["path", { d: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719", key: "a" }],
  ["path", { d: "M7.828 13.07A3 3 0 0 1 12 8.764a3 3 0 0 1 5.004 2.224 3 3 0 0 1-.832 2.083l-3.447 3.62a1 1 0 0 1-1.45-.001z", key: "b" }],
]);
export const MailX = i("nd-mail-x", [
  ["path", { d: "M22 12.532V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8.792", ...T, key: "t0" }],
  ["path", { d: "M22 12.532V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8.792", key: "a" }],
  ["path", { d: "m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7", key: "b" }],
  ["path", { d: "m16.5 16.5 5 5", key: "c" }],
  ["path", { d: "m21.5 16.5-5 5", key: "d" }],
]);
export const MailCheck = i("nd-mail-check", [
  ["path", { d: "M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8", ...T, key: "t0" }],
  ["path", { d: "M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8", key: "a" }],
  ["path", { d: "m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7", key: "b" }],
  ["path", { d: "m16 19 2 2 4-4", key: "c" }],
]);
export const MailOpen = i("nd-mail-open", [
  ["path", { d: "M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z", ...T, key: "t0" }],
  ["path", { d: "M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z", key: "a" }],
  ["path", { d: "m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10", key: "b" }],
]);
export const SendHorizontal = i("nd-send-horizontal", [
  ["path", { d: "M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z", ...T, key: "t0" }],
  ["path", { d: "M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z", key: "a" }],
  ["path", { d: "M6 12h16", key: "b" }],
]);
export const Phone = i("nd-phone", [
  ["path", { d: "M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384", ...T, key: "t0" }],
  ["path", { d: "M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384", key: "a" }],
]);
export const Mic = i("nd-mic", [
  ["rect", { x: 9, y: 2, width: 6, height: 13, rx: 3, ...T, key: "t0" }],
  ["path", { d: "M12 19v3", key: "a" }],
  ["path", { d: "M19 10v2a7 7 0 0 1-14 0v-2", key: "b" }],
  ["rect", { x: 9, y: 2, width: 6, height: 13, rx: 3, key: "c" }],
]);
export const Radio = i("nd-radio", [
  ["path", { d: "M16.247 7.761a6 6 0 0 1 0 8.478", key: "a" }],
  ["path", { d: "M19.075 4.933a10 10 0 0 1 0 14.134", key: "b" }],
  ["path", { d: "M4.925 19.067a10 10 0 0 1 0-14.134", key: "c" }],
  ["path", { d: "M7.753 16.239a6 6 0 0 1 0-8.478", key: "d" }],
  ["circle", { cx: 12, cy: 12, r: 2, key: "e" }],
]);
export const Rss = i("nd-rss", [
  ["path", { d: "M4 11a9 9 0 0 1 9 9", key: "a" }],
  ["path", { d: "M4 4a16 16 0 0 1 16 16", key: "b" }],
  ["circle", { cx: 5, cy: 19, r: 1, key: "c" }],
]);
export const BellRing = i("nd-bell-ring", [
  ["path", { d: "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326", ...T, key: "t0" }],
  ["path", { d: "M10.268 21a2 2 0 0 0 3.464 0", key: "a" }],
  ["path", { d: "M22 8c0-2.3-.8-4.3-2-6", key: "b" }],
  ["path", { d: "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326", key: "c" }],
  ["path", { d: "M4 2C2.8 3.7 2 5.7 2 8", key: "d" }],
]);

/* ---------------------------------------------------------------- calendar, time, charts */

export const CalendarCheck = i("nd-calendar-check", [
  ["rect", { x: 3, y: 3, width: 18, height: 18, rx: 2, ...T, key: "t0" }],
  ["path", { d: "M8 2v3", key: "a" }],
  ["path", { d: "M16 2v3", key: "b" }],
  ["rect", { x: 3, y: 3, width: 18, height: 18, rx: 2, key: "c" }],
  ["path", { d: "M3 9h18", key: "d" }],
  ["path", { d: "m9 15 2 2 4-4", key: "e" }],
]);
export const CalendarPlus = i("nd-calendar-plus", [
  ["path", { d: "M3 9V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4z", ...T, key: "t0" }],
  ["path", { d: "M16 18h6", key: "a" }],
  ["path", { d: "M16 2v3", key: "b" }],
  ["path", { d: "M19 15v6", key: "c" }],
  ["path", { d: "M21 11.5V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h8.3", key: "d" }],
  ["path", { d: "M3 9h18", key: "e" }],
  ["path", { d: "M8 2v3", key: "f" }],
]);
export const CalendarHeart = i("nd-calendar-heart", [
  ["path", { d: "M3 9V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4z", ...T, key: "t0" }],
  ["path", { d: "M12.127 21H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v5.125", key: "a" }],
  ["path", { d: "M14.62 17.8A2.25 2.25 0 1118 14.836a2.25 2.25 0 113.38 2.966l-2.626 2.856a.998.998 0 01-1.507 0z", key: "b" }],
  ["path", { d: "M16 2v3", key: "c" }],
  ["path", { d: "M3 9h18", key: "d" }],
  ["path", { d: "M8 2v3", key: "e" }],
]);
export const AlarmClock = i("nd-alarm-clock", [
  ["circle", { cx: 12, cy: 13, r: 8, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 13, r: 8, key: "a" }],
  ["path", { d: "M12 9v4l2 2", key: "b" }],
  ["path", { d: "M5 3 2 6", key: "c" }],
  ["path", { d: "m22 6-3-3", key: "d" }],
  ["path", { d: "M6.38 18.7 4 21", key: "e" }],
  ["path", { d: "M17.64 18.67 20 21", key: "f" }],
]);
export const ChartNoAxesColumn = i("nd-chart-no-axes-column", [
  ["path", { d: "M5 21v-6", key: "a" }],
  ["path", { d: "M12 21V3", key: "b" }],
  ["path", { d: "M19 21V9", key: "c" }],
]);
export const TrendingDown = i("nd-trending-down", [
  ["path", { d: "M16 17h6v-6", key: "a" }],
  ["path", { d: "m22 17-8.5-8.5-5 5L2 7", key: "b" }],
]);
export const Activity = i("nd-activity", [
  ["path", { d: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2", key: "a" }],
]);
export const Pause = i("nd-pause", [
  ["rect", { x: 14, y: 3, width: 5, height: 18, rx: 1, ...T, key: "t0" }],
  ["rect", { x: 14, y: 3, width: 5, height: 18, rx: 1, key: "a" }],
  ["rect", { x: 5, y: 3, width: 5, height: 18, rx: 1, key: "b" }],
]);
export const CirclePause = i("nd-circle-pause", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["line", { x1: 10, x2: 10, y1: 15, y2: 9, key: "b" }],
  ["line", { x1: 14, x2: 14, y1: 15, y2: 9, key: "c" }],
]);
export const SkipForward = i("nd-skip-forward", [
  ["path", { d: "M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z", ...T, key: "t0" }],
  ["path", { d: "M21 4v16", key: "a" }],
  ["path", { d: "M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z", key: "b" }],
]);

/* ---------------------------------------------------------------- weather, cloud, network */

export const Cloud = i("nd-cloud", [
  ["path", { d: "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z", ...T, key: "t0" }],
  ["path", { d: "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z", key: "a" }],
]);
export const CloudOff = i("nd-cloud-off", [
  ["path", { d: "M10.94 5.274A7 7 0 0 1 15.71 10h1.79a4.5 4.5 0 0 1 4.222 6.057", key: "a" }],
  ["path", { d: "M18.796 18.81A4.5 4.5 0 0 1 17.5 19H9A7 7 0 0 1 5.79 5.78", key: "b" }],
  ["path", { d: "m2 2 20 20", key: "c" }],
]);
export const CloudDownload = i("nd-cloud-download", [
  ["path", { d: "M12 21v-8", key: "a" }],
  ["path", { d: "M5 16.748A7 7 0 1115.71 9h1.79a4.5 4.5 0 011.5 8.742", key: "b" }],
  ["path", { d: "m9 18 3 3 3-3", key: "c" }],
]);
export const CloudUpload = i("nd-cloud-upload", [
  ["path", { d: "M12 13v8", key: "a" }],
  ["path", { d: "M5 16.75A7 7 0 1115.71 9h1.79a4.5 4.5 0 011.5 8.742", key: "b" }],
  ["path", { d: "m9 16 3-3 3 3", key: "c" }],
]);
export const CloudCheck = i("nd-cloud-check", [
  ["path", { d: "M5.516 16.07A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 3.501 7.327", ...T, key: "t0" }],
  ["path", { d: "m17 15-5.5 5.5L9 18", key: "a" }],
  ["path", { d: "M5.516 16.07A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 3.501 7.327", key: "b" }],
]);
export const WifiOff = i("nd-wifi-off", [
  ["path", { d: "M12 20h.01", key: "a" }],
  ["path", { d: "M8.5 16.429a5 5 0 0 1 7 0", key: "b" }],
  ["path", { d: "M5 12.859a10 10 0 0 1 5.17-2.69", key: "c" }],
  ["path", { d: "M19 12.859a10 10 0 0 0-2.007-1.523", key: "d" }],
  ["path", { d: "M2 8.82a15 15 0 0 1 4.177-2.643", key: "e" }],
  ["path", { d: "M22 8.82a15 15 0 0 0-11.288-3.764", key: "f" }],
  ["path", { d: "m2 2 20 20", key: "g" }],
]);
export const Sun = i("nd-sun", [
  ["circle", { cx: 12, cy: 12, r: 4, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 4, key: "a" }],
  ["path", { d: "M12 2v2", key: "b" }],
  ["path", { d: "M12 20v2", key: "c" }],
  ["path", { d: "m4.93 4.93 1.41 1.41", key: "d" }],
  ["path", { d: "m17.66 17.66 1.41 1.41", key: "e" }],
  ["path", { d: "M2 12h2", key: "f" }],
  ["path", { d: "M20 12h2", key: "g" }],
  ["path", { d: "m6.34 17.66-1.41 1.41", key: "h" }],
  ["path", { d: "m19.07 4.93-1.41 1.41", key: "i" }],
]);
export const Moon = i("nd-moon", [
  ["path", { d: "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401", ...T, key: "t0" }],
  ["path", { d: "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401", key: "a" }],
]);
export const Power = i("nd-power", [
  ["path", { d: "M12 2v10", key: "a" }],
  ["path", { d: "M18.4 6.6a9 9 0 1 1-12.77.04", key: "b" }],
]);

/* ---------------------------------------------------------------- shields, keys, money */

export const Shield = i("nd-shield", [
  ["path", { d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", ...T, key: "t0" }],
  ["path", { d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", key: "a" }],
]);
export const ShieldBan = i("nd-shield-ban", [
  ["path", { d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", ...T, key: "t0" }],
  ["path", { d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", key: "a" }],
  ["path", { d: "m4.243 5.21 14.39 12.472", key: "b" }],
]);
export const ShieldAlert = i("nd-shield-alert", [
  ["path", { d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", ...T, key: "t0" }],
  ["path", { d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", key: "a" }],
  ["path", { d: "M12 8v4", key: "b" }],
  ["path", { d: "M12 16h.01", key: "c" }],
]);
export const ShieldUser = i("nd-shield-user", [
  ["path", { d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", ...T, key: "t0" }],
  ["path", { d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", key: "a" }],
  ["path", { d: "M6.376 18.91a6 6 0 0 1 11.249.003", key: "b" }],
  ["circle", { cx: 12, cy: 11, r: 4, key: "c" }],
]);
export const Fingerprint = i("nd-fingerprint", [
  ["path", { d: "M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4", key: "a" }],
  ["path", { d: "M14 13.12c0 2.38 0 6.38-1 8.88", key: "b" }],
  ["path", { d: "M17.29 21.02c.12-.6.43-2.3.5-3.02", key: "c" }],
  ["path", { d: "M2 12a10 10 0 0 1 18-6", key: "d" }],
  ["path", { d: "M2 16h.01", key: "e" }],
  ["path", { d: "M21.8 16c.2-2 .131-5.354 0-6", key: "f" }],
  ["path", { d: "M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2", key: "g" }],
  ["path", { d: "M8.65 22c.21-.66.45-1.32.57-2", key: "h" }],
  ["path", { d: "M9 6.8a6 6 0 0 1 9 5.2v2", key: "i" }],
]);
export const CreditCard = i("nd-credit-card", [
  ["rect", { width: 20, height: 14, x: 2, y: 5, rx: 2, ...T, key: "t0" }],
  ["rect", { width: 20, height: 14, x: 2, y: 5, rx: 2, key: "a" }],
  ["line", { x1: 2, x2: 22, y1: 10, y2: 10, key: "b" }],
  ["path", { d: "M6 14h2", key: "c" }],
]);
export const IdCard = i("nd-id-card", [
  ["rect", { x: 2, y: 5, width: 20, height: 14, rx: 2, ...T, key: "t0" }],
  ["path", { d: "M13 19a4 4 0 00-8 0", key: "a" }],
  ["path", { d: "M16 10h2", key: "b" }],
  ["path", { d: "M16 14h2", key: "c" }],
  ["circle", { cx: 9, cy: 12, r: 3, key: "d" }],
  ["rect", { x: 2, y: 5, width: 20, height: 14, rx: 2, key: "e" }],
]);
export const CircleDollarSign = i("nd-circle-dollar-sign", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8", key: "b" }],
  ["path", { d: "M12 18V6", key: "c" }],
]);
export const Scale = i("nd-scale", [
  ["path", { d: "m19 8 3 8a5 5 0 0 1-6 0zV7", ...T, key: "t0" }],
  ["path", { d: "M12 3v18", key: "a" }],
  ["path", { d: "m19 8 3 8a5 5 0 0 1-6 0zV7", key: "b" }],
  ["path", { d: "M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1", key: "c" }],
  ["path", { d: "m5 8 3 8a5 5 0 0 1-6 0zV7", key: "d" }],
  ["path", { d: "M7 21h10", key: "e" }],
]);
export const Landmark = i("nd-landmark", [
  ["path", { d: "M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z", ...T, key: "t0" }],
  ["path", { d: "M10 18v-7", key: "a" }],
  ["path", { d: "M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z", key: "b" }],
  ["path", { d: "M14 18v-7", key: "c" }],
  ["path", { d: "M18 18v-7", key: "d" }],
  ["path", { d: "M3 22h18", key: "e" }],
  ["path", { d: "M6 18v-7", key: "f" }],
]);
export const Gem = i("nd-gem", [
  ["path", { d: "M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z", ...T, key: "t0" }],
  ["path", { d: "M10.5 3 8 9l4 13 4-13-2.5-6", key: "a" }],
  ["path", { d: "M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z", key: "b" }],
  ["path", { d: "M2 9h20", key: "c" }],
]);
export const QrCode = i("nd-qr-code", [
  ["rect", { width: 5, height: 5, x: 3, y: 3, rx: 1, key: "a" }],
  ["rect", { width: 5, height: 5, x: 16, y: 3, rx: 1, key: "b" }],
  ["rect", { width: 5, height: 5, x: 3, y: 16, rx: 1, key: "c" }],
  ["path", { d: "M21 16h-3a2 2 0 0 0-2 2v3", key: "d" }],
  ["path", { d: "M21 21v.01", key: "e" }],
  ["path", { d: "M12 7v3a2 2 0 0 1-2 2H7", key: "f" }],
  ["path", { d: "M3 12h.01", key: "g" }],
  ["path", { d: "M12 3h.01", key: "h" }],
  ["path", { d: "M12 16v.01", key: "i" }],
  ["path", { d: "M16 12h1", key: "j" }],
  ["path", { d: "M21 12v.01", key: "k" }],
  ["path", { d: "M12 21v-1", key: "l" }],
]);

/* ---------------------------------------------------------------- things and tools */

export const Wrench = i("nd-wrench", [
  ["path", { d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z", ...T, key: "t0" }],
  ["path", { d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z", key: "a" }],
]);
export const Hammer = i("nd-hammer", [
  ["path", { d: "m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9", key: "a" }],
  ["path", { d: "m18 15 4-4", key: "b" }],
  ["path", { d: "m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5", key: "c" }],
]);
export const Eraser = i("nd-eraser", [
  ["path", { d: "M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21", key: "a" }],
  ["path", { d: "m5.082 11.09 8.828 8.828", key: "b" }],
]);
export const Terminal = i("nd-terminal", [
  ["path", { d: "M12 19h8", key: "a" }],
  ["path", { d: "m4 17 6-6-6-6", key: "b" }],
]);
export const Tablet = i("nd-tablet", [
  ["rect", { width: 16, height: 20, x: 4, y: 2, rx: 2, ry: 2, ...T, key: "t0" }],
  ["rect", { width: 16, height: 20, x: 4, y: 2, rx: 2, ry: 2, key: "a" }],
  ["line", { x1: 12, x2: 12.01, y1: 18, y2: 18, key: "b" }],
]);
export const MonitorSmartphone = i("nd-monitor-smartphone", [
  ["rect", { x: 15, y: 9, width: 7, height: 12, rx: 2, ...T, key: "t0" }],
  ["path", { d: "M10 14v4", key: "a" }],
  ["path", { d: "M18 5a2 2 0 00-2-2H4a2 2 0 00-2 2v7a2 2 0 002 2h7", key: "b" }],
  ["path", { d: "M7 18h4", key: "c" }],
  ["rect", { x: 15, y: 9, width: 7, height: 12, rx: 2, key: "d" }],
]);
export const Table2 = i("nd-table-2", [
  ["rect", { x: 3, y: 3, width: 18, height: 18, rx: 2, ...T, key: "t0" }],
  ["path", { d: "M3 9h18", key: "a" }],
  ["path", { d: "M9 3v18", key: "b" }],
  ["rect", { x: 3, y: 3, width: 18, height: 18, rx: 2, key: "c" }],
]);
export const Calculator = i("nd-calculator", [
  ["rect", { width: 16, height: 20, x: 4, y: 2, rx: 2, ...T, key: "t0" }],
  ["rect", { width: 16, height: 20, x: 4, y: 2, rx: 2, key: "a" }],
  ["line", { x1: 8, x2: 16, y1: 6, y2: 6, key: "b" }],
  ["line", { x1: 16, x2: 16, y1: 14, y2: 18, key: "c" }],
  ["path", { d: "M16 10h.01", key: "d" }],
  ["path", { d: "M12 10h.01", key: "e" }],
  ["path", { d: "M8 10h.01", key: "f" }],
  ["path", { d: "M12 14h.01", key: "g" }],
  ["path", { d: "M8 14h.01", key: "h" }],
  ["path", { d: "M12 18h.01", key: "i" }],
  ["path", { d: "M8 18h.01", key: "j" }],
]);
export const Sigma = i("nd-sigma", [
  ["path", { d: "M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2", key: "a" }],
]);
export const Dices = i("nd-dices", [
  ["rect", { width: 12, height: 12, x: 2, y: 10, rx: 2, ry: 2, ...T, key: "t0" }],
  ["rect", { width: 12, height: 12, x: 2, y: 10, rx: 2, ry: 2, key: "a" }],
  ["path", { d: "m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6", key: "b" }],
  ["path", { d: "M6 18h.01", key: "c" }],
  ["path", { d: "M10 14h.01", key: "d" }],
  ["path", { d: "M15 6h.01", key: "e" }],
  ["path", { d: "M18 9h.01", key: "f" }],
]);
export const Dumbbell = i("nd-dumbbell", [
  ["path", { d: "M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z", ...T, key: "t0" }],
  ["path", { d: "M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z", key: "a" }],
  ["path", { d: "m2.5 21.5 1.4-1.4", key: "b" }],
  ["path", { d: "m20.1 3.9 1.4-1.4", key: "c" }],
  ["path", { d: "M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z", key: "d" }],
  ["path", { d: "m9.6 14.4 4.8-4.8", key: "e" }],
]);
export const Bug = i("nd-bug", [
  ["path", { d: "M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z", ...T, key: "t0" }],
  ["path", { d: "M12 20v-9", key: "a" }],
  ["path", { d: "M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z", key: "b" }],
  ["path", { d: "M14.12 3.88 16 2", key: "c" }],
  ["path", { d: "M21 21a4 4 0 0 0-3.81-4", key: "d" }],
  ["path", { d: "M21 5a4 4 0 0 1-3.55 3.97", key: "e" }],
  ["path", { d: "M22 13h-4", key: "f" }],
  ["path", { d: "M3 21a4 4 0 0 1 3.81-4", key: "g" }],
  ["path", { d: "M3 5a4 4 0 0 0 3.55 3.97", key: "h" }],
  ["path", { d: "M6 13H2", key: "i" }],
  ["path", { d: "m8 2 1.88 1.88", key: "j" }],
  ["path", { d: "M9 7.13V6a3 3 0 1 1 6 0v1.13", key: "k" }],
]);
export const Rocket = i("nd-rocket", [
  ["path", { d: "M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z", ...T, key: "t0" }],
  ["path", { d: "M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5", key: "a" }],
  ["path", { d: "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09", key: "b" }],
  ["path", { d: "M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z", key: "c" }],
  ["path", { d: "M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05", key: "d" }],
]);
export const Palette = i("nd-palette", [
  ["path", { d: "M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z", ...T, key: "t0" }],
  ["path", { d: "M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z", key: "a" }],
  ["circle", { cx: 13.5, cy: 6.5, r: .5, fill: "currentColor", key: "b" }],
  ["circle", { cx: 17.5, cy: 10.5, r: .5, fill: "currentColor", key: "c" }],
  ["circle", { cx: 6.5, cy: 12.5, r: .5, fill: "currentColor", key: "d" }],
  ["circle", { cx: 8.5, cy: 7.5, r: .5, fill: "currentColor", key: "e" }],
]);
export const Cake = i("nd-cake", [
  ["path", { d: "M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8", key: "a" }],
  ["path", { d: "M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1", key: "b" }],
  ["path", { d: "M2 21h20", key: "c" }],
  ["path", { d: "M7 8v3", key: "d" }],
  ["path", { d: "M12 8v3", key: "e" }],
  ["path", { d: "M17 8v3", key: "f" }],
  ["path", { d: "M7 4h.01", key: "g" }],
  ["path", { d: "M12 4h.01", key: "h" }],
  ["path", { d: "M17 4h.01", key: "i" }],
]);
export const PackageOpen = i("nd-package-open", [
  ["path", { d: "M21 12.43a1.93 1.93 0 0 0 0-3.36L8.83 2.2a1.64 1.64 0 0 0-1.63 0L3 4.57a1.93 1.93 0 0 0 0 3.36l12.18 6.86a1.636 1.636 0 0 0 1.63 0z", ...T, key: "t0" }],
  ["path", { d: "M12 22v-9", key: "a" }],
  ["path", { d: "M15.17 2.21a1.67 1.67 0 0 1 1.63 0L21 4.57a1.93 1.93 0 0 1 0 3.36L8.82 14.79a1.655 1.655 0 0 1-1.64 0L3 12.43a1.93 1.93 0 0 1 0-3.36z", key: "b" }],
  ["path", { d: "M20 13v3.87a2.06 2.06 0 0 1-1.11 1.83l-6 3.08a1.93 1.93 0 0 1-1.78 0l-6-3.08A2.06 2.06 0 0 1 4 16.87V13", key: "c" }],
  ["path", { d: "M21 12.43a1.93 1.93 0 0 0 0-3.36L8.83 2.2a1.64 1.64 0 0 0-1.63 0L3 4.57a1.93 1.93 0 0 0 0 3.36l12.18 6.86a1.636 1.636 0 0 0 1.63 0z", key: "d" }],
]);
export const Library = i("nd-library", [
  ["path", { d: "m16 6 4 14", key: "a" }],
  ["path", { d: "M12 6v14", key: "b" }],
  ["path", { d: "M8 8v12", key: "c" }],
  ["path", { d: "M4 4v16", key: "d" }],
]);
export const SmilePlus = i("nd-smile-plus", [
  ["path", { d: "M13.267 2.08a10 10 0 108.653 8.653", key: "a" }],
  ["path", { d: "M15 10V9", key: "b" }],
  ["path", { d: "M16 5h6", key: "c" }],
  ["path", { d: "M16.472 15a6 6 0 01-8.943 0", key: "d" }],
  ["path", { d: "M19 2v6", key: "e" }],
  ["path", { d: "M9 10V9", key: "f" }],
]);
export const Languages = i("nd-languages", [
  ["path", { d: "m5 8 6 6", key: "a" }],
  ["path", { d: "m4 14 6-6 2-3", key: "b" }],
  ["path", { d: "M2 5h12", key: "c" }],
  ["path", { d: "M7 2h1", key: "d" }],
  ["path", { d: "m22 22-5-10-5 10", key: "e" }],
  ["path", { d: "M14 18h6", key: "f" }],
]);
export const Brain = i("nd-brain", [
  ["path", { d: "M12 18V5", key: "a" }],
  ["path", { d: "M15 13a4.17 4.17 0 01-3-4 4.17 4.17 0 01-3 4", key: "b" }],
  ["path", { d: "M17.707 6.294A3 3 0 1012 5a3 3 0 10-5.707 1.294", key: "c" }],
  ["path", { d: "M17.996 5.125a4 4 0 012.526 5.77", key: "d" }],
  ["path", { d: "M18 18a4 4 0 002-7.465", key: "e" }],
  ["path", { d: "M19.967 17.482a4 4 0 11-7.967.517 4 4 0 11-7.967-.517", key: "f" }],
  ["path", { d: "M6 18a4 4 0 01-2-7.465", key: "g" }],
  ["path", { d: "M6.004 5.125a4 4 0 00-2.526 5.77", key: "h" }],
]);
export const Wand2 = i("nd-wand-2", [
  ["path", { d: "m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72", ...T, key: "t0" }],
  ["path", { d: "m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72", key: "a" }],
  ["path", { d: "m14 7 3 3", key: "b" }],
  ["path", { d: "M5 6v4", key: "c" }],
  ["path", { d: "M19 14v4", key: "d" }],
  ["path", { d: "M10 2v2", key: "e" }],
  ["path", { d: "M7 8H3", key: "f" }],
  ["path", { d: "M21 16h-4", key: "g" }],
  ["path", { d: "M11 3H9", key: "h" }],
]);
export const HeartHandshake = i("nd-heart-handshake", [
  ["path", { d: "M19.414 14.414C21 12.828 22 11.5 22 9.5a5.5 5.5 0 0 0-9.591-3.676.6.6 0 0 1-.818.001A5.5 5.5 0 0 0 2 9.5c0 2.3 1.5 4 3 5.5l5.535 5.362a2 2 0 0 0 2.879.052 2.12 2.12 0 0 0-.004-3 2.124 2.124 0 1 0 3-3 2.124 2.124 0 0 0 3.004 0 2 2 0 0 0 0-2.828l-1.881-1.882a2.41 2.41 0 0 0-3.409 0l-1.71 1.71a2 2 0 0 1-2.828 0 2 2 0 0 1 0-2.828l2.823-2.762", key: "a" }],
]);
export const BookOpenCheck = i("nd-book-open-check", [
  ["path", { d: "M12 5v16", key: "a" }],
  ["path", { d: "m16 12 2 2 4-4", key: "b" }],
  ["path", { d: "M22 6V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2h4.001A2 2 0 0022 17v-1.344", key: "c" }],
]);
export const BookMarked = i("nd-book-marked", [
  ["path", { d: "M10 2v7.751a.25.25 0 00.407.195l2.28-1.834a.5.5 0 01.627 0l2.28 1.834A.25.25 0 0016 9.751V2", key: "a" }],
  ["path", { d: "M4 19.5v-15A2.5 2.5 0 016.5 2H19a1 1 0 011 1v18a1 1 0 01-1 1H6.5a1 1 0 010-5H20", key: "b" }],
]);
export const BookmarkCheck = i("nd-bookmark-check", [
  ["path", { d: "M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z", ...T, key: "t0" }],
  ["path", { d: "M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z", key: "a" }],
  ["path", { d: "m9 10 2 2 4-4", key: "b" }],
]);
export const BookmarkX = i("nd-bookmark-x", [
  ["path", { d: "M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z", ...T, key: "t0" }],
  ["path", { d: "m14.5 7.5-5 5", key: "a" }],
  ["path", { d: "M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z", key: "b" }],
  ["path", { d: "m9.5 7.5 5 5", key: "c" }],
]);
export const ClipboardPen = i("nd-clipboard-pen", [
  ["path", { d: "M21.34 15.664a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z", ...T, key: "t0" }],
  ["path", { d: "M16 4h2a2 2 0 0 1 2 2v2", key: "a" }],
  ["path", { d: "M21.34 15.664a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z", key: "b" }],
  ["path", { d: "M8 22H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2", key: "c" }],
  ["rect", { x: 8, y: 2, width: 8, height: 4, rx: 1, key: "d" }],
]);
export const PencilLine = i("nd-pencil-line", [
  ["path", { d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z", ...T, key: "t0" }],
  ["path", { d: "M13 21h8", key: "a" }],
  ["path", { d: "m15 5 4 4", key: "b" }],
  ["path", { d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z", key: "c" }],
]);
export const ThumbsDown = i("nd-thumbs-down", [
  ["path", { d: "M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z", ...T, key: "t0" }],
  ["path", { d: "M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z", key: "a" }],
  ["path", { d: "M17 14V2", key: "b" }],
]);
/** Keep a panel floating as a bubble (chat head): a panel with an arrow lifting a round bubble out of its corner. */
export const PictureInPicture2 = i("nd-bubble", [
  ["path", { d: "M11 4.5H6A2.5 2.5 0 0 0 3.5 7v11A2.5 2.5 0 0 0 6 20.5h11a2.5 2.5 0 0 0 2.5-2.5v-5", key: "a" }],
  ["circle", { cx: 17.5, cy: 6.5, r: 3.5, fill: "currentColor", fillOpacity: 0.32, key: "t" }],
  ["circle", { cx: 17.5, cy: 6.5, r: 3.5, key: "b" }],
  ["path", { d: "M8.5 15.5 13.5 10.5", key: "c" }],
  ["path", { d: "M9.5 10.5h4v4", key: "d" }],
]);
