import { NextResponse } from "next/server";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { getSection } from "@/lib/content/queries";
import { clearedAt, clearMemory, learned, learnsFrom, MEMORY_TRASH_DAYS, restoreMemory, peopleByIds, topicChoices, topicNames } from "@/lib/feed/learn";
import { sameOrigin } from "@/lib/http";
import { writePrefs } from "@/lib/prefs";

const Q = z.object({ locale: z.enum(["bn", "en"]) });
const noStore = { "Cache-Control": "private, no-store" };

/**
 * The reader's own "your feed" sheet: what the feed learned (strongest topics first), topics they
 * turned off, writers they muted, and more topics to add.
 */
export async function GET(req: Request) {
  const q = Q.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const user = await getSessionUser().catch(() => null);
  if (!user) return NextResponse.json({ signedIn: false }, { headers: noStore });
  const { locale } = q.data;
  const section = await getSection(BLOG_SECTION).catch(() => null);
  const [{ profile, state }, choices, learn, cleared] = await Promise.all([learned(user.id, { usePaused: true }), topicChoices(locale, section?.id ?? null, user.id).catch(() => []), learnsFrom(user.id), clearedAt(user.id).catch(() => null)]);
  const top = Object.entries(profile.topics)
    .filter(([, v]) => v > 0.5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24);
  const keys = [...top.map(([k]) => k), ...profile.blocked];
  const topAuthors = Object.entries(profile.authors)
    .filter(([id, v]) => v > 1 && id !== user.id)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const [names, muted, people] = await Promise.all([
    topicNames(keys, locale).catch(() => ({}) as Record<string, string>),
    peopleByIds(profile.muted),
    peopleByIds(topAuthors.map(([id]) => id)),
  ]);
  const max = top[0]?.[1] ?? 1;
  return NextResponse.json(
    {
      signedIn: true,
      learn,
      // Cleared lately: until when it can be brought back.
      restoreUntil: cleared ? new Date(cleared.getTime() + MEMORY_TRASH_DAYS * 86_400_000).toISOString() : null,
      interests: top.map(([key, v]) => ({ key, name: names[key] ?? key, level: Math.max(1, Math.min(3, Math.ceil((v / max) * 3))) })),
      blocked: profile.blocked.map((key) => ({ key, name: names[key] ?? key })),
      muted,
      // Writers the feed learned they read most (strongest first).
      authors: topAuthors.map(([id]) => people.find((p) => p.id === id)).filter(Boolean),
      stats: { topics: top.length, writers: topAuthors.length, read: Object.keys(state.read).length, hidden: state.hidden.length },
      choices: choices.filter((c) => !top.some(([k]) => k === c.key) && !profile.blocked.includes(c.key)),
    },
    { headers: noStore },
  );
}

/** Pause or go on learning from what they do (nothing is deleted either way), or take back the last "start over". */
export async function PUT(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const user = await getSessionUser().catch(() => null);
  if (!user) return new NextResponse(null, { status: 204 });
  const b = z.union([z.object({ learn: z.boolean() }), z.object({ restore: z.literal(true) })]).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if ("learn" in b.data) await writePrefs(user.id, { learn: b.data.learn });
  else await restoreMemory(user.id);
  return new NextResponse(null, { status: 204 });
}

/** "Start over": what the feed learned goes to a bin; it can be brought back for 30 days. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const user = await getSessionUser().catch(() => null);
  if (!user) return new NextResponse(null, { status: 204 });
  await clearMemory(user.id);
  return new NextResponse(null, { status: 204 });
}
