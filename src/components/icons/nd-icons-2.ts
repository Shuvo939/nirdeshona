import { createLucideIcon, type IconNode } from "lucide-react";

/*
 * Nirdeshona's own icons, part two: the everyday controls (close, chevrons, check, copy, undo…) and the
 * rarer ones that used to fall back to lucide. Same 24px grid, round caps and joins and the soft 14%
 * duotone tint as ./nd-icons. Close and the chevrons carry a heavier stroke of their own, so they stay
 * easy to find and tap whatever strokeWidth the caller passes.
 */

const T = { fill: "currentColor", fillOpacity: 0.14, stroke: "none" } as const;
const DOT = { fill: "currentColor", stroke: "none" } as const;
const BOLD = { strokeWidth: 2.2 } as const;
const i = (name: string, node: IconNode) => createLucideIcon(name, node);
/** Both the tint and the outline of one shape. */
const duo = (tag: "path" | "circle" | "rect", attrs: Record<string, string | number>, key: string): IconNode => [
  [tag, { ...attrs, ...T, key: `${key}t` }],
  [tag, { ...attrs, key }],
];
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
const arrowUp: IconNode = [["path", { d: "M12 19.5V5M5.5 11 12 4.5l6.5 6.5", strokeWidth: 2.2, key: "a" }]];
export const ArrowUp = i("nd-arrow-up", arrowUp);
export const ArrowDown = i("nd-arrow-down", flip(arrowUp, FLIP_Y));
export const ArrowUpRight = i("nd-arrow-up-right", [["path", { d: "M7 17 17 7M8.5 7H17v8.5", strokeWidth: 2.2, key: "a" }]]);
export const ArrowLeftRight = i("nd-arrow-left-right", [["path", { d: "M8 4 4 8l4 4M4 8h16M16 12l4 4-4 4M20 16H4", key: "a" }]]);
const bigUp: IconNode = duo("path", { d: "M12 3.5 4 12h4.5v8.5h7V12H20z" }, "a");
export const ArrowBigUp = i("nd-arrow-big-up", bigUp);
export const ArrowBigDown = i("nd-arrow-big-down", flip(bigUp, FLIP_Y));
export const CornerDownLeft = i("nd-corner-down-left", [["path", { d: "M20 4v7a4 4 0 0 1-4 4H4.5M8.5 11l-4 4 4 4", key: "a" }]]);
export const ExternalLink = i("nd-external", [
  ["rect", { x: 3.5, y: 6, width: 14.5, height: 14.5, rx: 2.5, ...T, key: "t" }],
  ["path", { d: "M18 13.5V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V8.5A2.5 2.5 0 0 1 6 6h4.5", key: "a" }],
  ["path", { d: "M14.5 3.5h6v6M20.5 3.5 11 13", key: "b" }],
]);

/* ---------------------------------------------------------------- state: done, wrong, warning, busy */

export const Check = i("nd-check", [["path", { d: "M5 12.5l4.5 4.5L19 7.5", strokeWidth: 2.4, key: "a" }]]);
export const CheckCheck = i("nd-check-check", [["path", { d: "M2.5 12.5 7 17l9-9.5M12 16.5l.5.5 9-9.5", strokeWidth: 2.2, key: "a" }]]);
export const CircleCheck = i("nd-circle-check", [...duo("circle", { cx: 12, cy: 12, r: 9 }, "a"), ["path", { d: "m8 12.2 2.8 2.8 5.4-5.6", strokeWidth: 2.2, key: "b" }]]);
export const CircleX = i("nd-circle-x", [...duo("circle", { cx: 12, cy: 12, r: 9 }, "a"), ["path", { d: "M9 9l6 6M15 9l-6 6", strokeWidth: 2.2, key: "b" }]]);
export const CircleAlert = i("nd-circle-alert", [...duo("circle", { cx: 12, cy: 12, r: 9 }, "a"), ["path", { d: "M12 7.5v5.2", strokeWidth: 2.2, key: "b" }], ["circle", { cx: 12, cy: 16.4, r: 1.2, ...DOT, key: "c" }]]);
export const CircleMinus = i("nd-circle-minus", [...duo("circle", { cx: 12, cy: 12, r: 9 }, "a"), ["path", { d: "M8 12h8", strokeWidth: 2.2, key: "b" }]]);
export const Circle = i("nd-circle", duo("circle", { cx: 12, cy: 12, r: 8.5 }, "a"));
export const CircleDashed = i("nd-circle-dashed", [["circle", { cx: 12, cy: 12, r: 8.5, strokeDasharray: "3.3 3", key: "a" }]]);
export const TriangleAlert = i("nd-triangle-alert", [
  ...duo("path", { d: "M10.3 4.2a2 2 0 0 1 3.4 0l7.4 13a2 2 0 0 1-1.7 2.8H4.6a2 2 0 0 1-1.7-2.8z" }, "a"),
  ["path", { d: "M12 9.5v4", strokeWidth: 2.2, key: "b" }],
  ["circle", { cx: 12, cy: 16.8, r: 1.15, ...DOT, key: "c" }],
]);
export const Ban = i("nd-ban", [...duo("circle", { cx: 12, cy: 12, r: 9 }, "a"), ["path", { d: "M5.7 5.7l12.6 12.6", key: "b" }]]);
/** Busy: a faint ring with one bold arc (spins with animate-spin). */
export const LoaderCircle = i("nd-loader", [
  ["circle", { cx: 12, cy: 12, r: 8.5, strokeOpacity: 0.2, key: "a" }],
  ["path", { d: "M12 3.5a8.5 8.5 0 0 1 8.5 8.5", strokeWidth: 2.4, key: "b" }],
]);
export const Minus = i("nd-minus", [["path", { d: "M5 12h14", strokeWidth: 2.4, key: "a" }]]);
export const Square = i("nd-square", duo("rect", { x: 4, y: 4, width: 16, height: 16, rx: 3.5 }, "a"));
export const SquareCheck = i("nd-square-check", [...duo("rect", { x: 4, y: 4, width: 16, height: 16, rx: 3.5 }, "a"), ["path", { d: "m8.3 12.2 2.6 2.6 4.8-5", strokeWidth: 2.2, key: "b" }]]);
export const Percent = i("nd-percent", [["path", { d: "M18.5 5.5l-13 13", key: "a" }], ...duo("circle", { cx: 7, cy: 7, r: 2.5 }, "b"), ...duo("circle", { cx: 17, cy: 17, r: 2.5 }, "c")]);

