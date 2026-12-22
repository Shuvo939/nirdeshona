"use client";

import { useEffect, useState } from "react";

import { followUser, myFollowing } from "@/app/actions/people";

/*
 * Who the signed-in reader follows, loaded once per page and shared by every Follow button, card
 * link and follower count on it — so following someone in one place updates all the others at once.
 * `delta` keeps the change to each person's follower count since the page loaded.
 */
let ids: Set<string> | null = null;
let loading: Promise<void> | null = null;
let owner: string | null = null;
const delta = new Map<string, number>();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function load(userId: string) {
  if (owner !== userId) {
    owner = userId;
    ids = null;
    loading = null;
    delta.clear();
  }
  loading ??= myFollowing()
    .then((list) => {
      if (owner === userId) ids = new Set(list);
    })
    .catch(() => {
      ids = new Set();
    })
    .finally(emit);
  return loading;
}

function useTick() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  }, []);
}

/** null while unknown (or signed out): show nothing rather than a wrong button. */
export function useFollowing(userId: string | null | undefined): Set<string> | null {
  useTick();
  useEffect(() => {
    if (userId) void load(userId);
  }, [userId]);
  return userId && owner === userId ? ids : null;
}

/** A follower count that moves with every Follow button on the page. */
export function useFollowerCount(personId: string, initial: number): number {
  useTick();
  return Math.max(0, initial + (delta.get(personId) ?? 0));
}

/** Follow (or unfollow) a person from anywhere on the page; false if it didn't go through. */
export async function follow(personId: string): Promise<boolean> {
  if (!ids) return false;
  const was = ids.has(personId);
  const flip = (on: boolean) => {
    if (!ids) return;
    if (on) ids.add(personId);
    else ids.delete(personId);
    delta.set(personId, (delta.get(personId) ?? 0) + (on ? 1 : -1));
    emit();
  };
  flip(!was);
  const r = await followUser(personId).catch(() => ({ ok: false as const }));
  if (!r.ok) flip(was);
  return r.ok;
}
