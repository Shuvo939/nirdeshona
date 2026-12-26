"use client";

import { useSyncExternalStore } from "react";

import { myCourseNotes } from "@/app/actions/courses";

import type { NoteItem } from "./notes";

/*
 * What the course popups share: which lesson is on screen, the open/close events, the learner's
 * notes (read once per visit, then kept in step here) and which announcements were already seen.
 */

export type PanelKind = "qa" | "notes" | "news";
export type PanelScope = "lesson" | "course";
export type HereLesson = { id: string; title: string; preview: boolean; /** Chapter name and row key, for a note written before the list has them. */ module: string; lessonKey: string | null };

export const PANEL_EVENT = "nd:course-panel";
/** Open one of the course's popups; without a scope it starts at the lesson on screen, if any. */
export const openPanel = (kind: PanelKind, scope?: PanelScope) => window.dispatchEvent(new CustomEvent(PANEL_EVENT, { detail: { kind, scope } }));

/* -------------------------------------------------------------- a tiny store */

function store<T>(initial: T) {
  let value = initial;
  const subs = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      subs.forEach((f) => f());
    },
    use(): T {
      return useSyncExternalStore(
        (f) => (subs.add(f), () => subs.delete(f)),
        () => value,
        () => initial,
      );
    },
  };
}

export const hereLesson = store<HereLesson | null>(null);

/* ---------------------------------------------------------------------- notes */

export type CourseNote = NoteItem & { lessonId: string | null; lessonKey: string | null; lessonTitle: string; moduleTitle: string };
type NotesState = { key: string; notes: CourseNote[] | null; failed: boolean };
export const notesStore = store<NotesState>({ key: "", notes: null, failed: false });

const loading = new Map<string, Promise<void>>();

/** The learner's notes in this course: asked once per visit, or again after `force`. */
export function loadNotes(courseId: string, userId: string, force = false): Promise<void> {
  const key = `${courseId}:${userId}`;
  const now = notesStore.get();
  if (!force && now.key === key && now.notes) return Promise.resolve();
  const running = loading.get(key);
  if (running) return running;
  if (now.key !== key || now.failed) notesStore.set({ key, notes: null, failed: false });
  const run = myCourseNotes(courseId)
    .catch(() => null)
    .then((r) => {
      if (notesStore.get().key !== key) return;
      if (r && "notes" in r) notesStore.set({ key, notes: r.notes, failed: false });
      else notesStore.set({ key, notes: notesStore.get().notes, failed: true });
    })
    .finally(() => loading.delete(key));
  loading.set(key, run);
  return run;
}

export function changeNotes(fn: (all: CourseNote[]) => CourseNote[]) {
  const s = notesStore.get();
  if (s.notes) notesStore.set({ ...s, notes: fn(s.notes) });
}

/* ----------------------------------------------------------- seen announcements */

const SEEN_EVENT = "nd:course-news-seen";
const seenKey = (courseId: string) => `nd.news.${courseId}`;

export function newsSeen(courseId: string): string {
  try {
    return localStorage.getItem(seenKey(courseId)) ?? "";
  } catch {
    return "";
  }
}
export function markNewsSeen(courseId: string, at: string) {
  try {
    if (at > newsSeen(courseId)) localStorage.setItem(seenKey(courseId), at);
  } catch {}
  window.dispatchEvent(new Event(SEEN_EVENT));
}
/** True while the course has an announcement newer than the last one opened in this browser. */
export function useNewsDot(courseId: string | undefined, newsAt: string | null | undefined): boolean {
  return useSyncExternalStore(
    (f) => {
      window.addEventListener(SEEN_EVENT, f);
      window.addEventListener("storage", f);
      return () => {
        window.removeEventListener(SEEN_EVENT, f);
        window.removeEventListener("storage", f);
      };
    },
    () => !!courseId && !!newsAt && newsAt > newsSeen(courseId),
    () => false,
  );
}