/* ---------------------------------------------------------------- undo, redo, refresh, repeat */

const rotCcw: IconNode = [["path", { d: "M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9M4.5 4.5V9H9", key: "a" }]];
export const RotateCcw = i("nd-rotate-ccw", rotCcw);
export const RotateCw = i("nd-rotate-cw", flip(rotCcw, FLIP_X));
export const RefreshCw = i("nd-refresh", [["path", { d: "M4 11a8 8 0 0 1 14.3-4.1L20 9M20 4.5V9h-4.5M20 13a8 8 0 0 1-14.3 4.1L4 15M4 19.5V15h4.5", key: "a" }]]);
export const History = i("nd-history", [["path", { d: "M4 12a8 8 0 1 0 2.4-5.7L4 8.7M4 4.5v4.2h4.2", key: "a" }], ["path", { d: "M12 8v4.3l3 1.8", key: "b" }]]);
export const Undo2 = i("nd-undo", [["path", { d: "M9 14 4.5 9.5 9 5M4.5 9.5H15a4.5 4.5 0 0 1 0 9h-3", key: "a" }]]);
export const Repeat = i("nd-repeat", [["path", { d: "M4 11V9.5A3.5 3.5 0 0 1 7.5 6H20M17 3l3 3-3 3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H4M7 21l-3-3 3-3", key: "a" }]]);
export const Shuffle = i("nd-shuffle", [
  ["path", { d: "M3.5 7h3.3a4 4 0 0 1 3.3 1.7l3.8 6.6a4 4 0 0 0 3.3 1.7h3.3", key: "a" }],
  ["path", { d: "M3.5 17h3.3a4 4 0 0 0 2.4-.8M13.8 7.8a4 4 0 0 1 2.4-.8h4.3", key: "b" }],
  ["path", { d: "M18 4.5 20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5", key: "c" }],
]);
export const Reply = i("nd-reply", [["path", { d: "m9 14-5-5 5-5M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5V20", key: "a" }]]);

/* ---------------------------------------------------------------- copy, link, files, folders */

export const Copy = i("nd-copy", [
  ...duo("rect", { x: 8, y: 8, width: 12.5, height: 12.5, rx: 2.5 }, "a"),
  ["path", { d: "M16 8V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7.5A2.5 2.5 0 0 0 6 16h2", key: "b" }],
]);
export const Link2 = i("nd-link", [["path", { d: "M9 17H7.5a5 5 0 0 1 0-10H9M15 7h1.5a5 5 0 0 1 0 10H15M8 12h8", strokeWidth: 2.2, key: "a" }]]);
export const Paperclip = i("nd-paperclip", [["path", { d: "m20 11.5-7.8 7.8a5 5 0 0 1-7.1-7.1l8.1-8.1a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.3-7.3", key: "a" }]]);
const fileBase: IconNode = [...duo("path", { d: "M14 3.5H7A2.5 2.5 0 0 0 4.5 6v12A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5V9z" }, "f"), ["path", { d: "M14 3.5V9h5.5", key: "g" }]];
const file = (name: string, extra: IconNode) => i(name, [...fileBase, ...extra]);
export const FileDown = file("nd-file-down", [["path", { d: "M12 11.5v6M9.5 15l2.5 2.5 2.5-2.5", key: "x" }]]);
export const FileUp = file("nd-file-up", [["path", { d: "M12 17.5v-6M9.5 14l2.5-2.5 2.5 2.5", key: "x" }]]);
export const FilePlus2 = file("nd-file-plus", [["path", { d: "M12 11.5v6M9 14.5h6", key: "x" }]]);
export const FileCheck2 = file("nd-file-check", [["path", { d: "m9 14.5 2 2 4-4", key: "x" }]]);
export const FilePen = file("nd-file-pen", [["path", { d: "M9 17.5v-1.7l4.3-4.3 1.7 1.7-4.3 4.3z", key: "x" }]]);
export const FileQuestion = file("nd-file-question", [["path", { d: "M10 12.2a2 2 0 1 1 2.7 1.9c-.4.2-.7.5-.7 1v.3", key: "x" }], ["circle", { cx: 12, cy: 17.6, r: 0.9, ...DOT, key: "y" }]]);
export const FileCode2 = file("nd-file-code", [["path", { d: "m10 12.5-2 2 2 2M14 12.5l2 2-2 2", key: "x" }]]);
export const FileJson = file("nd-file-json", [["path", { d: "M10 12c-1 0-1 .8-1 1.5s-.5 1-1 1c.5 0 1 .3 1 1s0 1.5 1 1.5M14 12c1 0 1 .8 1 1.5s.5 1 1 1c-.5 0-1 .3-1 1s0 1.5-1 1.5", key: "x" }]]);
export const FileImage = file("nd-file-image", [["circle", { cx: 9.5, cy: 12.5, r: 1.3, key: "x" }], ["path", { d: "m16.5 17.5-3-3-5 3", key: "y" }]]);
export const FileType = file("nd-file-type", [["path", { d: "M9 12.5h6M12 12.5v5", key: "x" }]]);
export const FileBarChart = file("nd-file-chart", [["path", { d: "M9 17.5v-2M12 17.5v-5M15 17.5v-3", key: "x" }]]);
export const Files = i("nd-files", [
  ...duo("path", { d: "M15 6.5H9.5A2.5 2.5 0 0 0 7 9v10a2.5 2.5 0 0 0 2.5 2.5h8A2.5 2.5 0 0 0 20 19v-7.5z" }, "a"),
  ["path", { d: "M15 6.5v5h5M4 16.5V5a2.5 2.5 0 0 1 2.5-2.5H13", key: "b" }],
]);
export const FolderOpen = i("nd-folder-open", [
  ["path", { d: "M3.5 18V6.5a2 2 0 0 1 2-2h4l2 2.5h6.5a2 2 0 0 1 2 2v1.3", key: "a" }],
  ...duo("path", { d: "M3.5 18l2.6-6.4a2 2 0 0 1 1.9-1.3H20a1.5 1.5 0 0 1 1.4 2l-2.2 5.7a2 2 0 0 1-1.9 1.5H5.5a2 2 0 0 1-2-1.5z" }, "b"),
]);
export const Archive = i("nd-archive", [
  ["rect", { x: 3, y: 4, width: 18, height: 4.5, rx: 1.5, key: "a" }],
  ...duo("path", { d: "M4.5 8.5V18a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8.5" }, "b"),
  ["path", { d: "M10 12.5h4", key: "c" }],
]);
export const Save = i("nd-save", [
  ...duo("path", { d: "M5.5 3.5h10l5 5v10a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z" }, "a"),
  ["path", { d: "M7.5 3.5V8h7V3.5M7.5 20.5v-6a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v6", key: "b" }],
]);
export const HardDrive = i("nd-drive", [
  ...duo("rect", { x: 3, y: 13, width: 18, height: 7, rx: 2.5 }, "a"),
  ["path", { d: "M3 15.5 6 6a2 2 0 0 1 1.9-1.5h8.2A2 2 0 0 1 18 6l3 9.5", key: "b" }],
  ["circle", { cx: 17, cy: 16.5, r: 1.1, ...DOT, key: "c" }],
]);
export const Printer = i("nd-printer", [
  ["path", { d: "M7 8.5v-5h10v5", key: "a" }],
  ...duo("rect", { x: 3, y: 8.5, width: 18, height: 8.5, rx: 2.5 }, "b"),
  ["rect", { x: 7, y: 14, width: 10, height: 6.5, rx: 1.2, key: "c" }],
]);
export const StickyNote = i("nd-sticky", [
  ...duo("path", { d: "M5.5 3.5h13a2 2 0 0 1 2 2V15l-5.5 5.5h-9.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z" }, "a"),
  ["path", { d: "M20.5 15H17a2 2 0 0 0-2 2v3.5", key: "b" }],
]);
export const Receipt = i("nd-receipt", [
  ...duo("path", { d: "M5 3.5h14v17l-2.5-1.5-2.5 1.5-2-1.5-2 1.5-2.5-1.5L5 20.5z" }, "a"),
  ["path", { d: "M8.5 8h7M8.5 12h7M8.5 16h4", key: "b" }],
]);

