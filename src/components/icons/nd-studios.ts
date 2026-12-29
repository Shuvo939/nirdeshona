import { createLucideIcon, type IconNode } from "lucide-react";

/* The eight studios of the tools (components/tools). Same grid, caps and tint as ./nd-icons. */
const T = { fill: "currentColor", fillOpacity: 0.14, stroke: "none" } as const;
const DOT = { fill: "currentColor", stroke: "none" } as const;
const i = (name: string, node: IconNode) => createLucideIcon(name, node);
const duo = (tag: "path" | "circle" | "rect", attrs: Record<string, string | number>, key: string): IconNode => [
  [tag, { ...attrs, ...T, key: `${key}t` }],
  [tag, { ...attrs, key }],
];

/** A page with a person at its head. */
export const CvStudioIcon = i("nd-studio-cv", [...duo("rect", { x: 4.5, y: 3, width: 15, height: 18, rx: 2.5 }, "a"), ["circle", { cx: 9.2, cy: 8, r: 1.7, key: "b" }], ["path", { d: "M7 13c.3-1.3 1.1-2 2.2-2s1.9.7 2.2 2M14 7.5h2.5M14 10.5h2.5M7.5 16.2h9M7.5 18.4h5.5", key: "c" }]]);
/** A portrait in crop marks. */
export const PhotoStudioIcon = i("nd-studio-photo", [["path", { d: "M3.5 8V5.5a2 2 0 0 1 2-2H8M16 3.5h2.5a2 2 0 0 1 2 2V8M20.5 16v2.5a2 2 0 0 1-2 2H16M8 20.5H5.5a2 2 0 0 1-2-2V16", key: "a" }], ...duo("circle", { cx: 12, cy: 9.8, r: 2.6 }, "b"), ...duo("path", { d: "M7 17.5c.5-2.7 2.4-4 5-4s4.5 1.3 5 4z" }, "c")]);
/** Two sheets, the front one with a folded corner. */
export const PdfStudioIcon = i("nd-studio-pdf", [["path", { d: "M5 17.5V5.5A2.5 2.5 0 0 1 7.5 3H13", key: "a" }], ...duo("path", { d: "M8.5 8.2A2.2 2.2 0 0 1 10.7 6h4.8L20 10.5v8.3a2.2 2.2 0 0 1-2.2 2.2h-7.1a2.2 2.2 0 0 1-2.2-2.2z" }, "b"), ["path", { d: "M15.3 6.2V9.5a1.2 1.2 0 0 0 1.2 1.2h3.3M11.5 14h5.5M11.5 17h3.5", key: "c" }]]);
/** A letter coming out of its envelope. */
export const LettersStudioIcon = i("nd-studio-letters", [["path", { d: "M6.5 10V5a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 17.5 5v5M9.5 7h5M9.5 9.7h3", key: "a" }], ...duo("path", { d: "M3.5 10.5 12 15.5l8.5-5v8A2 2 0 0 1 18.5 20.5h-13a2 2 0 0 1-2-2z" }, "b")]);
/** A mark sheet with a rising line. */
export const ResultsIcon = i("nd-studio-results", [...duo("rect", { x: 3.5, y: 3.5, width: 17, height: 17, rx: 3 }, "a"), ["path", { d: "M7 15.5l3.2-3.7 2.7 2.2 4.1-5.2M14 8.5h3.2v3.2", key: "b" }]]);
/** Lines of text with a cursor. */
export const TextStudioIcon = i("nd-studio-text", [["path", { d: "M4 6h9M4 11h7M4 16h9M4 20.5h5", key: "a" }], ["path", { d: "M17.5 4.5v15M15.5 3.5c1.2 0 2 .4 2 1.2 0-.8.8-1.2 2-1.2M15.5 20.5c1.2 0 2-.4 2-1.2 0 .8.8 1.2 2 1.2", key: "b" }]]);
/** A calculator with a big equals key. */
export const CalcIcon = i("nd-studio-calc", [...duo("rect", { x: 5, y: 3, width: 14, height: 18, rx: 2.5 }, "a"), ["path", { d: "M8.5 7h7M13 13h3M13 16.5h3", key: "b" }], ["circle", { cx: 9, cy: 12, r: 1, ...DOT, key: "c" }], ["circle", { cx: 9, cy: 16.7, r: 1, ...DOT, key: "d" }]]);
/** A day of the calendar with a small clock on it. */
export const DailyIcon = i("nd-studio-daily", [...duo("path", { d: "M3.5 8.5A2.5 2.5 0 0 1 6 6h11a2.5 2.5 0 0 1 2.5 2.5v2.7A5.6 5.6 0 0 0 11.3 20H6a2.5 2.5 0 0 1-2.5-2.5z" }, "a"), ["path", { d: "M8 3.5V7M15 3.5V7M3.5 10.5H13", key: "b" }], ["circle", { cx: 16.5, cy: 16.5, r: 4, key: "c" }], ["path", { d: "M16.5 14.5v2.1l1.4.9", key: "d" }]]);
