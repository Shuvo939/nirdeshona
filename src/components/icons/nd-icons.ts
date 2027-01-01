import { createLucideIcon, type IconNode } from "lucide-react";

/*
 * Nirdeshona's icons. Same props as lucide (className, size, strokeWidth, aria-*), on its 24px grid. The
 * outlines are lucide's (ISC licence), which stay sharp at 16 to 20px; most carry a soft duotone fill in
 * the current colour (14% opacity). Only what lucide has no picture for is drawn by ourselves (exam,
 * progress, community, feed, Disha). A new icon: take lucide's outline and tint its main shape; a drawing of our own
 * must fill the grid and be looked at 16px high before it stays. Inline SVG only: no images, no extra requests, tree-shaken like lucide.
 */

const T = { fill: "currentColor", fillOpacity: 0.14, stroke: "none" } as const;
const DOT = { fill: "currentColor", stroke: "none" } as const;
const i = (name: string, node: IconNode) => createLucideIcon(name, node);

/* ---------------------------------------------------------------- navigation */

export const House = i("nd-house", [
  ["path", { d: "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", ...T, key: "t0" }],
  ["path", { d: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8", key: "a" }],
  ["path", { d: "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", key: "b" }],
]);

/** The menu: three equal bars, drawn a little heavier so it is easy to find. */
export const Menu = i("nd-menu", [["path", { d: "M4 6.5h16M4 12h16M4 17.5h16", strokeWidth: 2.15, key: "a" }]]);

/** The course contents: small tinted bullets and bars of falling length, in the set's usual weight. */
export const List = i("nd-list", [
  ["circle", { cx: 5, cy: 6.5, r: 1.8, ...T, key: "t1" }],
  ["circle", { cx: 5, cy: 12, r: 1.8, ...T, key: "t2" }],
  ["circle", { cx: 5, cy: 17.5, r: 1.8, ...T, key: "t3" }],
  ["circle", { cx: 5, cy: 6.5, r: 1.8, key: "a1" }],
  ["circle", { cx: 5, cy: 12, r: 1.8, key: "a2" }],
  ["circle", { cx: 5, cy: 17.5, r: 1.8, key: "a3" }],
  ["path", { d: "M10 6.5h10M10 12h8M10 17.5h5.5", key: "l" }],
]);

export const LayoutGrid = i("nd-layout-grid", [
  ["rect", { width: 7, height: 7, x: 3, y: 3, rx: 1, ...T, key: "t0" }],
  ["rect", { width: 7, height: 7, x: 3, y: 3, rx: 1, key: "a" }],
  ["rect", { width: 7, height: 7, x: 14, y: 3, rx: 1, key: "b" }],
  ["rect", { width: 7, height: 7, x: 14, y: 14, rx: 1, key: "c" }],
  ["rect", { width: 7, height: 7, x: 3, y: 14, rx: 1, key: "d" }],
]);

export const Search = i("nd-search", [
  ["circle", { cx: 11, cy: 11, r: 8, ...T, key: "t0" }],
  ["path", { d: "m21 21-4.34-4.34", key: "a" }],
  ["circle", { cx: 11, cy: 11, r: 8, key: "b" }],
]);

export const Plus = i("nd-plus", [
  ["path", { d: "M5 12h14", key: "a" }],
  ["path", { d: "M12 5v14", key: "b" }],
]);

/** Back: drawn heavier than the rest, so it is easy to find and tap. */
export const ArrowLeft = i("nd-arrow-left", [["path", { d: "M19.5 12H5M10.5 5.5 4 12l6.5 6.5", strokeWidth: 2.15, key: "a" }]]);
export const ArrowRight = i("nd-arrow-right", [
  ["path", { d: "M5 12h14", key: "a" }],
  ["path", { d: "m12 5 7 7-7 7", key: "b" }],
]);

export const Share2 = i("nd-share-2", [
  ["circle", { cx: 18, cy: 5, r: 3, key: "a" }],
  ["circle", { cx: 6, cy: 12, r: 3, key: "b" }],
  ["circle", { cx: 18, cy: 19, r: 3, key: "c" }],
  ["line", { x1: 8.59, x2: 15.42, y1: 13.51, y2: 17.49, key: "d" }],
  ["line", { x1: 15.41, x2: 8.59, y1: 6.51, y2: 10.49, key: "e" }],
]);

export const Bell = i("nd-bell", [
  ["path", { d: "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326", ...T, key: "t0" }],
  ["path", { d: "M10.268 21a2 2 0 0 0 3.464 0", key: "a" }],
  ["path", { d: "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326", key: "b" }],
]);

export const Settings = i("nd-settings", [
  ["path", { d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915", ...T, key: "t0" }],
  ["path", { d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915", key: "a" }],
  ["circle", { cx: 12, cy: 12, r: 3, key: "b" }],
]);

/* ---------------------------------------------------------------- people & talk */

export const UserRound = i("nd-user-round", [
  ["circle", { cx: 12, cy: 8, r: 5, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 8, r: 5, key: "a" }],
  ["path", { d: "M20 21a8 8 0 0 0-16 0", key: "b" }],
]);
export const User = i("nd-user", [
  ["circle", { cx: 12, cy: 8, r: 5, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 8, r: 5, key: "a" }],
  ["path", { d: "M20 21a8 8 0 0 0-16 0", key: "b" }],
]);

export const Users = i("nd-users", [
  ["circle", { cx: 10, cy: 8, r: 5, ...T, key: "t0" }],
  ["path", { d: "M18 21a8 8 0 0 0-16 0", key: "a" }],
  ["circle", { cx: 10, cy: 8, r: 5, key: "b" }],
  ["path", { d: "M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3", key: "c" }],
]);
export const UsersRound = i("nd-users-round", [
  ["circle", { cx: 10, cy: 8, r: 5, ...T, key: "t0" }],
  ["path", { d: "M18 21a8 8 0 0 0-16 0", key: "a" }],
  ["circle", { cx: 10, cy: 8, r: 5, key: "b" }],
  ["path", { d: "M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3", key: "c" }],
]);

export const MessageCircle = i("nd-message-circle", [
  ["path", { d: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719", ...T, key: "t0" }],
  ["path", { d: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719", key: "a" }],
  ["path", { d: "M8 12h.01", key: "b" }],
  ["path", { d: "M12 12h.01", key: "c" }],
  ["path", { d: "M16 12h.01", key: "d" }],
]);

export const MessageSquare = i("nd-message-square", [
  ["path", { d: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z", ...T, key: "t0" }],
  ["path", { d: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z", key: "a" }],
  ["path", { d: "M12 11h.01", key: "b" }],
  ["path", { d: "M16 11h.01", key: "c" }],
  ["path", { d: "M8 11h.01", key: "d" }],
]);
export const MessageSquareText = i("nd-message-square-text", [
  ["path", { d: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z", ...T, key: "t0" }],
  ["path", { d: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z", key: "a" }],
  ["path", { d: "M7 11h10", key: "b" }],
  ["path", { d: "M7 15h6", key: "c" }],
  ["path", { d: "M7 7h8", key: "d" }],
]);
export const MessagesSquare = i("nd-messages-square", [
  ["path", { d: "M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z", ...T, key: "t0" }],
  ["path", { d: "M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z", key: "a" }],
  ["path", { d: "M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1", key: "b" }],
]);

export const MessageCircleQuestion = i("nd-message-circle-question", [
  ["path", { d: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719", ...T, key: "t0" }],
  ["path", { d: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719", key: "a" }],
  ["path", { d: "M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5", key: "b" }],
  ["path", { d: "M12 17h.01", key: "c" }],
]);
export const CircleHelp = i("nd-circle-help", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5", key: "b" }],
  ["path", { d: "M12 17h.01", key: "c" }],
]);
export const HelpCircle = i("nd-help-circle", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5", key: "b" }],
  ["path", { d: "M12 17h.01", key: "c" }],
]);

export const Mail = i("nd-mail", [
  ["rect", { x: 2, y: 4, width: 20, height: 16, rx: 2, ...T, key: "t0" }],
  ["path", { d: "m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7", key: "a" }],
  ["rect", { x: 2, y: 4, width: 20, height: 16, rx: 2, key: "b" }],
]);

export const Send = i("nd-send", [
  ["path", { d: "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z", ...T, key: "t0" }],
  ["path", { d: "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z", key: "a" }],
  ["path", { d: "m21.854 2.147-10.94 10.939", key: "b" }],
]);

export const Megaphone = i("nd-megaphone", [
  ["path", { d: "M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z", ...T, key: "t0" }],
  ["path", { d: "M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z", key: "a" }],
  ["path", { d: "M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14", key: "b" }],
  ["path", { d: "M8 6v8", key: "c" }],
]);

export const Newspaper = i("nd-newspaper", [
  ["path", { d: "M15 18h-5", key: "a" }],
  ["path", { d: "M18 14h-8", key: "b" }],
  ["path", { d: "M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2", key: "c" }],
  ["rect", { width: 8, height: 4, x: 10, y: 6, rx: 1, key: "d" }],
]);

/* ---------------------------------------------------------------- study */

export const BookOpen = i("nd-book-open", [
  ["path", { d: "M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z", ...T, key: "t0" }],
  ["path", { d: "M12 5v16", key: "a" }],
  ["path", { d: "M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z", key: "b" }],
]);
export const BookOpenText = i("nd-book-open-text", [
  ["path", { d: "M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z", ...T, key: "t0" }],
  ["path", { d: "M12 5v16", key: "a" }],
  ["path", { d: "M16 13h2", key: "b" }],
  ["path", { d: "M16 9h2", key: "c" }],
  ["path", { d: "M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z", key: "d" }],
  ["path", { d: "M6 13h2", key: "e" }],
  ["path", { d: "M6 9h2", key: "f" }],
]);

export const GraduationCap = i("nd-graduation-cap", [
  ["path", { d: "M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z", ...T, key: "t0" }],
  ["path", { d: "M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z", key: "a" }],
  ["path", { d: "M22 10v6", key: "b" }],
  ["path", { d: "M6 12.5V16a6 3 0 0 0 12 0v-3.5", key: "c" }],
]);

/** The AI tutor: a friendly robot with a spark. */
export const Bot = i("nd-ai-tutor", [
  ["rect", { x: 3, y: 7, width: 16, height: 13, rx: 4.5, ...T, key: "t" }],
  ["rect", { x: 3, y: 7, width: 16, height: 13, rx: 4.5, key: "a" }],
  ["path", { d: "M11 7V4.5", key: "b" }],
  ["circle", { cx: 11, cy: 3.5, r: 1.2, ...DOT, key: "c" }],
  ["circle", { cx: 7.8, cy: 12.8, r: 1.4, ...DOT, key: "e1" }],
  ["circle", { cx: 14.2, cy: 12.8, r: 1.4, ...DOT, key: "e2" }],
  ["path", { d: "M8.8 16.4c1.3.9 3.1.9 4.4 0", key: "m" }],
  ["path", { d: "M20.6 2.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z", fill: "currentColor", strokeWidth: 1, key: "s" }],
]);

export const FlaskConical = i("nd-flask-conical", [
  ["path", { d: "M6.453 15h11.094l2.208 4.04A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96z", ...T, key: "t0" }],
  ["path", { d: "M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2", key: "a" }],
  ["path", { d: "M6.453 15h11.094", key: "b" }],
  ["path", { d: "M8.5 2h7", key: "c" }],
]);

export const Code2 = i("nd-code-2", [
  ["path", { d: "m18 16 4-4-4-4", key: "a" }],
  ["path", { d: "m6 8-4 4 4 4", key: "b" }],
  ["path", { d: "m14.5 4-5 16", key: "c" }],
]);

export const Trophy = i("nd-trophy", [
  ["path", { d: "M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z", ...T, key: "t0" }],
  ["path", { d: "M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2", key: "a" }],
  ["path", { d: "M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2", key: "b" }],
  ["path", { d: "M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3", key: "c" }],
  ["path", { d: "M4 22h16", key: "d" }],
  ["path", { d: "M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z", key: "e" }],
  ["path", { d: "M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3", key: "f" }],
]);

/** Exams: a scroll headed EXAM, a ticked and an open question under it, and a pencil writing on it. */
export const ClipboardCheck = i("nd-exam", [
  ["path", { d: "M4 2h13.5A2.5 2.5 0 0 1 20 4.5V19a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V4a2 2 0 0 0-2-2z", ...T, key: "t" }],
  ["path", { d: "M20 9V4.5A2.5 2.5 0 0 0 17.5 2H4a2 2 0 0 1 2 2v15a3 3 0 0 0 3 3h3", strokeWidth: 1.8, key: "a" }],
  ["path", { d: "M6 7.5H3a1 1 0 0 1-1-1V4a2 2 0 0 1 4 0", strokeWidth: 1.8, key: "b" }],
  ["path", { d: "M9.3 5.2H8v3.6h1.3M8 7h1.1M10.3 5.2l1.7 3.6M12 5.2l-1.7 3.6M13 8.8l.95-3.6.95 3.6M15.9 8.8V5.2l.85 1.7.85-1.7v3.6", strokeWidth: 1, key: "x" }],
  ["path", { d: "M9.5 13h5M9.5 17h2", strokeWidth: 1.8, key: "l" }],
  ["path", { d: "M21.4 13.2a1.5 1.5 0 0 0-2.1-.1l-4.8 5-.7 2.9 2.9-.7 4.8-5a1.5 1.5 0 0 0-.1-2.1z", strokeWidth: 1.8, key: "p" }],
]);
export const ClipboardList = i("nd-clipboard-list", [
  ["rect", { width: 8, height: 4, x: 8, y: 2, rx: 1, ry: 1, key: "a" }],
  ["path", { d: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2", key: "b" }],
  ["path", { d: "M12 11h4", key: "c" }],
  ["path", { d: "M12 16h4", key: "d" }],
  ["path", { d: "M8 11h.01", key: "e" }],
  ["path", { d: "M8 16h.01", key: "f" }],
]);

export const ListChecks = i("nd-list-checks", [
  ["path", { d: "M13 5h8", key: "a" }],
  ["path", { d: "M13 12h8", key: "b" }],
  ["path", { d: "M13 19h8", key: "c" }],
  ["path", { d: "m3 17 2 2 4-4", key: "d" }],
  ["path", { d: "m3 7 2 2 4-4", key: "e" }],
]);

export const NotebookPen = i("nd-notebook-pen", [
  ["path", { d: "M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z", ...T, key: "t0" }],
  ["path", { d: "M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4", key: "a" }],
  ["path", { d: "M2 6h4", key: "b" }],
  ["path", { d: "M2 10h4", key: "c" }],
  ["path", { d: "M2 14h4", key: "d" }],
  ["path", { d: "M2 18h4", key: "e" }],
  ["path", { d: "M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z", key: "f" }],
]);

export const FileText = i("nd-file-text", [
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", ...T, key: "t0" }],
  ["path", { d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z", key: "a" }],
  ["path", { d: "M14 2v5a1 1 0 0 0 1 1h5", key: "b" }],
  ["path", { d: "M10 9H8", key: "c" }],
  ["path", { d: "M16 13H8", key: "d" }],
  ["path", { d: "M16 17H8", key: "e" }],
]);

export const Bookmark = i("nd-bookmark", [
  ["path", { d: "M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z", ...T, key: "t0" }],
  ["path", { d: "M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z", key: "a" }],
]);

export const Award = i("nd-award", [
  ["circle", { cx: 12, cy: 8, r: 6, ...T, key: "t0" }],
  ["path", { d: "m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526", key: "a" }],
  ["circle", { cx: 12, cy: 8, r: 6, key: "b" }],
]);
export const Medal = i("nd-medal", [
  ["circle", { cx: 12, cy: 17, r: 5, ...T, key: "t0" }],
  ["path", { d: "M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15", key: "a" }],
  ["path", { d: "M11 12 5.12 2.2", key: "b" }],
  ["path", { d: "m13 12 5.88-9.8", key: "c" }],
  ["path", { d: "M8 7h8", key: "d" }],
  ["circle", { cx: 12, cy: 17, r: 5, key: "e" }],
  ["path", { d: "M12 18v-2h-.5", key: "f" }],
]);
export const BadgeCheck = i("nd-badge-check", [
  ["path", { d: "M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z", ...T, key: "t0" }],
  ["path", { d: "M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z", key: "a" }],
  ["path", { d: "m16 9-5.5 5.5L8 12", key: "b" }],
]);

export const Star = i("nd-star", [
  ["path", { d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z", ...T, key: "t0" }],
  ["path", { d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z", key: "a" }],
]);

export const Target = i("nd-target", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["circle", { cx: 12, cy: 12, r: 6, key: "b" }],
  ["circle", { cx: 12, cy: 12, r: 2, key: "c" }],
]);

export const Lightbulb = i("nd-lightbulb", [
  ["path", { d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5", ...T, key: "t0" }],
  ["path", { d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5", key: "a" }],
  ["path", { d: "M9 18h6", key: "b" }],
  ["path", { d: "M10 22h4", key: "c" }],
]);

export const Sparkles = i("nd-sparkles", [
  ["path", { d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z", ...T, key: "t0" }],
  ["path", { d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z", key: "a" }],
  ["path", { d: "M20 2v4", key: "b" }],
  ["path", { d: "M22 4h-4", key: "c" }],
  ["circle", { cx: 4, cy: 20, r: 2, key: "d" }],
]);

export const Flame = i("nd-flame", [
  ["path", { d: "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4", ...T, key: "t0" }],
  ["path", { d: "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4", key: "a" }],
]);

/* ---------------------------------------------------------------- time */

export const Clock = i("nd-clock", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "M12 6v6l4 2", key: "b" }],
]);

export const Timer = i("nd-timer", [
  ["circle", { cx: 12, cy: 14, r: 8, ...T, key: "t0" }],
  ["line", { x1: 10, x2: 14, y1: 2, y2: 2, key: "a" }],
  ["line", { x1: 12, x2: 15, y1: 14, y2: 11, key: "b" }],
  ["circle", { cx: 12, cy: 14, r: 8, key: "c" }],
]);

export const Hourglass = i("nd-hourglass", [
  ["path", { d: "M5 22h14", key: "a" }],
  ["path", { d: "M5 2h14", key: "b" }],
  ["path", { d: "M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22", key: "c" }],
  ["path", { d: "M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2", key: "d" }],
]);

export const CalendarDays = i("nd-calendar-days", [
  ["rect", { x: 3, y: 3, width: 18, height: 18, rx: 2, ...T, key: "t0" }],
  ["path", { d: "M8 2v3", key: "a" }],
  ["path", { d: "M16 2v3", key: "b" }],
  ["rect", { x: 3, y: 3, width: 18, height: 18, rx: 2, key: "c" }],
  ["path", { d: "M3 9h18", key: "d" }],
  ["path", { d: "M8 13h.01", key: "e" }],
  ["path", { d: "M12 13h.01", key: "f" }],
  ["path", { d: "M16 13h.01", key: "g" }],
  ["path", { d: "M8 17h.01", key: "h" }],
  ["path", { d: "M12 17h.01", key: "i" }],
  ["path", { d: "M16 17h.01", key: "j" }],
]);
export const Calendar = i("nd-calendar", [
  ["rect", { x: 3, y: 3, width: 18, height: 18, rx: 2, ...T, key: "t0" }],
  ["path", { d: "M8 2v3", key: "a" }],
  ["path", { d: "M16 2v3", key: "b" }],
  ["rect", { x: 3, y: 3, width: 18, height: 18, rx: 2, key: "c" }],
  ["path", { d: "M3 9h18", key: "d" }],
]);

export const CalendarClock = i("nd-calendar-clock", [
  ["path", { d: "M3 9V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4z", ...T, key: "t0" }],
  ["path", { d: "M16 2v3", key: "a" }],
  ["path", { d: "M17 15.5v1.7l1 .625", key: "b" }],
  ["path", { d: "M21 8.936V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h3.935", key: "c" }],
  ["path", { d: "M3 9h9.873", key: "d" }],
  ["path", { d: "M8 2v3", key: "e" }],
  ["circle", { cx: 17, cy: 17, r: 5, key: "f" }],
]);

/* ---------------------------------------------------------------- progress & data */

/** My progress (own name): a ring that is mostly done, with a tick. */
export const Progress = i("nd-progress", [
  ["circle", { cx: 12, cy: 12, r: 8.5, ...T, key: "t" }],
  ["path", { d: "M12 3.5a8.5 8.5 0 1 1-8.5 8.5", key: "a" }],
  ["path", { d: "M12 3.5a8.5 8.5 0 0 0-8.5 8.5", strokeOpacity: 0.35, key: "b" }],
  ["path", { d: "m8.5 12.2 2.4 2.3 4.6-4.7", key: "c" }],
]);
export const BarChart3 = i("nd-bar-chart-3", [
  ["path", { d: "M3 3v16a2 2 0 0 0 2 2h16", key: "a" }],
  ["path", { d: "M18 17V9", key: "b" }],
  ["path", { d: "M13 17V5", key: "c" }],
  ["path", { d: "M8 17v-3", key: "d" }],
]);
export const ChartColumn = i("nd-chart-column", [
  ["path", { d: "M3 3v16a2 2 0 0 0 2 2h16", key: "a" }],
  ["path", { d: "M18 17V9", key: "b" }],
  ["path", { d: "M13 17V5", key: "c" }],
  ["path", { d: "M8 17v-3", key: "d" }],
]);

export const TrendingUp = i("nd-trending-up", [
  ["path", { d: "M16 7h6v6", key: "a" }],
  ["path", { d: "m22 7-8.5 8.5-5-5L2 17", key: "b" }],
]);

export const Gauge = i("nd-gauge", [
  ["path", { d: "m12 14 4-4", key: "a" }],
  ["path", { d: "M3.34 19a10 10 0 1 1 17.32 0", key: "b" }],
]);

export const Database = i("nd-database", [
  ["ellipse", { cx: 12, cy: 5, rx: 9, ry: 3, ...T, key: "t0" }],
  ["ellipse", { cx: 12, cy: 5, rx: 9, ry: 3, key: "a" }],
  ["path", { d: "M3 5V19A9 3 0 0 0 21 19V5", key: "b" }],
  ["path", { d: "M3 12A9 3 0 0 0 21 12", key: "c" }],
]);

export const Layers = i("nd-layers", [
  ["path", { d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z", ...T, key: "t0" }],
  ["path", { d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z", key: "a" }],
  ["path", { d: "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12", key: "b" }],
  ["path", { d: "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17", key: "c" }],
]);

/* ---------------------------------------------------------------- devices & world */

export const Smartphone = i("nd-smartphone", [
  ["rect", { x: 6, y: 2, width: 12, height: 20, rx: 2, ry: 2, ...T, key: "t0" }],
  ["rect", { x: 6, y: 2, width: 12, height: 20, rx: 2, ry: 2, key: "a" }],
  ["path", { d: "M12 18h.01", key: "b" }],
]);

export const Monitor = i("nd-monitor", [
  ["rect", { width: 20, height: 14, x: 2, y: 3, rx: 2, ...T, key: "t0" }],
  ["rect", { width: 20, height: 14, x: 2, y: 3, rx: 2, key: "a" }],
  ["line", { x1: 8, x2: 16, y1: 21, y2: 21, key: "b" }],
  ["line", { x1: 12, x2: 12, y1: 17, y2: 21, key: "c" }],
]);
export const Laptop = i("nd-laptop", [
  ["path", { d: "M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z", ...T, key: "t0" }],
  ["path", { d: "M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z", key: "a" }],
  ["path", { d: "M20.054 15.987H3.946", key: "b" }],
]);

export const Globe = i("nd-globe", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20", key: "b" }],
  ["path", { d: "M2 12h20", key: "c" }],
]);
export const Globe2 = i("nd-globe-2", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["path", { d: "M21.54 15H17a2 2 0 0 0-2 2v4.54", key: "a" }],
  ["path", { d: "M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17", key: "b" }],
  ["path", { d: "M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05", key: "c" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "d" }],
]);

export const Infinity = i("nd-infinity", [
  ["path", { d: "M6 16c5 0 7-8 12-8a4 4 0 0 1 0 8c-5 0-7-8-12-8a4 4 0 1 0 0 8", ...T, key: "t0" }],
  ["path", { d: "M6 16c5 0 7-8 12-8a4 4 0 0 1 0 8c-5 0-7-8-12-8a4 4 0 1 0 0 8", key: "a" }],
]);

export const MapPin = i("nd-map-pin", [
  ["path", { d: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0", ...T, key: "t0" }],
  ["path", { d: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0", key: "a" }],
  ["circle", { cx: 12, cy: 10, r: 3, key: "b" }],
]);

export const Building2 = i("nd-building-2", [
  ["path", { d: "M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16", ...T, key: "t0" }],
  ["path", { d: "M10 12h4", key: "a" }],
  ["path", { d: "M10 8h4", key: "b" }],
  ["path", { d: "M14 21v-3a2 2 0 0 0-4 0v3", key: "c" }],
  ["path", { d: "M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2", key: "d" }],
  ["path", { d: "M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16", key: "e" }],
]);

export const School = i("nd-school", [
  ["path", { d: "M14 21v-3a2 2 0 0 0-4 0v3", key: "a" }],
  ["path", { d: "M18 4.933V21", key: "b" }],
  ["path", { d: "m4 6 7.106-3.79a2 2 0 0 1 1.788 0L20 6", key: "c" }],
  ["path", { d: "m6 11-3.52 2.147a1 1 0 0 0-.48.854V19a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a1 1 0 0 0-.48-.853L18 11", key: "d" }],
  ["path", { d: "M6 4.933V21", key: "e" }],
  ["circle", { cx: 12, cy: 9, r: 2, key: "f" }],
]);

/* ---------------------------------------------------------------- actions & states */

export const Lock = i("nd-lock", [
  ["rect", { width: 18, height: 11, x: 3, y: 11, rx: 2, ry: 2, ...T, key: "t0" }],
  ["rect", { width: 18, height: 11, x: 3, y: 11, rx: 2, ry: 2, key: "a" }],
  ["path", { d: "M7 11V7a5 5 0 0 1 10 0v4", key: "b" }],
]);

export const ShieldCheck = i("nd-shield-check", [
  ["path", { d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", ...T, key: "t0" }],
  ["path", { d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", key: "a" }],
  ["path", { d: "m9 12 2 2 4-4", key: "b" }],
]);

export const KeyRound = i("nd-key-round", [
  ["path", { d: "M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z", ...T, key: "t0" }],
  ["path", { d: "M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z", key: "a" }],
  ["circle", { cx: 16.5, cy: 7.5, r: .5, fill: "currentColor", key: "b" }],
]);

export const Trash2 = i("nd-trash-2", [
  ["path", { d: "M10 11v6", key: "a" }],
  ["path", { d: "M14 11v6", key: "b" }],
  ["path", { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6", key: "c" }],
  ["path", { d: "M3 6h18", key: "d" }],
  ["path", { d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2", key: "e" }],
]);

export const Pencil = i("nd-pencil", [
  ["path", { d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z", ...T, key: "t0" }],
  ["path", { d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z", key: "a" }],
  ["path", { d: "m15 5 4 4", key: "b" }],
]);
export const PenLine = i("nd-pen-line", [
  ["path", { d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z", ...T, key: "t0" }],
  ["path", { d: "M13 21h8", key: "a" }],
  ["path", { d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z", key: "b" }],
]);
export const SquarePen = i("nd-square-pen", [
  ["path", { d: "M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z", ...T, key: "t0" }],
  ["path", { d: "M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7", key: "a" }],
  ["path", { d: "M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z", key: "b" }],
]);

export const Download = i("nd-download", [
  ["path", { d: "M12 15V3", key: "a" }],
  ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "b" }],
  ["path", { d: "m7 10 5 5 5-5", key: "c" }],
]);
export const Upload = i("nd-upload", [
  ["path", { d: "M12 3v12", key: "a" }],
  ["path", { d: "m17 8-5-5-5 5", key: "b" }],
  ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "c" }],
]);

export const Eye = i("nd-eye", [
  ["path", { d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0", ...T, key: "t0" }],
  ["path", { d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0", key: "a" }],
  ["circle", { cx: 12, cy: 12, r: 3, key: "b" }],
]);

export const Heart = i("nd-heart", [
  ["path", { d: "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5", ...T, key: "t0" }],
  ["path", { d: "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5", key: "a" }],
]);

export const ThumbsUp = i("nd-thumbs-up", [
  ["path", { d: "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z", ...T, key: "t0" }],
  ["path", { d: "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z", key: "a" }],
  ["path", { d: "M7 10v12", key: "b" }],
]);

export const Flag = i("nd-flag", [
  ["path", { d: "M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528", key: "a" }],
]);

export const Info = i("nd-info", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "M12 16v-4", key: "b" }],
  ["path", { d: "M12 8h.01", key: "c" }],
]);

export const LifeBuoy = i("nd-life-buoy", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "a" }],
  ["path", { d: "m4.93 4.93 4.24 4.24", key: "b" }],
  ["path", { d: "m14.83 9.17 4.24-4.24", key: "c" }],
  ["path", { d: "m14.83 14.83 4.24 4.24", key: "d" }],
  ["path", { d: "m9.17 14.83-4.24 4.24", key: "e" }],
  ["circle", { cx: 12, cy: 12, r: 4, key: "f" }],
]);

export const Play = i("nd-play", [
  ["path", { d: "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z", ...T, key: "t0" }],
  ["path", { d: "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z", key: "a" }],
]);
export const PlayCircle = i("nd-play-circle", [
  ["circle", { cx: 12, cy: 12, r: 10, ...T, key: "t0" }],
  ["path", { d: "M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z", key: "a" }],
  ["circle", { cx: 12, cy: 12, r: 10, key: "b" }],
]);

export const Video = i("nd-video", [
  ["rect", { x: 2, y: 6, width: 14, height: 12, rx: 2, ...T, key: "t0" }],
  ["path", { d: "m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5", key: "a" }],
  ["rect", { x: 2, y: 6, width: 14, height: 12, rx: 2, key: "b" }],
]);

export const Gift = i("nd-gift", [
  ["rect", { x: 3, y: 7, width: 18, height: 4, rx: 1, ...T, key: "t0" }],
  ["path", { d: "M12 7v14", key: "a" }],
  ["path", { d: "M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8", key: "b" }],
  ["path", { d: "M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5", key: "c" }],
  ["rect", { x: 3, y: 7, width: 18, height: 4, rx: 1, key: "d" }],
]);

export const Wallet = i("nd-wallet", [
  ["path", { d: "M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1", key: "a" }],
  ["path", { d: "M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4", key: "b" }],
]);

export const Crown = i("nd-crown", [
  ["path", { d: "M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z", ...T, key: "t0" }],
  ["path", { d: "M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z", key: "a" }],
  ["path", { d: "M5 21h14", key: "b" }],
]);

export const Zap = i("nd-zap", [
  ["path", { d: "M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z", ...T, key: "t0" }],
  ["path", { d: "M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z", key: "a" }],
]);

export const Puzzle = i("nd-puzzle", [
  ["path", { d: "M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z", ...T, key: "t0" }],
  ["path", { d: "M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z", key: "a" }],
]);

export const Inbox = i("nd-inbox", [
  ["path", { d: "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z", ...T, key: "t0" }],
  ["polyline", { points: "22 12 16 12 14 15 10 15 8 12 2 12", key: "a" }],
  ["path", { d: "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z", key: "b" }],
]);

export const Camera = i("nd-camera", [
  ["path", { d: "M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z", ...T, key: "t0" }],
  ["path", { d: "M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z", key: "a" }],
  ["circle", { cx: 12, cy: 13, r: 3, key: "b" }],
]);

export const LogIn = i("nd-log-in", [
  ["path", { d: "m10 17 5-5-5-5", key: "a" }],
  ["path", { d: "M15 12H3", key: "b" }],
  ["path", { d: "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4", key: "c" }],
]);
export const LogOut = i("nd-log-out", [
  ["path", { d: "m16 17 5-5-5-5", key: "a" }],
  ["path", { d: "M21 12H9", key: "b" }],
  ["path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", key: "c" }],
]);

export const LayoutDashboard = i("nd-layout-dashboard", [
  ["rect", { width: 7, height: 9, x: 3, y: 3, rx: 1, ...T, key: "t0" }],
  ["rect", { width: 7, height: 9, x: 3, y: 3, rx: 1, key: "a" }],
  ["rect", { width: 7, height: 5, x: 14, y: 3, rx: 1, key: "b" }],
  ["rect", { width: 7, height: 9, x: 14, y: 12, rx: 1, key: "c" }],
  ["rect", { width: 7, height: 5, x: 3, y: 16, rx: 1, key: "d" }],
]);

export const Briefcase = i("nd-briefcase", [
  ["rect", { width: 20, height: 14, x: 2, y: 6, rx: 2, ...T, key: "t0" }],
  ["path", { d: "M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16", key: "a" }],
  ["rect", { width: 20, height: 14, x: 2, y: 6, rx: 2, key: "b" }],
]);
export const BriefcaseBusiness = i("nd-briefcase-business", [
  ["rect", { width: 20, height: 14, x: 2, y: 6, rx: 2, ...T, key: "t0" }],
  ["path", { d: "M12 12h.01", key: "a" }],
  ["path", { d: "M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2", key: "b" }],
  ["path", { d: "M22 13a18.15 18.15 0 0 1-20 0", key: "c" }],
  ["rect", { width: 20, height: 14, x: 2, y: 6, rx: 2, key: "d" }],
]);

/* ---------------------------------------------------------------- social (own names) */

/** Community: three people, the one in front larger (like Facebook's groups). */
export const CommunityIcon = i("nd-community", [
  ["circle", { cx: "12", cy: "7.5", r: "3.2", ...T, key: "t" }],
  ["circle", { cx: "12", cy: "7.5", r: "3.2", key: "a" }],
  ["path", { d: "M6 20a6 6 0 0 1 12 0", key: "b" }],
  ["circle", { cx: "5", cy: "10", r: "2.2", key: "c" }],
  ["path", { d: "M1.5 18.5a3.6 3.6 0 0 1 4.4-3.5", key: "d" }],
  ["circle", { cx: "19", cy: "10", r: "2.2", key: "e" }],
  ["path", { d: "M22.5 18.5a3.6 3.6 0 0 0-4.4-3.5", key: "f" }],
]);

/** Feed: a post card — avatar dot and two lines over the post. */
export const FeedIcon = i("nd-feed", [
  ["rect", { x: "3", y: "3", width: "18", height: "18", rx: "4", ...T, key: "t" }],
  ["rect", { x: "3", y: "3", width: "18", height: "18", rx: "4", key: "a" }],
  ["path", { d: "M3 12.5h18", key: "b" }],
  ["circle", { cx: "7.5", cy: "7.75", r: "1.6", fill: "currentColor", stroke: "none", key: "c" }],
  ["path", { d: "M11 6.5h6M11 9h6", key: "d" }],
]);

/** Profile: one person, a round head over open shoulders (the phone bar's profile tab). */
export const ProfileIcon = i("nd-profile", [
  ["circle", { cx: "12", cy: "8", r: "4.2", ...T, key: "t" }],
  ["circle", { cx: "12", cy: "8", r: "4.2", key: "a" }],
  ["path", { d: "M4 21a8 8 0 0 1 16 0", key: "b" }],
]);