/* ---------------------------------------------------------------- images */

const imageBase: IconNode = [...duo("rect", { x: 3.5, y: 3.5, width: 17, height: 17, rx: 3 }, "a"), ["circle", { cx: 9, cy: 9, r: 1.8, key: "b" }], ["path", { d: "m20.5 15-4.5-4.5L6 20.5", key: "c" }]];
export const Image = i("nd-image", imageBase);
export const ImagePlus = i("nd-image-plus", [...duo("path", { d: "M20.5 12v5.5a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3H12" }, "a"), ["circle", { cx: 9, cy: 9.5, r: 1.8, key: "b" }], ["path", { d: "m20.5 16-4-4-9.5 8.5M18 2.5v6M15 5.5h6", key: "c" }]]);
export const ImageUp = i("nd-image-up", [...duo("path", { d: "M20.5 13v4.5a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3H13" }, "a"), ["circle", { cx: 9, cy: 9.5, r: 1.8, key: "b" }], ["path", { d: "m20.5 16-4-4-9.5 8.5M18 8.5V2.5M15.5 5 18 2.5 20.5 5", key: "c" }]]);
export const ImageDown = i("nd-image-down", [...duo("path", { d: "M20.5 13v4.5a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-11a3 3 0 0 1 3-3H13" }, "a"), ["circle", { cx: 9, cy: 9.5, r: 1.8, key: "b" }], ["path", { d: "m20.5 16-4-4-9.5 8.5M18 2.5v6M15.5 6 18 8.5 20.5 6", key: "c" }]]);
export const Images = i("nd-images", [...duo("rect", { x: 7, y: 7, width: 14, height: 14, rx: 2.5 }, "a"), ["path", { d: "M17 3.5H6A2.5 2.5 0 0 0 3.5 6v11M21 17l-4-4-8 8", key: "b" }], ["circle", { cx: 12, cy: 11.5, r: 1.5, key: "c" }]]);
export const Crop = i("nd-crop", [["path", { d: "M6 2.5V16a2 2 0 0 0 2 2h13.5M2.5 6H16a2 2 0 0 1 2 2v13.5", key: "a" }]]);
export const FlipHorizontal2 = i("nd-flip", [["path", { d: "M12 3v18", strokeDasharray: "2 2.5", key: "a" }], ...duo("path", { d: "M8.5 7 3.5 17h5z" }, "b"), ["path", { d: "M15.5 7l5 10h-5z", key: "c" }]]);

/* ---------------------------------------------------------------- see, hide, pin, flag */

