import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ env: (k: string) => process.env[k] }));

import { canKeepKeys, seal, unseal } from "./own-key";

const KEY = "sk-or-v1-something-secret";
describe("keeping a member's key", () => {
  beforeEach(() => vi.stubEnv("AI_KEYS_SECRET", "a".repeat(40)));
  afterEach(() => vi.unstubAllEnvs());

  it("opens only for the same person and the same company", async () => {
    const s = await seal(KEY, "u1", "openrouter");
    expect(JSON.stringify(s)).not.toContain(KEY);
    expect(await unseal(s, "u1", "openrouter")).toBe(KEY);
    expect(await unseal(s, "u2", "openrouter")).toBeNull();
    expect(await unseal(s, "u1", "openai")).toBeNull();
    expect(await unseal({ ...s, encryptedKey: `A${s.encryptedKey.slice(1)}B` }, "u1", "openrouter")).toBeNull();
  });
  it("never the same twice", async () => {
    const [a, b] = [await seal(KEY, "u1", "openai"), await seal(KEY, "u1", "openai")];
    expect(a.iv).not.toBe(b.iv);
    expect(a.encryptedKey).not.toBe(b.encryptedKey);
  });
  it("a new secret takes over; old rows still open", async () => {
    const old = await seal(KEY, "u1", "openai");
    vi.stubEnv("AI_KEYS_SECRET_2", "b".repeat(40));
    expect((await seal(KEY, "u1", "openai")).keyVersion).toBe(2);
    expect(await unseal(old, "u1", "openai")).toBe(KEY);
    vi.stubEnv("AI_KEYS_SECRET", "c".repeat(40));
    expect(await unseal(old, "u1", "openai")).toBeNull();
  });
  it("without a secret, or with a short one, it is closed", async () => {
    vi.stubEnv("AI_KEYS_SECRET", "short");
    expect(canKeepKeys()).toBe(false);
    await expect(seal(KEY, "u1", "openai")).rejects.toThrow();
  });
});
