import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.ITEST)("conversations with Disha (local Postgres)", () => {
  it("are the owner's only, never overwritten by another device, searchable, and deleted to the Trash", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { inArray } = await import("drizzle-orm");
    const { ChatInput, keepChat, listChats, readChat, trashChat } = await import("./chats");
    const { memberTrash, purgeMember, restoreMember } = await import("@/lib/trash/member");

    const stamp = Date.now();
    const [me, other] = [`itest-chat-${stamp}`, `itest-chat-b-${stamp}`];
    await db.insert(s.users).values([me, other].map((id) => ({ id, name: "Chat test", email: `${id}@example.invalid`, emailVerified: true })));
    const id = crypto.randomUUID();
    const chat = (text: string, base?: string) => ChatInput.parse({ id, title: "সরল সুদ", subject: "math", msgs: [{ id: 1, from: "user", text }], base });
    try {
      const v1 = await keepChat(me, chat("সুদ কত?"));
      expect(v1).toBeTruthy();
      const v2 = await keepChat(me, chat("সুদ ১০০% ঠিক?", v1!));
      expect(v2).toBeTruthy();
      // The other device still knows the first version, and one that doesn't know it at all.
      expect(await keepChat(me, chat("পুরোনো", v1!))).toBeNull();
      expect(await keepChat(me, chat("নতুন"))).toBeNull();
      // Someone else can't write in it, read it or delete it.
      expect(await keepChat(other, chat("চুরি", v2!))).toBeNull();
      expect(await readChat(other, id)).toBeNull();
      expect(await trashChat(other, id)).toBe(false);
      expect((await readChat(me, id))?.msgs[0].text).toBe("সুদ ১০০% ঠিক?");

      expect((await listChats(me, "১০০%")).map((c) => c.id)).toEqual([id]);
      expect(await listChats(me, "পুরোনো")).toEqual([]);
      expect(await listChats(me, "১০০_ঠিক")).toEqual([]);

      expect(await trashChat(me, id)).toBe(true);
      expect(await listChats(me)).toEqual([]);
      expect(await keepChat(me, chat("মোছার পর", v2!))).toBeNull();
      expect((await memberTrash(me)).map((x) => [x.kind, x.id])).toEqual([["chat", id]]);
      expect(await restoreMember(me, "chat", id)).toBe(true);
      expect(await listChats(me)).toHaveLength(1);
      expect(await purgeMember(me, "chat", id)).toBe(false);
      await trashChat(me, id);
      expect(await purgeMember(me, "chat", id)).toBe(true);
      expect(await memberTrash(me)).toEqual([]);
    } finally {
      await db.delete(s.users).where(inArray(s.users.id, [me, other]));
    }
  });

  it("can be pinned, named, saved in parts and deleted together, each by its owner only", { timeout: 60_000 }, async () => {
    const { db } = await import("@/lib/db");
    const s = await import("@/lib/db/schema");
    const { inArray } = await import("drizzle-orm");
    const { ChatInput, chatsPart, keepChat, labelChat, listChats, trashAllChats } = await import("./chats");
    const { memberTrash } = await import("@/lib/trash/member");

    const stamp = Date.now();
    const [me, other] = [`itest-chat-c-${stamp}`, `itest-chat-d-${stamp}`];
    await db.insert(s.users).values([me, other].map((id) => ({ id, name: "Chat test", email: `${id}@example.invalid`, emailVerified: true })));
    const chat = (id: string, title: string, base?: string) => ChatInput.parse({ id, title, subject: "math", msgs: [{ id: 1, from: "user", text: title }], base });
    const ids = Array.from({ length: 23 }, () => crypto.randomUUID());
    try {
      const first = await keepChat(me, chat(ids[0], "প্রথম"));
      for (const [i, id] of ids.entries()) if (i) await keepChat(me, chat(id, `কথা ${i}`));
      const theirs = crypto.randomUUID();
      await keepChat(other, chat(theirs, "অন্যের"));

      expect(await labelChat(other, ids[0], { title: "চুরি", pinned: true })).toBe(false);
      expect(await labelChat(me, ids[0], { title: "আমার নাম", pinned: true })).toBe(true);
      expect((await listChats(me))[0]).toMatchObject({ id: ids[0], title: "আমার নাম", pinned: true });
      // Naming it is no new version: the device that knew it goes on, and its old title doesn't come back.
      expect(await keepChat(me, chat(ids[0], "প্রথম", first!))).toBeTruthy();
      expect((await listChats(me))[0].title).toBe("আমার নাম");
      expect(await labelChat(me, ids[0], { pinned: false })).toBe(true);
      expect((await listChats(me)).some((c) => c.pinned)).toBe(false);

      const [a, b] = [await chatsPart(me, 0), await chatsPart(me, 1)];
      expect([a.chats.length, a.more, b.chats.length, b.more]).toEqual([20, true, 3, false]);
      expect(a.chats[0].msgs).toHaveLength(1);

      expect(await trashAllChats(me)).toBe(23);
      expect(await listChats(me)).toEqual([]);
      expect(await memberTrash(me)).toHaveLength(23);
      expect((await listChats(other)).map((c) => c.id)).toEqual([theirs]);
    } finally {
      await db.delete(s.users).where(inArray(s.users.id, [me, other]));
    }
  });
});
