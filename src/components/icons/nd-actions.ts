import { createLucideIcon } from "lucide-react";

/*
 * The row under a post, a picture or a quote: like, comment, share, save. Four plain outlines drawn to one height (the whole 24px grid, from
 * 2 to 22), so that they look the same size beside each other, which icons drawn for different places do not. Give all four one class.
 */
export const ActLike = createLucideIcon("nd-act-like", [
  ["path", { d: "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z", key: "a" }],
  ["path", { d: "M7 10v12", key: "b" }],
]);
export const ActComment = createLucideIcon("nd-act-comment", [
  ["path", { d: "M12 2a10 10 0 1 0 4.9 18.72l3.5 1.1a1.1 1.1 0 0 0 1.38-1.38l-1.06-3.54A10 10 0 0 0 12 2Z", key: "a" }],
]);
export const ActShare = createLucideIcon("nd-act-share", [
  ["path", { d: "M13 4.3a1.1 1.1 0 0 1 1.86-.8l7 7.16a1.9 1.9 0 0 1 0 2.68l-7 7.16a1.1 1.1 0 0 1-1.86-.8v-3.55c-4.6 0-7.6 1.1-9.73 4.05a.7.7 0 0 1-1.26-.5C2.6 12.9 6.1 8.35 13 7.85Z", key: "a" }],
]);
export const ActSave = createLucideIcon("nd-act-save", [
  ["path", { d: "M19.5 20.7a1.1 1.1 0 0 1-1.7.92L12 17.9l-5.8 3.72a1.1 1.1 0 0 1-1.7-.92V4.2A2.2 2.2 0 0 1 6.7 2h10.6a2.2 2.2 0 0 1 2.2 2.2Z", key: "a" }],
]);
