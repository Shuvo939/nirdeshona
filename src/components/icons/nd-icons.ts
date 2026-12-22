import { createLucideIcon } from "lucide-react";

/*
 * Nirdeshona's own icons, drawn on lucide's 24px grid (2px stroke, round caps) so they sit beside
 * lucide icons and take the same props. Used where a stock icon didn't read clearly without a label.
 */

/** Community: three people, the one in front larger (like Facebook's groups). */
export const CommunityIcon = createLucideIcon("nd-community", [
  ["circle", { cx: "12", cy: "7.5", r: "3.2", key: "a" }],
  ["path", { d: "M6 20a6 6 0 0 1 12 0", key: "b" }],
  ["circle", { cx: "5", cy: "10", r: "2.2", key: "c" }],
  ["path", { d: "M1.5 18.5a3.6 3.6 0 0 1 4.4-3.5", key: "d" }],
  ["circle", { cx: "19", cy: "10", r: "2.2", key: "e" }],
  ["path", { d: "M22.5 18.5a3.6 3.6 0 0 0-4.4-3.5", key: "f" }],
]);

/** Feed: a post card — avatar dot and two lines over the post. */
export const FeedIcon = createLucideIcon("nd-feed", [
  ["rect", { x: "3", y: "3", width: "18", height: "18", rx: "4", key: "a" }],
  ["path", { d: "M3 12.5h18", key: "b" }],
  ["circle", { cx: "7.5", cy: "7.75", r: "1.6", fill: "currentColor", stroke: "none", key: "c" }],
  ["path", { d: "M11 6.5h6M11 9h6", key: "d" }],
]);

/** Tutor: a teacher holding a book, pointing at the board. */
export const TutorIcon = createLucideIcon("nd-tutor", [
  ["circle", { cx: "9", cy: "5", r: "3", key: "a" }],
  ["path", { d: "M3.5 21v-3.2a5.5 5.5 0 0 1 3.2-5", key: "b" }],
  ["path", { d: "M11.3 12.8a5.5 5.5 0 0 1 2.6 1.9l2.3-1.6", key: "c" }],
  ["path", { d: "M16.2 13.1 21.5 4.5", key: "d" }],
  ["path", { d: "M5.5 15.8c1.2-.6 2.3-.6 3.5 0 1.2-.6 2.3-.6 3.5 0v4.7c-1.2-.6-2.3-.6-3.5 0-1.2-.6-2.3-.6-3.5 0z", key: "e" }],
  ["path", { d: "M9 15.8v4.7", key: "f" }],
]);

/** Profile: one person, a round head over open shoulders (the phone bar's profile tab). */
export const ProfileIcon = createLucideIcon("nd-profile", [
  ["circle", { cx: "12", cy: "8", r: "4.2", key: "a" }],
  ["path", { d: "M4 21a8 8 0 0 1 16 0", key: "b" }],
]);
