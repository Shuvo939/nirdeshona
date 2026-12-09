import "server-only";

import { safe, stub } from "./index";

export type LiveEvent = Record<string, unknown> & { t: string };
type Note = { title: string; body?: string | null; href?: string | null };

type UserStateStub = {
  get(): Promise<{ seeded: false } | { seeded: true; unread: number; dm: number; onboarded: boolean }>;
  seed(unread: number, onboarded: boolean, dm: number): Promise<boolean>;
  addUnread(delta: number, note?: Note | null): Promise<number>;
  setUnread(n: number): Promise<boolean>;
  deliver(event: LiveEvent, dmDelta: number): Promise<number>;
  online(): Promise<number>;
  setOnboarded(): Promise<boolean>;
  reset(): Promise<boolean>;
};

const s = (userId: string) => stub<UserStateStub>("USER_STATE", userId);

/** Unread counts and onboarding flag, or null when Postgres must be asked. */
export async function readUserState(userId: string) {
  const r = await safe(() => s(userId)?.get(), "user.get");
  return r && r.seeded ? { unread: r.unread, dm: r.dm, onboard: !r.onboarded } : null;
}
export const seedUserState = (userId: string, unread: number, onboarded: boolean, dm: number) => safe(() => s(userId)?.seed(unread, onboarded, dm), "user.seed");
/** Returns how many of the user's tabs are live (null = unknown, e.g. no Durable Objects). */
export const addUnread = (userId: string, delta: number, note?: Note | null) =>
  delta ? safe(() => s(userId)?.addUnread(delta, note ?? null), "user.addUnread") : Promise.resolve(null);
export const setUnread = (userId: string, n: number) => safe(() => s(userId)?.setUnread(n), "user.setUnread");
export const setOnboarded = (userId: string) => safe(() => s(userId)?.setOnboarded(), "user.onboarded");
/** Live event to the user's open tabs (+ change of the unread-conversation count). Returns the tab count or null. */
export const deliverLive = (userId: string, event: LiveEvent, dmDelta = 0) => safe(() => s(userId)?.deliver(event, dmDelta), "user.deliver");
