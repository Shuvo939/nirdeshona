import { createLucideIcon, type IconNode } from "lucide-react";

/*
 * Nirdeshona's own icons. They are lucide-compatible components (same props: className, size,
 * strokeWidth, aria-*), drawn on the same 24px grid with round caps and joins, and most carry a soft
 * duotone fill in the current colour (14% opacity), so they read clearly on phones and follow
 * light/dark. Inline SVG only: no images, no extra requests, tree-shaken like lucide.
 */

const T = { fill: "currentColor", fillOpacity: 0.14, stroke: "none" } as const;
const DOT = { fill: "currentColor", stroke: "none" } as const;
const i = (name: string, node: IconNode) => createLucideIcon(name, node);

/* ---------------------------------------------------------------- navigation */

export const House = i("nd-house", [
  ["path", { d: "M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z", ...T, key: "t" }],
  ["path", { d: "M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z", key: "a" }],
  ["path", { d: "M9.5 20.5V15a2.5 2.5 0 0 1 5 0v5.5", key: "b" }],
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

export const LayoutGrid = i("nd-grid", [
  ["rect", { x: 3.5, y: 3.5, width: 7, height: 7, rx: 2, ...T, key: "t" }],
  ["rect", { x: 3.5, y: 3.5, width: 7, height: 7, rx: 2, key: "a" }],
  ["rect", { x: 13.5, y: 3.5, width: 7, height: 7, rx: 2, key: "b" }],
  ["rect", { x: 3.5, y: 13.5, width: 7, height: 7, rx: 2, key: "c" }],
  ["circle", { cx: 17, cy: 17, r: 3.4, key: "d" }],
]);

export const Search = i("nd-search", [
  ["circle", { cx: 10.5, cy: 10.5, r: 6.5, ...T, key: "t" }],
  ["circle", { cx: 10.5, cy: 10.5, r: 6.5, key: "a" }],
  ["path", { d: "m15.5 15.5 5 5", key: "b" }],
  ["path", { d: "M7.8 9a3 3 0 0 1 2.4-1.9", key: "c" }],
]);

export const Plus = i("nd-plus", [["path", { d: "M12 5v14M5 12h14", key: "a" }]]);

/** Back: drawn heavier than the rest, so it is easy to find and tap. */
export const ArrowLeft = i("nd-arrow-left", [["path", { d: "M19.5 12H5M10.5 5.5 4 12l6.5 6.5", strokeWidth: 2.15, key: "a" }]]);
export const ArrowRight = i("nd-arrow-right", [["path", { d: "M5 12h13.5M13 5.5l6.5 6.5-6.5 6.5", key: "a" }]]);

export const Share2 = i("nd-share", [
  ["circle", { cx: 18, cy: 5.5, r: 2.8, ...T, key: "t1" }],
  ["circle", { cx: 6, cy: 12, r: 2.8, ...T, key: "t2" }],
  ["circle", { cx: 18, cy: 18.5, r: 2.8, ...T, key: "t3" }],
  ["circle", { cx: 18, cy: 5.5, r: 2.8, key: "a" }],
  ["circle", { cx: 6, cy: 12, r: 2.8, key: "b" }],
  ["circle", { cx: 18, cy: 18.5, r: 2.8, key: "c" }],
  ["path", { d: "m8.5 10.7 7-3.9M8.5 13.3l7 3.9", key: "d" }],
]);

export const Bell = i("nd-bell", [
  ["path", { d: "M6 10a6 6 0 0 1 12 0c0 4.5 2 6 2 6H4s2-1.5 2-6", ...T, key: "t" }],
  ["path", { d: "M6 10a6 6 0 0 1 12 0c0 4.5 2 6 2 6H4s2-1.5 2-6", key: "a" }],
  ["path", { d: "M10 19.5a2.2 2.2 0 0 0 4 0", key: "b" }],
  ["path", { d: "M12 4V2.5", key: "c" }],
]);

// The cog everybody knows (lucide's outline, ISC), in our two tones.
const COG = "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915";
export const Settings = i("nd-settings", [
  ["path", { d: COG, ...T, key: "t" }],
  ["path", { d: COG, key: "a" }],
  ["circle", { cx: 12, cy: 12, r: 3, key: "b" }],
]);

/* ---------------------------------------------------------------- people & talk */

export const UserRound = i("nd-user", [
  ["circle", { cx: 12, cy: 8, r: 4.2, ...T, key: "t" }],
  ["circle", { cx: 12, cy: 8, r: 4.2, key: "a" }],
  ["path", { d: "M4.5 20.5a7.5 7.5 0 0 1 15 0", key: "b" }],
]);
export const User = UserRound;

export const Users = i("nd-users", [
  ["circle", { cx: 9, cy: 8, r: 3.8, ...T, key: "t" }],
  ["circle", { cx: 9, cy: 8, r: 3.8, key: "a" }],
  ["path", { d: "M2.5 20a6.5 6.5 0 0 1 13 0", key: "b" }],
  ["path", { d: "M15.5 4.4a3.6 3.6 0 0 1 0 7.2M18 14.2a6.3 6.3 0 0 1 3.5 5.8", key: "c" }],
]);
export const UsersRound = Users;

export const MessageCircle = i("nd-message", [
  ["path", { d: "M12 3.5c4.7 0 8.5 3.4 8.5 7.6s-3.8 7.6-8.5 7.6c-1 0-2-.1-2.9-.4L4 20.5l1.4-4.2A7.3 7.3 0 0 1 3.5 11c0-4.1 3.8-7.5 8.5-7.5z", ...T, key: "t" }],
  ["path", { d: "M12 3.5c4.7 0 8.5 3.4 8.5 7.6s-3.8 7.6-8.5 7.6c-1 0-2-.1-2.9-.4L4 20.5l1.4-4.2A7.3 7.3 0 0 1 3.5 11c0-4.1 3.8-7.5 8.5-7.5z", key: "a" }],
  ["circle", { cx: 8.3, cy: 11.2, r: 0.9, ...DOT, key: "d1" }],
  ["circle", { cx: 12, cy: 11.2, r: 0.9, ...DOT, key: "d2" }],
  ["circle", { cx: 15.7, cy: 11.2, r: 0.9, ...DOT, key: "d3" }],
]);

export const MessageSquare = i("nd-message-square", [
  ["path", { d: "M5.5 4h13A2.5 2.5 0 0 1 21 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-5 4v-4h.5A2.5 2.5 0 0 1 3 14.5v-8A2.5 2.5 0 0 1 5.5 4z", ...T, key: "t" }],
  ["path", { d: "M5.5 4h13A2.5 2.5 0 0 1 21 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-5 4v-4h.5A2.5 2.5 0 0 1 3 14.5v-8A2.5 2.5 0 0 1 5.5 4z", key: "a" }],
  ["path", { d: "M7.5 9h9M7.5 12.5h5.5", key: "b" }],
]);
export const MessageSquareText = MessageSquare;
export const MessagesSquare = MessageSquare;

/** Questions and answers: a bubble with a question mark and a reply behind it. */
export const MessageCircleQuestion = i("nd-qa", [
  ["path", { d: "M4 3.5h10A2.5 2.5 0 0 1 16.5 6v6a2.5 2.5 0 0 1-2.5 2.5H9l-4 3.5v-3.5H4A2.5 2.5 0 0 1 1.5 12V6A2.5 2.5 0 0 1 4 3.5z", ...T, key: "t" }],
  ["path", { d: "M4 3.5h10A2.5 2.5 0 0 1 16.5 6v6a2.5 2.5 0 0 1-2.5 2.5H9l-4 3.5v-3.5H4A2.5 2.5 0 0 1 1.5 12V6A2.5 2.5 0 0 1 4 3.5z", key: "a" }],
  ["path", { d: "M7.3 7.6a1.8 1.8 0 1 1 2.5 1.6c-.5.2-.8.6-.8 1.1", key: "b" }],
  ["circle", { cx: 9, cy: 12.2, r: 0.7, ...DOT, key: "c" }],
  ["path", { d: "M19.5 8.5A2.5 2.5 0 0 1 22.5 11v5.5a2.5 2.5 0 0 1-2 2.4V22l-3.5-3h-3.5a2.5 2.5 0 0 1-2.3-1.5", key: "d" }],
]);
export const CircleHelp = i("nd-help", [
  ["circle", { cx: 12, cy: 12, r: 9, ...T, key: "t" }],
  ["circle", { cx: 12, cy: 12, r: 9, key: "a" }],
  ["path", { d: "M9.5 9.3a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1.1.9-1.1 1.6v.4", key: "b" }],
  ["circle", { cx: 12, cy: 16.8, r: 0.9, ...DOT, key: "c" }],
]);
export const HelpCircle = CircleHelp;

export const Mail = i("nd-mail", [
  ["rect", { x: 3, y: 5, width: 18, height: 14, rx: 3, ...T, key: "t" }],
  ["rect", { x: 3, y: 5, width: 18, height: 14, rx: 3, key: "a" }],
  ["path", { d: "m4 7.5 8 5.5 8-5.5", key: "b" }],
]);

export const Send = i("nd-send", [
  ["path", { d: "M21 3 3.5 10.2l7 3.3 3.3 7z", ...T, key: "t" }],
  ["path", { d: "M21 3 3.5 10.2l7 3.3 3.3 7z", key: "a" }],
  ["path", { d: "m10.5 13.5 4.5-4.5", key: "b" }],
]);

export const Megaphone = i("nd-megaphone", [
  ["path", { d: "M3.5 10v4a1.5 1.5 0 0 0 1.5 1.5h2L17 20V4L7 8.5H5A1.5 1.5 0 0 0 3.5 10z", ...T, key: "t" }],
  ["path", { d: "M3.5 10v4a1.5 1.5 0 0 0 1.5 1.5h2L17 20V4L7 8.5H5A1.5 1.5 0 0 0 3.5 10z", key: "a" }],
  ["path", { d: "M7 15.5 8.5 20h2.5l-1.3-3.8M20 9.5a3.5 3.5 0 0 1 0 5", key: "b" }],
]);

/** The blog: a written page with a pen still on it. */
export const Newspaper = i("nd-blog", [
  ["path", { d: "M13 20.5H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h7.5L19 8v3", ...T, key: "t" }],
  ["path", { d: "M13 20.5H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h7.5L19 8v3", key: "a" }],
  ["path", { d: "M14.5 3.5V8H19", key: "b" }],
  ["path", { d: "M8.5 11.5h6M8.5 15h3", key: "c" }],
  ["path", { d: "M19.6 13.6a1.7 1.7 0 0 1 2.4 2.4l-5.2 5.2-3.2.8.8-3.2z", ...T, key: "pt" }],
  ["path", { d: "M19.6 13.6a1.7 1.7 0 0 1 2.4 2.4l-5.2 5.2-3.2.8.8-3.2z", key: "p" }],
]);

/* ---------------------------------------------------------------- study */

export const BookOpen = i("nd-book", [
  ["path", { d: "M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5z", ...T, key: "t" }],
  ["path", { d: "M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5z", key: "a" }],
  ["path", { d: "M12 6.5v13", key: "b" }],
  ["path", { d: "M6 9c1.3-.1 2.5 0 3.5.4M14.5 9.4c1-.4 2.2-.5 3.5-.4", key: "c" }],
]);
export const BookOpenText = BookOpen;

export const GraduationCap = i("nd-cap", [
  ["path", { d: "M12 4 2 9l10 5 10-5z", ...T, key: "t" }],
  ["path", { d: "M12 4 2 9l10 5 10-5z", key: "a" }],
  ["path", { d: "M6 11v4.5c0 1.4 2.7 3 6 3s6-1.6 6-3V11", key: "b" }],
  ["path", { d: "M22 9v5", key: "c" }],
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

export const FlaskConical = i("nd-lab", [
  ["path", { d: "M7 14h10l3 5a1.5 1.5 0 0 1-1.3 2.2H5.3A1.5 1.5 0 0 1 4 19z", ...T, key: "t" }],
  ["path", { d: "M9 2.8h6M10 2.8v6.4L4 19a1.5 1.5 0 0 0 1.3 2.2h13.4A1.5 1.5 0 0 0 20 19l-6-9.8V2.8", key: "a" }],
  ["path", { d: "M7 14h10", key: "b" }],
  ["circle", { cx: 10, cy: 17.5, r: 1, ...DOT, key: "c" }],
  ["circle", { cx: 14, cy: 18.5, r: 0.7, ...DOT, key: "d" }],
]);

export const Code2 = i("nd-code", [
  ["rect", { x: 3, y: 4, width: 18, height: 16, rx: 3, ...T, key: "t" }],
  ["rect", { x: 3, y: 4, width: 18, height: 16, rx: 3, key: "a" }],
  ["path", { d: "M3 8.5h18", key: "b" }],
  ["path", { d: "m9.5 12-2.5 2.5 2.5 2.5M14.5 12l2.5 2.5-2.5 2.5", key: "c" }],
]);

export const Trophy = i("nd-trophy", [
  ["path", { d: "M7 4h10v5a5 5 0 0 1-10 0z", ...T, key: "t" }],
  ["path", { d: "M7 4h10v5a5 5 0 0 1-10 0z", key: "a" }],
  ["path", { d: "M7 6H4.5v1.5A3 3 0 0 0 7 10.4M17 6h2.5v1.5a3 3 0 0 1-2.5 2.9", key: "b" }],
  ["path", { d: "M12 14v3M8.5 20.5h7l-.8-3.5H9.3z", key: "c" }],
]);

/** Tests: an answer sheet (one answer ticked, one still open) and a pencil. */
/** An exam paper marked A+, so it can't be taken for the notes icon. */
/** Exams: a scroll headed EXAM with question lines, a folded corner and a pencil writing on it. */
export const ClipboardCheck = i("nd-exam", [
  ["path", { d: "M4.2 2.4h12.6a1.8 1.8 0 0 1 1.8 1.8v13.7l-3.3 3.6H7.9a1.9 1.9 0 0 1-1.9-1.9V4.2z", ...T, key: "t" }],
  ["path", { d: "M6 7.3H3.3a.9.9 0 0 1-.9-.9V4.2a1.8 1.8 0 0 1 3.6 0v15.4a1.9 1.9 0 0 0 1.9 1.9h7.4l3.3-3.6V15", strokeWidth: 1.5, key: "a" }],
  ["path", { d: "M4.2 2.4h12.6a1.8 1.8 0 0 1 1.8 1.8v2.5", strokeWidth: 1.5, key: "b" }],
  ["path", { d: "M15.3 21.3v-2.4a1 1 0 0 1 1-1h2.2", strokeWidth: 1.4, key: "c" }],
  ["path", { d: "M9.5 5H7.9v2.9h1.6M7.9 6.4h1.4M10.4 5l1.8 2.9M12.2 5l-1.8 2.9M12.9 7.9l1-2.9 1 2.9M13.3 7h1.3M15.6 7.9V5l.85 1.4L17.3 5v2.9", strokeWidth: 0.85, key: "x" }],
  ["path", { d: "M8.3 10.7h.6M10.8 10.7h4M8.3 13.1h.6M10.8 13.1h1.9M8.3 15.5h.6M10.8 15.5h1M8.3 18.2h4.6", strokeWidth: 1.3, key: "l" }],
  ["path", { d: "m20.1 8.2 1.8 1.8-5.7 5.7-2.6.8.8-2.6zM18.7 9.6l1.8 1.8", strokeWidth: 1.4, key: "p" }],
]);
export const ClipboardList = i("nd-clipboard", [
  ["rect", { x: 4.5, y: 4, width: 15, height: 17, rx: 2.5, ...T, key: "t" }],
  ["rect", { x: 4.5, y: 4, width: 15, height: 17, rx: 2.5, key: "a" }],
  ["rect", { x: 8.5, y: 2.5, width: 7, height: 3.5, rx: 1.2, key: "b" }],
  ["path", { d: "M8.5 11h7M8.5 14.5h7M8.5 18h4", key: "c" }],
]);

export const ListChecks = i("nd-list-checks", [
  ["path", { d: "m3.5 6 1.6 1.6L8 4.7M3.5 12.5l1.6 1.6L8 11.2", key: "a" }],
  ["rect", { x: 3.5, y: 17, width: 4, height: 4, rx: 1, key: "b" }],
  ["path", { d: "M11.5 6h9M11.5 12.5h9M11.5 19h6", key: "c" }],
]);

export const NotebookPen = i("nd-notes", [
  ["rect", { x: 4, y: 3, width: 14, height: 18, rx: 2.5, ...T, key: "t" }],
  ["path", { d: "M18 10.5V5.5A2.5 2.5 0 0 0 15.5 3h-9A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21H11", key: "a" }],
  ["path", { d: "M8 8h6M8 11.5h6M8 15h3", key: "b" }],
  ["path", { d: "m19.5 12.5 2 2-6.2 6.2-2.8.8.8-2.8z", key: "c" }],
]);

export const FileText = i("nd-file", [
  ["path", { d: "M6.5 3h8L19 7.5v11A2.5 2.5 0 0 1 16.5 21h-10A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3z", ...T, key: "t" }],
  ["path", { d: "M6.5 3h8L19 7.5v11A2.5 2.5 0 0 1 16.5 21h-10A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3z", key: "a" }],
  ["path", { d: "M14 3v5h5M8 12.5h7M8 16h5", key: "b" }],
]);

export const Bookmark = i("nd-bookmark", [
  ["path", { d: "M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4z", ...T, key: "t" }],
  ["path", { d: "M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4z", key: "a" }],
]);

export const Award = i("nd-award", [
  ["circle", { cx: 12, cy: 9.5, r: 6.5, ...T, key: "t" }],
  ["circle", { cx: 12, cy: 9.5, r: 6.5, key: "a" }],
  ["path", { d: "m8.6 15-1.6 6.5 5-2.4 5 2.4-1.6-6.5", key: "b" }],
  ["path", { d: "m9.4 9.6 1.8 1.8 3.4-3.4", key: "c" }],
]);
export const Medal = Award;
export const BadgeCheck = i("nd-badge", [
  ["path", { d: "M12 2.8l2.3 1.7 2.8-.1.9 2.7 2.3 1.6-.9 2.7.9 2.7-2.3 1.6-.9 2.7-2.8-.1L12 21.2l-2.3-1.7-2.8.1-.9-2.7-2.3-1.6.9-2.7-.9-2.7 2.3-1.6.9-2.7 2.8.1z", ...T, key: "t" }],
  ["path", { d: "M12 2.8l2.3 1.7 2.8-.1.9 2.7 2.3 1.6-.9 2.7.9 2.7-2.3 1.6-.9 2.7-2.8-.1L12 21.2l-2.3-1.7-2.8.1-.9-2.7-2.3-1.6.9-2.7-.9-2.7 2.3-1.6.9-2.7 2.8.1z", key: "a" }],
  ["path", { d: "m8.8 12 2.2 2.2 4.2-4.4", key: "b" }],
]);

export const Star = i("nd-star", [
  ["path", { d: "m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z", ...T, key: "t" }],
  ["path", { d: "m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z", key: "a" }],
]);

export const Target = i("nd-target", [
  ["circle", { cx: 12, cy: 12, r: 9, ...T, key: "t" }],
  ["circle", { cx: 12, cy: 12, r: 9, key: "a" }],
  ["circle", { cx: 12, cy: 12, r: 5, key: "b" }],
  ["circle", { cx: 12, cy: 12, r: 1.4, ...DOT, key: "c" }],
]);

export const Lightbulb = i("nd-idea", [
  ["path", { d: "M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z", ...T, key: "t" }],
  ["path", { d: "M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z", key: "a" }],
  ["path", { d: "M9.5 19h5M10.5 21.5h3", key: "b" }],
]);

export const Sparkles = i("nd-sparkles", [
  ["path", { d: "M10 3.5 11.7 8 16 9.7 11.7 11.4 10 16 8.3 11.4 4 9.7 8.3 8z", ...T, key: "t" }],
  ["path", { d: "M10 3.5 11.7 8 16 9.7 11.7 11.4 10 16 8.3 11.4 4 9.7 8.3 8z", key: "a" }],
  ["path", { d: "M18 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8zM18 2.5v3M16.5 4h3", key: "b" }],
]);

export const Flame = i("nd-flame", [
  ["path", { d: "M12 21a7 7 0 0 0 7-7c0-4-3-6.5-4-10-2 1.5-3 3.5-3 5.5-1-.5-2-1.5-2.5-3C7 8.5 5 11 5 14a7 7 0 0 0 7 7z", ...T, key: "t" }],
  ["path", { d: "M12 21a7 7 0 0 0 7-7c0-4-3-6.5-4-10-2 1.5-3 3.5-3 5.5-1-.5-2-1.5-2.5-3C7 8.5 5 11 5 14a7 7 0 0 0 7 7z", key: "a" }],
  ["path", { d: "M12 21a3 3 0 0 1-3-3c0-1.7 1.5-2.8 3-4.5 1.5 1.7 3 2.8 3 4.5a3 3 0 0 1-3 3z", key: "b" }],
]);

/* ---------------------------------------------------------------- time */

export const Clock = i("nd-clock", [
  ["circle", { cx: 12, cy: 12, r: 9, ...T, key: "t" }],
  ["circle", { cx: 12, cy: 12, r: 9, key: "a" }],
  ["path", { d: "M12 7v5l3.5 2", key: "b" }],
]);

export const Timer = i("nd-timer", [
  ["circle", { cx: 12, cy: 13.5, r: 7.5, ...T, key: "t" }],
  ["circle", { cx: 12, cy: 13.5, r: 7.5, key: "a" }],
  ["path", { d: "M10 2.5h4M12 2.5v3.5M12 13.5l3-3M18.5 6.5l1.5-1.5", key: "b" }],
]);

export const Hourglass = i("nd-hourglass", [
  ["path", { d: "M7 3.5h10M7 20.5h10M8 3.5c0 4 4 5 4 8.5s-4 4.5-4 8.5M16 3.5c0 4-4 5-4 8.5s4 4.5 4 8.5", key: "a" }],
  ["path", { d: "M9 19.5c.5-2 3-3 3-4.5 0 1.5 2.5 2.5 3 4.5z", ...T, fillOpacity: 0.35, key: "t" }],
]);

export const CalendarDays = i("nd-calendar", [
  ["rect", { x: 3.5, y: 5, width: 17, height: 15.5, rx: 3, ...T, key: "t" }],
  ["rect", { x: 3.5, y: 5, width: 17, height: 15.5, rx: 3, key: "a" }],
  ["path", { d: "M3.5 10h17M8 3v4M16 3v4", key: "b" }],
  ["circle", { cx: 8, cy: 14, r: 0.9, ...DOT, key: "c" }],
  ["circle", { cx: 12, cy: 14, r: 0.9, ...DOT, key: "d" }],
  ["circle", { cx: 16, cy: 14, r: 0.9, ...DOT, key: "e" }],
  ["circle", { cx: 8, cy: 17.2, r: 0.9, ...DOT, key: "f" }],
  ["circle", { cx: 12, cy: 17.2, r: 0.9, ...DOT, key: "g" }],
]);
export const Calendar = CalendarDays;

export const CalendarClock = i("nd-calendar-clock", [
  ["path", { d: "M11 20.5H6.5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v2.5", key: "a" }],
  ["path", { d: "M3.5 10h17M8 3v4M16 3v4", key: "b" }],
  ["circle", { cx: 17, cy: 17, r: 4.5, ...T, key: "t" }],
  ["circle", { cx: 17, cy: 17, r: 4.5, key: "c" }],
  ["path", { d: "M17 15v2l1.3 1", key: "d" }],
]);

/* ---------------------------------------------------------------- progress & data */

/** My progress (own name): a ring that is mostly done, with a tick. */
export const Progress = i("nd-progress", [
  ["circle", { cx: 12, cy: 12, r: 8.5, ...T, key: "t" }],
  ["path", { d: "M12 3.5a8.5 8.5 0 1 1-8.5 8.5", key: "a" }],
  ["path", { d: "M12 3.5a8.5 8.5 0 0 0-8.5 8.5", strokeOpacity: 0.35, key: "b" }],
  ["path", { d: "m8.5 12.2 2.4 2.3 4.6-4.7", key: "c" }],
]);
export const BarChart3 = i("nd-bars", [
  ["rect", { x: 4, y: 12, width: 4, height: 8, rx: 1.2, ...T, key: "t1" }],
  ["rect", { x: 10, y: 6, width: 4, height: 14, rx: 1.2, ...T, key: "t2" }],
  ["rect", { x: 16, y: 9, width: 4, height: 11, rx: 1.2, ...T, key: "t3" }],
  ["rect", { x: 4, y: 12, width: 4, height: 8, rx: 1.2, key: "a" }],
  ["rect", { x: 10, y: 6, width: 4, height: 14, rx: 1.2, key: "b" }],
  ["rect", { x: 16, y: 9, width: 4, height: 11, rx: 1.2, key: "c" }],
]);
export const ChartColumn = BarChart3;

export const TrendingUp = i("nd-trend", [
  ["path", { d: "M3 17.5 9 11.5l4 4 8-8", key: "a" }],
  ["path", { d: "M15.5 7.5H21V13", key: "b" }],
]);

export const Gauge = i("nd-gauge", [
  ["path", { d: "M3.5 16a8.5 8.5 0 1 1 17 0z", ...T, key: "t" }],
  ["path", { d: "M3.5 16a8.5 8.5 0 1 1 17 0", key: "a" }],
  ["path", { d: "m12 16 4-5", key: "b" }],
  ["circle", { cx: 12, cy: 16, r: 1.5, ...DOT, key: "c" }],
  ["path", { d: "M3.5 19.5h17", key: "d" }],
]);

export const Database = i("nd-database", [
  ["ellipse", { cx: 12, cy: 5.5, rx: 8, ry: 2.8, ...T, key: "t" }],
  ["ellipse", { cx: 12, cy: 5.5, rx: 8, ry: 2.8, key: "a" }],
  ["path", { d: "M4 5.5v13c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8v-13M4 12c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8", key: "b" }],
]);

export const Layers = i("nd-layers", [
  ["path", { d: "m12 3 9 4.5-9 4.5-9-4.5z", ...T, key: "t" }],
  ["path", { d: "m12 3 9 4.5-9 4.5-9-4.5z", key: "a" }],
  ["path", { d: "m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5", key: "b" }],
]);

/* ---------------------------------------------------------------- devices & world */

export const Smartphone = i("nd-phone", [
  ["rect", { x: 6, y: 2.5, width: 12, height: 19, rx: 3, ...T, key: "t" }],
  ["rect", { x: 6, y: 2.5, width: 12, height: 19, rx: 3, key: "a" }],
  ["path", { d: "M10.5 5.5h3", key: "b" }],
  ["circle", { cx: 12, cy: 18, r: 0.9, ...DOT, key: "c" }],
]);

export const Monitor = i("nd-monitor", [
  ["rect", { x: 2.5, y: 4, width: 19, height: 12.5, rx: 2.5, ...T, key: "t" }],
  ["rect", { x: 2.5, y: 4, width: 19, height: 12.5, rx: 2.5, key: "a" }],
  ["path", { d: "M12 16.5v4M8 20.5h8", key: "b" }],
]);
export const Laptop = Monitor;

export const Globe = i("nd-globe", [
  ["circle", { cx: 12, cy: 12, r: 9, ...T, key: "t" }],
  ["circle", { cx: 12, cy: 12, r: 9, key: "a" }],
  ["path", { d: "M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z", key: "b" }],
]);
export const Globe2 = Globe;

export const Infinity = i("nd-infinity", [
  ["path", { d: "M12 12c-1.8-2.4-3.5-4-5.6-4a4 4 0 0 0 0 8c2.1 0 3.8-1.6 5.6-4zm0 0c1.8 2.4 3.5 4 5.6 4a4 4 0 0 0 0-8c-2.1 0-3.8 1.6-5.6 4z", ...T, key: "t" }],
  ["path", { d: "M12 12c-1.8-2.4-3.5-4-5.6-4a4 4 0 0 0 0 8c2.1 0 3.8-1.6 5.6-4zm0 0c1.8 2.4 3.5 4 5.6 4a4 4 0 0 0 0-8c-2.1 0-3.8 1.6-5.6 4z", key: "a" }],
]);

export const MapPin = i("nd-pin", [
  ["path", { d: "M12 21s7-6 7-11.5a7 7 0 0 0-14 0C5 15 12 21 12 21z", ...T, key: "t" }],
  ["path", { d: "M12 21s7-6 7-11.5a7 7 0 0 0-14 0C5 15 12 21 12 21z", key: "a" }],
  ["circle", { cx: 12, cy: 9.5, r: 2.6, key: "b" }],
]);

export const Building2 = i("nd-building", [
  ["path", { d: "M4 21V5.5A2.5 2.5 0 0 1 6.5 3h7A2.5 2.5 0 0 1 16 5.5V21", ...T, key: "t" }],
  ["path", { d: "M4 21V5.5A2.5 2.5 0 0 1 6.5 3h7A2.5 2.5 0 0 1 16 5.5V21M16 9h2.5A1.5 1.5 0 0 1 20 10.5V21M2.5 21h19", key: "a" }],
  ["path", { d: "M8 7.5h1.5M11 7.5h1M8 11h1.5M11 11h1M8 14.5h1.5M11 14.5h1M9 21v-3h2v3", key: "b" }],
]);

export const School = i("nd-school", [
  ["path", { d: "M3 10 12 4l9 6v10.5H3z", ...T, key: "t" }],
  ["path", { d: "M3 10 12 4l9 6M5 9v11.5M19 9v11.5M2.5 20.5h19", key: "a" }],
  ["path", { d: "M10 20.5V16a2 2 0 0 1 4 0v4.5", key: "b" }],
  ["circle", { cx: 12, cy: 10.5, r: 2, key: "c" }],
]);

/* ---------------------------------------------------------------- actions & states */

export const Lock = i("nd-lock", [
  ["rect", { x: 4.5, y: 10.5, width: 15, height: 10.5, rx: 2.8, ...T, key: "t" }],
  ["rect", { x: 4.5, y: 10.5, width: 15, height: 10.5, rx: 2.8, key: "a" }],
  ["path", { d: "M8 10.5V7.5a4 4 0 0 1 8 0v3", key: "b" }],
  ["path", { d: "M12 14.5v2.5", key: "c" }],
]);

export const ShieldCheck = i("nd-shield", [
  ["path", { d: "M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z", ...T, key: "t" }],
  ["path", { d: "M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z", key: "a" }],
  ["path", { d: "m8.8 12 2.2 2.2 4.2-4.4", key: "b" }],
]);

export const KeyRound = i("nd-key", [
  ["circle", { cx: 8.5, cy: 15.5, r: 4.5, ...T, key: "t" }],
  ["circle", { cx: 8.5, cy: 15.5, r: 4.5, key: "a" }],
  ["path", { d: "m11.7 12.3 8.3-8.3M17 7l2.5 2.5M14.5 9.5 16.5 11.5", key: "b" }],
]);

export const Trash2 = i("nd-trash", [
  ["path", { d: "M6 7h12l-.9 12.2A2 2 0 0 1 15.1 21H8.9a2 2 0 0 1-2-1.8z", ...T, key: "t" }],
  ["path", { d: "M4 7h16M9.5 7V4.5A1.5 1.5 0 0 1 11 3h2a1.5 1.5 0 0 1 1.5 1.5V7M6 7l.9 12.2A2 2 0 0 0 8.9 21h6.2a2 2 0 0 0 2-1.8L18 7", key: "a" }],
  ["path", { d: "M10 11v6M14 11v6", key: "b" }],
]);

export const Pencil = i("nd-pencil", [
  ["path", { d: "M15.5 4.5 19.5 8.5 8.5 19.5 3.5 20.5l1-5z", ...T, key: "t" }],
  ["path", { d: "M15.5 4.5 19.5 8.5 8.5 19.5 3.5 20.5l1-5z", key: "a" }],
  ["path", { d: "m13.5 6.5 4 4", key: "b" }],
]);
export const PenLine = Pencil;
export const SquarePen = Pencil;

export const Download = i("nd-download", [
  ["path", { d: "M12 3.5v11M7.5 10.5 12 15l4.5-4.5", key: "a" }],
  ["path", { d: "M4 15.5v2A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-2", key: "b" }],
]);
export const Upload = i("nd-upload", [
  ["path", { d: "M12 15V4M7.5 8.5 12 4l4.5 4.5", key: "a" }],
  ["path", { d: "M4 15.5v2A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-2", key: "b" }],
]);

export const Eye = i("nd-eye", [
  ["path", { d: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z", ...T, key: "t" }],
  ["path", { d: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z", key: "a" }],
  ["circle", { cx: 12, cy: 12, r: 3, key: "b" }],
]);

export const Heart = i("nd-heart", [
  ["path", { d: "M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8 2.9C20 15.3 12 20 12 20z", ...T, key: "t" }],
  ["path", { d: "M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8 2.9C20 15.3 12 20 12 20z", key: "a" }],
]);

export const ThumbsUp = i("nd-like", [
  ["path", { d: "M7 10.5h-2.5A1.5 1.5 0 0 0 3 12v7a1.5 1.5 0 0 0 1.5 1.5H7z", ...T, key: "t" }],
  ["path", { d: "M7 10.5h-2.5A1.5 1.5 0 0 0 3 12v7a1.5 1.5 0 0 0 1.5 1.5H7zM7 10.5 10.5 3a2.5 2.5 0 0 1 2.5 2.5V9h5.2a2 2 0 0 1 2 2.4l-1.4 7.2a2.5 2.5 0 0 1-2.5 1.9H7", key: "a" }],
]);

export const Flag = i("nd-flag", [
  ["path", { d: "M5 4.5c3-2 6 1 9 0s4.5-1 5-.5v9c-.5-.5-2-.5-5 .5s-6-2-9 0z", ...T, key: "t" }],
  ["path", { d: "M5 21V4.5c3-2 6 1 9 0s4.5-1 5-.5v9c-.5-.5-2-.5-5 .5s-6-2-9 0", key: "a" }],
]);

export const Info = i("nd-info", [
  ["rect", { x: 3.5, y: 3.5, width: 17, height: 17, rx: 5, ...T, key: "t" }],
  ["rect", { x: 3.5, y: 3.5, width: 17, height: 17, rx: 5, key: "a" }],
  ["path", { d: "M12 11v5.5", key: "b" }],
  ["circle", { cx: 12, cy: 7.8, r: 1, ...DOT, key: "c" }],
]);

export const LifeBuoy = i("nd-support", [
  ["circle", { cx: 12, cy: 12, r: 9, ...T, key: "t" }],
  ["circle", { cx: 12, cy: 12, r: 9, key: "a" }],
  ["circle", { cx: 12, cy: 12, r: 3.8, key: "b" }],
  ["path", { d: "m5.6 5.6 3.7 3.7M14.7 14.7l3.7 3.7M18.4 5.6l-3.7 3.7M9.3 14.7l-3.7 3.7", key: "c" }],
]);

export const Play = i("nd-play", [
  ["path", { d: "M7 4.8v14.4a1 1 0 0 0 1.5.9l11.4-7.2a1 1 0 0 0 0-1.8L8.5 3.9A1 1 0 0 0 7 4.8z", ...T, fillOpacity: 0.3, key: "t" }],
  ["path", { d: "M7 4.8v14.4a1 1 0 0 0 1.5.9l11.4-7.2a1 1 0 0 0 0-1.8L8.5 3.9A1 1 0 0 0 7 4.8z", key: "a" }],
]);
export const PlayCircle = i("nd-play-circle", [
  ["circle", { cx: 12, cy: 12, r: 9, ...T, key: "t" }],
  ["circle", { cx: 12, cy: 12, r: 9, key: "a" }],
  ["path", { d: "M10 8.5v7a.6.6 0 0 0 .9.5l5.4-3.5a.6.6 0 0 0 0-1L10.9 8a.6.6 0 0 0-.9.5z", key: "b" }],
]);

export const Video = i("nd-video", [
  ["rect", { x: 2.5, y: 6, width: 13, height: 12, rx: 2.8, ...T, key: "t" }],
  ["rect", { x: 2.5, y: 6, width: 13, height: 12, rx: 2.8, key: "a" }],
  ["path", { d: "m15.5 10.5 6-3.5v10l-6-3.5", key: "b" }],
]);

export const Gift = i("nd-gift", [
  ["rect", { x: 4, y: 11, width: 16, height: 10, rx: 2, ...T, key: "t" }],
  ["path", { d: "M4 11h16v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM3 7.5h18V11H3zM12 7.5V21", key: "a" }],
  ["path", { d: "M12 7.5C10.5 4 7 3.5 7 5.8 7 7.5 12 7.5 12 7.5zm0 0c1.5-3.5 5-4 5-1.7 0 1.7-5 1.7-5 1.7z", key: "b" }],
]);

export const Wallet = i("nd-wallet", [
  ["rect", { x: 3, y: 6, width: 18, height: 14, rx: 3, ...T, key: "t" }],
  ["path", { d: "M18 6V5a2 2 0 0 0-2.4-2L5 5.5A2.5 2.5 0 0 0 3 8v9a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V9a3 3 0 0 0-3-3H5", key: "a" }],
  ["circle", { cx: 16.5, cy: 13, r: 1.2, ...DOT, key: "b" }],
]);

export const Crown = i("nd-crown", [
  ["path", { d: "m3 7.5 4.5 4L12 5l4.5 6.5L21 7.5 19 18H5z", ...T, key: "t" }],
  ["path", { d: "m3 7.5 4.5 4L12 5l4.5 6.5L21 7.5 19 18H5zM5 21h14", key: "a" }],
]);

export const Zap = i("nd-zap", [
  ["path", { d: "M13 2.5 4.5 13.5H11L10 21.5l8.5-11H12z", ...T, key: "t" }],
  ["path", { d: "M13 2.5 4.5 13.5H11L10 21.5l8.5-11H12z", key: "a" }],
]);

export const Puzzle = i("nd-puzzle", [
  ["path", { d: "M10 4.5a2 2 0 0 1 4 0V6h4a1 1 0 0 1 1 1v4h-1.5a2 2 0 0 0 0 4H19v4a1 1 0 0 1-1 1h-4v-1.5a2 2 0 0 0-4 0V20H6a1 1 0 0 1-1-1v-4h1.5a2 2 0 0 0 0-4H5V7a1 1 0 0 1 1-1h4z", ...T, key: "t" }],
  ["path", { d: "M10 4.5a2 2 0 0 1 4 0V6h4a1 1 0 0 1 1 1v4h-1.5a2 2 0 0 0 0 4H19v4a1 1 0 0 1-1 1h-4v-1.5a2 2 0 0 0-4 0V20H6a1 1 0 0 1-1-1v-4h1.5a2 2 0 0 0 0-4H5V7a1 1 0 0 1 1-1h4z", key: "a" }],
]);

export const Inbox = i("nd-inbox", [
  ["path", { d: "M3 13.5h5l1.5 2.5h5l1.5-2.5h5V18a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18z", ...T, key: "t" }],
  ["path", { d: "M3 13.5h5l1.5 2.5h5l1.5-2.5h5M5.5 4.5h13L21 13.5V18a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18v-4.5z", key: "a" }],
]);

export const Camera = i("nd-camera", [
  ["path", { d: "M3 9a2.5 2.5 0 0 1 2.5-2.5h2L9 4h6l1.5 2.5h2A2.5 2.5 0 0 1 21 9v8.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z", ...T, key: "t" }],
  ["path", { d: "M3 9a2.5 2.5 0 0 1 2.5-2.5h2L9 4h6l1.5 2.5h2A2.5 2.5 0 0 1 21 9v8.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z", key: "a" }],
  ["circle", { cx: 12, cy: 13, r: 3.5, key: "b" }],
]);

export const LogIn = i("nd-login", [
  ["path", { d: "M14 3.5h3.5A2.5 2.5 0 0 1 20 6v12a2.5 2.5 0 0 1-2.5 2.5H14", key: "a" }],
  ["path", { d: "M3.5 12h11M10.5 7.5 15 12l-4.5 4.5", key: "b" }],
]);
export const LogOut = i("nd-logout", [
  ["path", { d: "M10 3.5H6.5A2.5 2.5 0 0 0 4 6v12a2.5 2.5 0 0 0 2.5 2.5H10", key: "a" }],
  ["path", { d: "M9.5 12h11M16 7.5l4.5 4.5-4.5 4.5", key: "b" }],
]);

export const LayoutDashboard = i("nd-dashboard", [
  ["rect", { x: 3.5, y: 3.5, width: 7.5, height: 9, rx: 2, ...T, key: "t" }],
  ["rect", { x: 3.5, y: 3.5, width: 7.5, height: 9, rx: 2, key: "a" }],
  ["rect", { x: 13, y: 3.5, width: 7.5, height: 5.5, rx: 2, key: "b" }],
  ["rect", { x: 13, y: 11, width: 7.5, height: 9.5, rx: 2, key: "c" }],
  ["rect", { x: 3.5, y: 14.5, width: 7.5, height: 6, rx: 2, key: "d" }],
]);

export const Briefcase = i("nd-briefcase", [
  ["rect", { x: 3, y: 7, width: 18, height: 13, rx: 3, ...T, key: "t" }],
  ["rect", { x: 3, y: 7, width: 18, height: 13, rx: 3, key: "a" }],
  ["path", { d: "M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18", key: "b" }],
]);
export const BriefcaseBusiness = Briefcase;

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

/** Tutor: a teacher holding a book, pointing at the board. */
export const TutorIcon = i("nd-tutor", [
  ["circle", { cx: "9", cy: "5", r: "3", ...T, key: "t" }],
  ["circle", { cx: "9", cy: "5", r: "3", key: "a" }],
  ["path", { d: "M3.5 21v-3.2a5.5 5.5 0 0 1 3.2-5", key: "b" }],
  ["path", { d: "M11.3 12.8a5.5 5.5 0 0 1 2.6 1.9l2.3-1.6", key: "c" }],
  ["path", { d: "M16.2 13.1 21.5 4.5", key: "d" }],
  ["path", { d: "M5.5 15.8c1.2-.6 2.3-.6 3.5 0 1.2-.6 2.3-.6 3.5 0v4.7c-1.2-.6-2.3-.6-3.5 0-1.2-.6-2.3-.6-3.5 0z", key: "e" }],
  ["path", { d: "M9 15.8v4.7", key: "f" }],
]);

/** Profile: one person, a round head over open shoulders (the phone bar's profile tab). */
export const ProfileIcon = i("nd-profile", [
  ["circle", { cx: "12", cy: "8", r: "4.2", ...T, key: "t" }],
  ["circle", { cx: "12", cy: "8", r: "4.2", key: "a" }],
  ["path", { d: "M4 21a8 8 0 0 1 16 0", key: "b" }],
]);