export const EyeOff = i("nd-eye-off", [
  ["path", { d: "M3.5 12S6.5 5.5 12 5.5c1.6 0 3 .5 4.2 1.2M20.5 12s-3 6.5-8.5 6.5c-1.6 0-3-.5-4.2-1.2", key: "a" }],
  ["path", { d: "M10 10.2a2.5 2.5 0 0 0 3.6 3.5M4 4l16 16", key: "b" }],
]);
const pinNode: IconNode = [...duo("path", { d: "M9 3.5h6l-1 5.5 3.5 3.5V14h-11v-1.5L10 9z" }, "a"), ["path", { d: "M12 14v6.5", key: "b" }]];
export const Pin = i("nd-pin", pinNode);
export const PinOff = i("nd-pin-off", [...pinNode, ["path", { d: "M3.5 3.5l17 17", key: "c" }]]);
export const Quote = i("nd-quote", [
  ...duo("path", { d: "M4 17.5v-5c0-3.5 1.5-5.7 4.5-6.5M4 12.5h5v5H4z" }, "a"),
  ...duo("path", { d: "M14 17.5v-5c0-3.5 1.5-5.7 4.5-6.5M14 12.5h5v5h-5z" }, "b"),
]);
export const Hash = i("nd-hash", [["path", { d: "M5 9h15M4 15h15M10 3.5 8 20.5M16 3.5l-2 17", key: "a" }]]);
export const AtSign = i("nd-at", [["circle", { cx: 12, cy: 12, r: 3.8, ...T, key: "t" }], ["circle", { cx: 12, cy: 12, r: 3.8, key: "a" }], ["path", { d: "M15.8 8v5a2.7 2.7 0 0 0 5.4 0v-1a9.2 9.2 0 1 0-3.6 7.3", key: "b" }]]);
export const Crosshair = i("nd-crosshair", [...duo("circle", { cx: 12, cy: 12, r: 8.5 }, "a"), ["path", { d: "M12 2v5M12 17v5M2 12h5M17 12h5", key: "b" }]]);
export const Compass = i("nd-compass", [...duo("circle", { cx: 12, cy: 12, r: 9 }, "a"), ...duo("path", { d: "m15.5 8.5-2 5-5 2 2-5z" }, "b")]);

/* ---------------------------------------------------------------- menus, sliders, handles */

export const Ellipsis = i("nd-ellipsis", [5, 12, 19].map((x) => ["circle", { cx: x, cy: 12, r: 1.8, ...DOT, key: `d${x}` }]) as IconNode);
export const EllipsisVertical = i("nd-ellipsis-v", [5, 12, 19].map((y) => ["circle", { cx: 12, cy: y, r: 1.8, ...DOT, key: `d${y}` }]) as IconNode);
export const GripVertical = i(
  "nd-grip",
  [6, 12, 18].flatMap((y) => [9, 15].map((x) => ["circle", { cx: x, cy: y, r: 1.5, ...DOT, key: `d${x}${y}` }])) as IconNode,
);
export const SlidersHorizontal = i("nd-sliders", [["path", { d: "M4 7h8.5M17.5 7H20M4 17h2.5M11.5 17H20", key: "a" }], ...duo("circle", { cx: 15, cy: 7, r: 2.5 }, "b"), ...duo("circle", { cx: 9, cy: 17, r: 2.5 }, "c")]);
export const Settings2 = i("nd-settings-2", [["path", { d: "M14 17H4.5M19.5 7H10", key: "a" }], ...duo("circle", { cx: 17, cy: 17, r: 2.8 }, "b"), ...duo("circle", { cx: 7, cy: 7, r: 2.8 }, "c")]);
export const ListTree = i("nd-list-tree", [["path", { d: "M4.5 5.5h8M10 12h10M10 18.5h10M6.5 5.5V16a2.5 2.5 0 0 0 2.5 2.5h1M6.5 9.5A2.5 2.5 0 0 0 9 12h1", key: "a" }]]);
export const Maximize2 = i("nd-maximize", [["path", { d: "M14.5 3.5h6v6M9.5 20.5h-6v-6M20.5 3.5l-7 7M3.5 20.5l7-7", key: "a" }]]);
export const Minimize2 = i("nd-minimize", [["path", { d: "M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7", key: "a" }]]);
export const Maximize = i("nd-fullscreen", [["path", { d: "M8 3.5H5.5a2 2 0 0 0-2 2V8M16 3.5h2.5a2 2 0 0 1 2 2V8M8 20.5H5.5a2 2 0 0 1-2-2V16M16 20.5h2.5a2 2 0 0 0 2-2V16", strokeWidth: 2.2, key: "a" }]]);
export const Minimize = i("nd-fullscreen-exit", [["path", { d: "M8 3.5V6a2 2 0 0 1-2 2H3.5M16 3.5V6a2 2 0 0 0 2 2h2.5M8 20.5V18a2 2 0 0 0-2-2H3.5M16 20.5V18a2 2 0 0 1 2-2h2.5", strokeWidth: 2.2, key: "a" }]]);
export const ZoomIn = i("nd-zoom-in", [...duo("circle", { cx: 10.5, cy: 10.5, r: 6.5 }, "a"), ["path", { d: "m15.5 15.5 5 5M8 10.5h5M10.5 8v5", key: "b" }]]);
export const ZoomOut = i("nd-zoom-out", [...duo("circle", { cx: 10.5, cy: 10.5, r: 6.5 }, "a"), ["path", { d: "m15.5 15.5 5 5M8 10.5h5", key: "b" }]]);
export const MousePointerClick = i("nd-pointer-click", [...duo("path", { d: "M9.5 9.5 20 13.5l-4.5 1.5-1.5 4.5z" }, "a"), ["path", { d: "M7 2.5l.6 2.5M2.5 7l2.5.6M4 4l1.7 1.7M12.5 4.5l-1 1.5M4.5 12.5l1.5-1", key: "b" }]]);
export const TextCursorInput = i("nd-text-input", [["path", { d: "M6 6.5H4.5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2H6M15 6.5h4.5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H15M11 4v16M9 4h4M9 20h4", key: "a" }]]);
export const Keyboard = i("nd-keyboard", [
  ...duo("rect", { x: 2.5, y: 6, width: 19, height: 12, rx: 2.5 }, "a"),
  ...[6.5, 10, 14, 17.5].map((x) => ["circle", { cx: x, cy: 10, r: 1, ...DOT, key: `k${x}` }] as IconNode[number]),
  ["path", { d: "M8 14.5h8", key: "b" }],
]);

/* ---------------------------------------------------------------- people */

