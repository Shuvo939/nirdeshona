"use client";

import { useEffect, useState } from "react";

import { followUser, myFollowing } from "@/app/actions/people";

/*
 * Who the signed-in reader follows, loaded once per page and shared by every card (so a feed of 20
 * cards costs one request). `follow()` updates every card at once.
 */
let ids: Set<string> | null = null;
let loading: Promise<void> | null = null;
let owner: string | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function load(userId: string) {
  if (owner !== userId) {
    owner = userId;
    ids = null;
    loading = null;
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

/** null while unknown (or signed out): show nothing rather than a wrong button. */
export function useFollowing(userId: string | null | undefined): Set<string> | null {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    if (userId) void load(userId);
    return () => {
      subs.delete(f);
    };
  }, [userId]);
  return userId && owner === userId ? ids : null;
}

/** Follow (or unfollow) a person from any card; false if it didn't go through. */
export async function follow(personId: string): Promise<boolean> {
  const before = ids ? new Set(ids) : null;
  if (ids) {
    if (ids.has(personId)) ids.delete(personId);
    else ids.add(personId);
    emit();
  }
  const r = await followUser(personId).catch(() => ({ ok: false }));
  if (!r.ok) {
    ids = before;
    emit();
  }
  return r.ok;
}
