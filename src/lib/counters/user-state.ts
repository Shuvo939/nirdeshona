import "server-only";

import { safe, stub } from "./index";

type UserStateStub = {
  get(): Promise<{ seeded: false } | { seeded: true; unread: number; onboarded: boolean }>;
  seed(unread: number, onboarded: boolean): Promise<boolean>;
  addUnread(delta: number): Promise<boolean>;
  setUnread(n: number): Promise<boolean>;
  setOnboarded(): Promise<boolean>;
  reset(): Promise<boolean>;
};

const s = (userId: string) => stub<UserStateStub>("USER_STATE", userId);

/** Unread count and onboarding flag, or null when Postgres must be asked. */
export async function readUserState(userId: string) {
  const r = await safe(() => s(userId)?.get(), "user.get");
  return r && r.seeded ? { unread: r.unread, onboard: !r.onboarded } : null;
}
export const seedUserState = (userId: string, unread: number, onboarded: boolean) => safe(() => s(userId)?.seed(unread, onboarded), "user.seed");
export const addUnread = (userId: string, delta: number) => (delta ? safe(() => s(userId)?.addUnread(delta), "user.addUnread") : Promise.resolve(null));
export const setUnread = (userId: string, n: number) => safe(() => s(userId)?.setUnread(n), "user.setUnread");
export const setOnboarded = (userId: string) => safe(() => s(userId)?.setOnboarded(), "user.onboarded");