const userBase: IconNode = [...duo("circle", { cx: 10, cy: 8, r: 3.8 }, "u"), ["path", { d: "M3.5 20a6.5 6.5 0 0 1 10.6-5", key: "v" }]];
const user = (name: string, extra: IconNode) => i(name, [...userBase, ...extra]);
export const UserPlus = user("nd-user-plus", [["path", { d: "M18.5 14v6M15.5 17h6", key: "x" }]]);
export const UserMinus = user("nd-user-minus", [["path", { d: "M15.5 17h6", key: "x" }]]);
export const UserCheck = user("nd-user-check", [["path", { d: "m15 17.5 2 2 4-4", key: "x" }]]);
export const UserX = user("nd-user-x", [["path", { d: "M16 15l4.5 4.5M20.5 15 16 19.5", key: "x" }]]);
export const UserPen = user("nd-user-pen", [["path", { d: "M15 21v-1.8l4.4-4.4a1.3 1.3 0 0 1 1.8 1.8L16.8 21z", key: "x" }]]);
export const UserCog = user("nd-user-cog", [["circle", { cx: 18, cy: 17.5, r: 2.2, key: "x" }], ["path", { d: "M18 13.8v1.5M18 19.7v1.5M14.3 17.5h1.5M20.2 17.5h1.5", key: "y" }]]);
export const UserRoundSearch = user("nd-user-search", [["circle", { cx: 17.5, cy: 16.5, r: 2.7, key: "x" }], ["path", { d: "m19.5 18.5 2 2", key: "y" }]]);

/* ---------------------------------------------------------------- talk, mail, send */

const bubble: IconNode = duo("path", { d: "M4 5.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2H9l-5 4z" }, "m");
export const MessageSquareReply = i("nd-msg-reply", [...bubble, ["path", { d: "M10 7 7 10l3 3M7 10h6a3 3 0 0 1 3 3", key: "x" }]]);
export const MessageSquareQuote = i("nd-msg-quote", [...bubble, ["path", { d: "M9 8.5v3M13 8.5v3", strokeWidth: 2.4, key: "x" }]]);
export const MessageCircleHeart = i("nd-msg-heart", [
  ...duo("path", { d: "M20.5 11.5a8.5 8.5 0 0 1-12.4 7.6L3.5 20.5l1.4-4.4A8.5 8.5 0 1 1 20.5 11.5z" }, "m"),
  ["path", { d: "M12 15s-3.5-2-3.5-4.3a1.8 1.8 0 0 1 3.5-.6 1.8 1.8 0 0 1 3.5.6C15.5 13 12 15 12 15z", ...DOT, key: "x" }],
]);
const envelope: IconNode = [...duo("rect", { x: 3, y: 5, width: 18, height: 14, rx: 2.5 }, "e"), ["path", { d: "m3.5 7 8.5 6 8.5-6", key: "f" }]];
export const MailX = i("nd-mail-x", [...envelope, ["path", { d: "M16 15l4 4M20 15l-4 4", key: "x" }]]);
export const MailCheck = i("nd-mail-check", [...envelope, ["path", { d: "m15.5 17 1.8 1.8 3.4-3.4", key: "x" }]]);
export const MailOpen = i("nd-mail-open", [...duo("path", { d: "M3 10 12 4l9 6v8.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" }, "a"), ["path", { d: "m3.5 10.5 8.5 5.5 8.5-5.5", key: "b" }]]);
export const SendHorizontal = i("nd-send-h", [...duo("path", { d: "M4 4.5 21 12 4 19.5 6.5 12z" }, "a"), ["path", { d: "M6.5 12H13", key: "b" }]]);
export const Phone = i("nd-phone", duo("path", { d: "M8.5 3.5H6A2.5 2.5 0 0 0 3.5 6c0 8 6.5 14.5 14.5 14.5a2.5 2.5 0 0 0 2.5-2.5v-2.4l-4-1.6-2 2a11 11 0 0 1-5-5l2-2z" }, "a"));
export const Mic = i("nd-mic", [...duo("rect", { x: 9, y: 3, width: 6, height: 11, rx: 3 }, "a"), ["path", { d: "M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3", key: "b" }]]);
export const Radio = i("nd-radio", [["circle", { cx: 12, cy: 12, r: 2, ...DOT, key: "a" }], ["path", { d: "M8 8a5.5 5.5 0 0 0 0 8M16 8a5.5 5.5 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14", key: "b" }]]);
export const Rss = i("nd-rss", [["path", { d: "M4.5 11a8.5 8.5 0 0 1 8.5 8.5M4.5 4.5a15 15 0 0 1 15 15", key: "a" }], ["circle", { cx: 5.5, cy: 18.5, r: 1.6, ...DOT, key: "b" }]]);
export const BellRing = i("nd-bell-ring", [
  ...duo("path", { d: "M6 10a6 6 0 0 1 12 0c0 4.5 2 6 2 6H4s2-1.5 2-6" }, "a"),
  ["path", { d: "M10 19.5a2.2 2.2 0 0 0 4 0M2.5 8a7 7 0 0 1 2.2-4.2M21.5 8a7 7 0 0 0-2.2-4.2", key: "b" }],
]);

/* ---------------------------------------------------------------- calendar, time, charts */

