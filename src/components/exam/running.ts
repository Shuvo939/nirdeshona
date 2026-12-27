"use client";

import { useEffect, useSyncExternalStore } from "react";

/*
 * Is an exam being answered on this page right now? The exam player says so while it is mounted; the chat dock
 * steps aside then. The address can't tell: a running exam and its result share one.
 */
let players = 0;
const subs = new Set<() => void>();
const change = (by: number) => {
  players += by;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

/** The exam player calls this: running from mount to unmount. */
export function useMarkExamRunning() {
  useEffect(() => {
    change(1);
    return () => change(-1);
  }, []);
}

export const useExamRunning = () =>
  useSyncExternalStore(
    subscribe,
    () => players > 0,
    () => false,
  );