const cal: IconNode = [...duo("rect", { x: 3.5, y: 5, width: 17, height: 15.5, rx: 3 }, "c"), ["path", { d: "M3.5 10h17M8 3v4M16 3v4", key: "d" }]];
export const CalendarCheck = i("nd-cal-check", [...cal, ["path", { d: "m9 15 2 2 4-4", key: "x" }]]);
export const CalendarPlus = i("nd-cal-plus", [...cal, ["path", { d: "M12 12.5v5M9.5 15h5", key: "x" }]]);
export const CalendarHeart = i("nd-cal-heart", [...cal, ["path", { d: "M12 17.8s-2.8-1.6-2.8-3.4a1.4 1.4 0 0 1 2.8-.5 1.4 1.4 0 0 1 2.8.5c0 1.8-2.8 3.4-2.8 3.4z", ...DOT, key: "x" }]]);
export const AlarmClock = i("nd-alarm", [...duo("circle", { cx: 12, cy: 13, r: 7.5 }, "a"), ["path", { d: "M12 9.5V13l2.5 1.5M5 3 2.5 5.5M19 3l2.5 2.5", key: "b" }]]);
export const ChartNoAxesColumn = i("nd-bars", [["path", { d: "M6 20v-6M12 20V5M18 20v-9", strokeWidth: 2.8, key: "a" }]]);
export const TrendingDown = i("nd-trend-down", [["path", { d: "M3 7l6.5 6.5 4-4L21 17M15 17h6v-6", key: "a" }]]);
export const Activity = i("nd-activity", [["path", { d: "M3 12h4l3-7.5 4 15 3-7.5h4", strokeWidth: 2.2, key: "a" }]]);
export const Pause = i("nd-pause", [...duo("rect", { x: 6, y: 5, width: 4, height: 14, rx: 1.3 }, "a"), ...duo("rect", { x: 14, y: 5, width: 4, height: 14, rx: 1.3 }, "b")]);
export const CirclePause = i("nd-circle-pause", [...duo("circle", { cx: 12, cy: 12, r: 9 }, "a"), ["path", { d: "M10 9v6M14 9v6", strokeWidth: 2.2, key: "b" }]]);
export const SkipForward = i("nd-skip", [...duo("path", { d: "M5 5l10 7-10 7z" }, "a"), ["path", { d: "M19 5v14", key: "b" }]]);

/* ---------------------------------------------------------------- weather, cloud, network */

const cloud: IconNode = duo("path", { d: "M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.5 3.8 3.8 0 0 1-.3 7.5z" }, "c");
export const Cloud = i("nd-cloud", cloud);
export const CloudOff = i("nd-cloud-off", [...cloud, ["path", { d: "M3.5 3.5l17 17", key: "x" }]]);
export const CloudDownload = i("nd-cloud-down", [...cloud, ["path", { d: "M12 10.5v5.5M9.8 13.8 12 16l2.2-2.2", key: "x" }]]);
export const CloudUpload = i("nd-cloud-up", [...cloud, ["path", { d: "M12 16v-5.5M9.8 12.7 12 10.5l2.2 2.2", key: "x" }]]);
export const CloudCheck = i("nd-cloud-check", [...cloud, ["path", { d: "m9.5 13.5 1.8 1.8 3.4-3.4", key: "x" }]]);
export const WifiOff = i("nd-wifi-off", [
  ["path", { d: "M2.5 8.5a14 14 0 0 1 19 0M5.5 12a9.5 9.5 0 0 1 13 0M8.5 15.5a5 5 0 0 1 7 0M3 3l18 18", key: "a" }],
  ["circle", { cx: 12, cy: 19, r: 1.2, ...DOT, key: "b" }],
]);
export const Sun = i("nd-sun", [...duo("circle", { cx: 12, cy: 12, r: 4 }, "a"), ["path", { d: "M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4", key: "b" }]]);
export const Moon = i("nd-moon", duo("path", { d: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" }, "a"));
export const Power = i("nd-power", [["path", { d: "M12 3v9M6.5 6.5a8 8 0 1 0 11 0", strokeWidth: 2.2, key: "a" }]]);

/* ---------------------------------------------------------------- shields, keys, money */

const shield: IconNode = duo("path", { d: "M12 3.5 19.5 6v5.5c0 4.5-3.2 8-7.5 9-4.3-1-7.5-4.5-7.5-9V6z" }, "s");
export const Shield = i("nd-shield", shield);
export const ShieldBan = i("nd-shield-ban", [...shield, ["path", { d: "M9 9l6 6M15 9l-6 6", key: "x" }]]);
export const ShieldAlert = i("nd-shield-alert", [...shield, ["path", { d: "M12 8v4.5", key: "x" }], ["circle", { cx: 12, cy: 15.6, r: 1, ...DOT, key: "y" }]]);
export const ShieldUser = i("nd-shield-user", [...shield, ["circle", { cx: 12, cy: 10, r: 2, key: "x" }], ["path", { d: "M8.5 16a4 4 0 0 1 7 0", key: "y" }]]);
export const Fingerprint = i("nd-fingerprint", [["path", { d: "M12 11v3a8 8 0 0 1-1.5 4.7M8.2 7.5A4.5 4.5 0 0 1 16.5 10v2M7.5 11v1.5a9 9 0 0 1-1 4.2M16.5 15a12 12 0 0 1-1 4M4.5 8.5a8.5 8.5 0 0 1 15 .5M20 13v.5", key: "a" }]]);
export const CreditCard = i("nd-card", [...duo("rect", { x: 2.5, y: 5, width: 19, height: 14, rx: 2.5 }, "a"), ["path", { d: "M2.5 10h19M6 15h4", key: "b" }]]);
export const IdCard = i("nd-id-card", [...duo("rect", { x: 2.5, y: 4.5, width: 19, height: 15, rx: 2.5 }, "a"), ["circle", { cx: 8.5, cy: 11, r: 2, key: "b" }], ["path", { d: "M5.5 16a3.5 3.5 0 0 1 6 0M14 10h4M14 14h4", key: "c" }]]);
export const CircleDollarSign = i("nd-dollar", [...duo("circle", { cx: 12, cy: 12, r: 9 }, "a"), ["path", { d: "M15 9.3a3 3 0 0 0-3-1.5c-1.7 0-3 .9-3 2.1 0 2.9 6 1.6 6 4.4 0 1.3-1.3 2.1-3 2.1a3 3 0 0 1-3-1.5M12 6v12", key: "b" }]]);
export const Scale = i("nd-scale", [
  ["path", { d: "M12 3.5v17M7.5 20.5h9M5 7h14", key: "a" }],
  ...duo("path", { d: "M5 7 2.5 13a2.5 2.5 0 0 0 5 0z" }, "b"),
  ...duo("path", { d: "M19 7l-2.5 6a2.5 2.5 0 0 0 5 0z" }, "c"),
]);
export const Landmark = i("nd-landmark", [...duo("path", { d: "M3.5 9.5 12 4l8.5 5.5z" }, "a"), ["path", { d: "M5.5 10v8M10 10v8M14 10v8M18.5 10v8M3.5 20.5h17", key: "b" }]]);
export const Gem = i("nd-gem", [...duo("path", { d: "M6 3.5h12l3.5 5L12 20.5 2.5 8.5z" }, "a"), ["path", { d: "M2.5 8.5h19M9 3.5 7.5 8.5 12 20.5l4.5-12L15 3.5", key: "b" }]]);
export const QrCode = i("nd-qr", [
  ...duo("rect", { x: 3.5, y: 3.5, width: 7, height: 7, rx: 1.5 }, "a"),
  ...duo("rect", { x: 13.5, y: 3.5, width: 7, height: 7, rx: 1.5 }, "b"),
  ...duo("rect", { x: 3.5, y: 13.5, width: 7, height: 7, rx: 1.5 }, "c"),
  ["path", { d: "M14 14h2.5v2.5M20.5 14v.1M14 20.5h3M20.5 18v2.5", key: "d" }],
]);

/* ---------------------------------------------------------------- things and tools */

export const Wrench = i("nd-wrench", duo("path", { d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.4-3.4a5.5 5.5 0 0 1-7.3 7.3l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a5.5 5.5 0 0 1 7.3-7.3z" }, "a"));
export const Hammer = i("nd-hammer", [["path", { d: "M14 8 4.5 17.5a2.1 2.1 0 0 0 3 3L17 11", key: "a" }], ...duo("path", { d: "M12.5 4.5l3-1.5 5.5 5.5-1.5 3-2.5.5-5-5z" }, "b")]);
export const Eraser = i("nd-eraser", [["path", { d: "M8 20.5h12.5", key: "a" }], ...duo("path", { d: "M4.5 15.5 13.5 6.5a2 2 0 0 1 2.8 0l2.7 2.7a2 2 0 0 1 0 2.8L11 20H8z" }, "b")]);
export const Terminal = i("nd-terminal", [...duo("rect", { x: 2.5, y: 4, width: 19, height: 16, rx: 3 }, "a"), ["path", { d: "m7 9.5 3 2.5-3 2.5M12.5 15H17", key: "b" }]]);
export const Tablet = i("nd-tablet", [...duo("rect", { x: 5, y: 2.5, width: 14, height: 19, rx: 2.5 }, "a"), ["path", { d: "M11 18.5h2", key: "b" }]]);
export const MonitorSmartphone = i("nd-devices", [
  ["path", { d: "M17 8V6a2 2 0 0 0-2-2H4.5a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2H12M7 20h5M9.5 15.5V20", key: "a" }],
  ...duo("rect", { x: 15, y: 10.5, width: 6.5, height: 10.5, rx: 1.8 }, "b"),
]);
export const Table2 = i("nd-table", [...duo("rect", { x: 3.5, y: 4, width: 17, height: 16, rx: 2.5 }, "a"), ["path", { d: "M3.5 9.5h17M3.5 14.8h17M9.5 4v16", key: "b" }]]);
export const Calculator = i("nd-calculator", [
  ...duo("rect", { x: 4.5, y: 2.5, width: 15, height: 19, rx: 2.5 }, "a"),
  ["rect", { x: 7.5, y: 5.5, width: 9, height: 4, rx: 1, key: "b" }],
  ...[8.5, 12, 15.5].flatMap((x) => [13.5, 17.5].map((y) => ["circle", { cx: x, cy: y, r: 1, ...DOT, key: `k${x}${y}` }] as IconNode[number])),
]);
export const Sigma = i("nd-sigma", [["path", { d: "M18 6.5V4H6l6 8-6 8h12v-2.5", strokeWidth: 2.2, key: "a" }]]);
export const Dices = i("nd-dices", [
  ...duo("rect", { x: 3, y: 3, width: 12, height: 12, rx: 2.5 }, "a"),
  ["path", { d: "M18 9h.5a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 9 18.5V18", key: "b" }],
  ...[[6.5, 6.5], [11.5, 11.5], [9, 9], [16, 16]].map(([x, y]) => ["circle", { cx: x, cy: y, r: 1, ...DOT, key: `d${x}${y}` }] as IconNode[number]),
]);
export const Dumbbell = i("nd-dumbbell", [["path", { d: "M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11", strokeWidth: 2.2, key: "a" }]]);
export const Bug = i("nd-bug", [...duo("rect", { x: 7, y: 7, width: 10, height: 13.5, rx: 5 }, "a"), ["path", { d: "M9 7.5a3 3 0 0 1 6 0M12 11v9.5M7 12H3.5M20.5 12H17M7 16.5l-3 1.5M17 16.5l3 1.5M7.5 9 4.5 7M16.5 9l3-2", key: "b" }]]);
export const Rocket = i("nd-rocket", [
  ...duo("path", { d: "M12 15.5 8.5 12c1-4.8 4.5-8.5 11-8.5 0 6.5-3.7 10-8.5 11z" }, "a"),
  ["path", { d: "M8.5 12H5l2-3.5h4M12 15.5V19l3.5-2v-4M6 17c-1.5 1-2 4-2 4s3-.5 4-2", key: "b" }],
]);
export const Palette = i("nd-palette", [
  ...duo("path", { d: "M12 20.5a8.5 8.5 0 1 1 8.5-8.5c0 2.5-2 3.5-3.5 3.5H15a1.8 1.8 0 0 0-1.3 3.1A1.7 1.7 0 0 1 12 20.5z" }, "a"),
  ...[[7.5, 11], [10, 7.5], [14.5, 7.5]].map(([x, y]) => ["circle", { cx: x, cy: y, r: 1.2, ...DOT, key: `p${x}` }] as IconNode[number]),
]);
export const Cake = i("nd-cake", [["path", { d: "M3.5 20.5h17", key: "a" }], ...duo("path", { d: "M5 20.5v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7" }, "b"), ["path", { d: "M5 15.5c2.3 1.5 4.7 1.5 7 0s4.7-1.5 7 0M12 11.5V8M12 4.5c.8.8.8 1.7 0 2.2-.8-.5-.8-1.4 0-2.2z", key: "c" }]]);
export const PackageOpen = i("nd-package", [...duo("path", { d: "M3.5 8 12 4l8.5 4v8.5L12 21l-8.5-4.5z" }, "a"), ["path", { d: "M3.5 8 12 12l8.5-4M12 12v9", key: "b" }]]);
export const Library = i("nd-library", [...duo("rect", { x: 3.5, y: 4, width: 4, height: 16.5, rx: 1 }, "a"), ["rect", { x: 8.5, y: 4, width: 4, height: 16.5, rx: 1, key: "b" }], ["path", { d: "m14.5 5.5 3.7-1 4 15.3-3.7 1z", key: "c" }]]);
export const SmilePlus = i("nd-smile-plus", [...duo("path", { d: "M20.5 12A8.5 8.5 0 1 1 12 3.5" }, "a"), ["path", { d: "M8.5 14a4 4 0 0 0 7 0M18.5 2.5v6M15.5 5.5h6", key: "b" }], ["circle", { cx: 9, cy: 10, r: 1, ...DOT, key: "c" }], ["circle", { cx: 15, cy: 10, r: 1, ...DOT, key: "d" }]]);
export const Languages = i("nd-languages", [["path", { d: "M3.5 6h9M8 4v2M5.5 6c.5 3 2.6 5.5 5.5 7M10.5 6c-.5 3-2.6 5.5-5.5 7M13 20.5l4-9 4 9M14.4 17.5h5.2", key: "a" }]]);
export const Brain = i("nd-brain", [
  ...duo("path", { d: "M12 5a3 3 0 0 0-5.5 1.6A3 3 0 0 0 4.5 11.4 3 3 0 0 0 5.6 16 3.5 3.5 0 0 0 12 18.5z" }, "a"),
  ...flip(duo("path", { d: "M12 5a3 3 0 0 0-5.5 1.6A3 3 0 0 0 4.5 11.4 3 3 0 0 0 5.6 16 3.5 3.5 0 0 0 12 18.5z" }, "b"), FLIP_X),
  ["path", { d: "M12 5v15", key: "c" }],
]);
export const Wand2 = i("nd-wand", [
  ["path", { d: "M3.5 20.5 15 9", strokeWidth: 2.2, key: "a" }],
  ["path", { d: "M15 3l.7 1.8 1.8.7-1.8.7L15 8l-.7-1.8-1.8-.7 1.8-.7zM19.5 9.5l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z", ...DOT, key: "b" }],
]);
export const HeartHandshake = i("nd-heart-care", [
  ...duo("path", { d: "M12 20s-8-4.6-8-10.5A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 8 2.7C20 15.4 12 20 12 20z" }, "a"),
  ["path", { d: "m8.8 12.2 2.2 2.2 4.2-4.2", key: "b" }],
]);
export const BookOpenCheck = i("nd-book-check", [
  ...duo("path", { d: "M3 5.5h5a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H3z" }, "a"),
  ["path", { d: "M21 12V5.5h-5a4 4 0 0 0-4 4v11", key: "b" }],
  ["path", { d: "m15 17.5 1.8 1.8 4-4", strokeWidth: 2.2, key: "c" }],
]);
export const BookMarked = i("nd-book-marked", [
  ...duo("path", { d: "M4.5 19V5.5a2 2 0 0 1 2-2h13v15h-13a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13" }, "a"),
  ["path", { d: "M10 3.5v7l2-1.5 2 1.5v-7", key: "b" }],
]);
const bookmark: IconNode = duo("path", { d: "M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4-6.5 4v-16a1 1 0 0 1 1-1z" }, "b");
export const BookmarkCheck = i("nd-bookmark-check", [...bookmark, ["path", { d: "m9.5 10 2 2 3.5-3.5", key: "x" }]]);
export const BookmarkX = i("nd-bookmark-x", [...bookmark, ["path", { d: "M10 8l4 4M14 8l-4 4", key: "x" }]]);
export const ClipboardPen = i("nd-clipboard-pen", [
  ...duo("path", { d: "M9 4.5H6.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-13a2 2 0 0 0-2-2H15" }, "a"),
  ["rect", { x: 9, y: 3, width: 6, height: 3, rx: 1, key: "b" }],
  ["path", { d: "M9 17v-1.7l4.5-4.5 1.7 1.7L10.7 17z", key: "c" }],
]);
export const PencilLine = i("nd-pencil-line", [...duo("path", { d: "M15.5 4.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" }, "a"), ["path", { d: "M13 20.5h7.5", key: "b" }]]);
/** Dislike: the like hand turned upside down. */
export const ThumbsDown = i(
  "nd-dislike",
  flip(
    [
      ["path", { d: "M7 10.5h-2.5A1.5 1.5 0 0 0 3 12v7a1.5 1.5 0 0 0 1.5 1.5H7z", ...T, key: "t" }],
      ["path", { d: "M7 10.5h-2.5A1.5 1.5 0 0 0 3 12v7a1.5 1.5 0 0 0 1.5 1.5H7zM7 10.5 10.5 3a2.5 2.5 0 0 1 2.5 2.5V9h5.2a2 2 0 0 1 2 2.4l-1.4 7.2a2.5 2.5 0 0 1-2.5 1.9H7", key: "a" }],
    ],
    FLIP_Y,
  ),
);
/** Keep a panel floating as a bubble (chat head): a panel with an arrow lifting a round bubble out of its corner. */
export const PictureInPicture2 = i("nd-bubble", [
  ["path", { d: "M11 4.5H6A2.5 2.5 0 0 0 3.5 7v11A2.5 2.5 0 0 0 6 20.5h11a2.5 2.5 0 0 0 2.5-2.5v-5", key: "a" }],
  ["circle", { cx: 17.5, cy: 6.5, r: 3.5, fill: "currentColor", fillOpacity: 0.32, key: "t" }],
  ["circle", { cx: 17.5, cy: 6.5, r: 3.5, key: "b" }],
  ["path", { d: "M8.5 15.5 13.5 10.5", key: "c" }],
  ["path", { d: "M9.5 10.5h4v4", key: "d" }],
]);
