import "server-only";

import { and, asc, desc, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";

import { notify } from "@/lib/community/notify";
import { db } from "@/lib/db";
import { categories, quotes, users } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

import { authorFor } from "./link";
import { quotePath } from "./path";
import { textKey } from "./text-key";

/*
 * Quotes sent in by members. One is an ordinary quote with status "review": nobody else sees it until staff
 * publish it (Today's work, or the admin's quote list), and its writer is told either way.
 */

/** The same words already here, whatever the spacing and punctuation. */
export async function sameQuote(text: string, but?: string): Promise<{ id: string; no: number; status: string; category: string | null } | null> {
  const [r] = await db
    .select({ id: quotes.id, no: quotes.no, status: quotes.status, category: categories.slug })
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .where(and(sql`lower(regexp_replace(normalize(${quotes.text}, NFC), '[^[:alnum:]\u0980-\u09ff]+', '', 'g')) = ${textKey(text)}`, ne(quotes.status, "archived"), but ? ne(quotes.id, but) : undefined))
    .orderBy(desc(sql`${quotes.status} = 'published'`))
    .limit(1);
  return r ?? null;
}

export type Submission = { text: string; author: string; source: string; categoryId: string | null; locale: Locale };

export async function submitQuote(userId: string, q: Submission): Promise<{ ok: true; id: string } | { ok: false; error: "waiting" } | { ok: false; error: "same"; path: string | null }> {
  const same = await sameQuote(q.text);
  if (same) return { ok: false, error: "same", path: same.status === "published" ? quotePath(same.category, same.no) : null };
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(quotes).where(and(eq(quotes.submittedBy, userId), eq(quotes.status, "review")));
  if (n >= 10) return { ok: false, error: "waiting" };
  const [r] = await db.insert(quotes).values({ ...q, status: "review", submittedBy: userId }).returning({ id: quotes.id });
  return { ok: true, id: r.id };
}

export async function mySubmissions(userId: string) {
  return db
    .select({ id: quotes.id, no: quotes.no, text: quotes.text, author: quotes.author, source: quotes.source, status: quotes.status, note: quotes.reviewNote, category: categories.slug, createdAt: quotes.createdAt })
    .from(quotes)
    .leftJoin(categories, eq(categories.id, quotes.categoryId))
    .where(eq(quotes.submittedBy, userId))
    .orderBy(desc(quotes.createdAt))
    .limit(30);
}

const waiting = and(eq(quotes.status, "review"), isNotNull(quotes.submittedBy));

export async function submissionQueue(limit: number) {
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({ id: quotes.id, text: quotes.text, author: quotes.author, source: quotes.source, locale: quotes.locale, category: categories.nameBn, by: users.name, createdAt: quotes.createdAt })
      .from(quotes)
      .leftJoin(categories, eq(categories.id, quotes.categoryId))
      .leftJoin(users, eq(users.id, quotes.submittedBy))
      .where(waiting)
      .orderBy(asc(quotes.createdAt))
      .limit(limit),
    db.select({ n: sql<number>`count(*)::int` }).from(quotes).where(waiting),
  ]);
  return { total: n, rows };
}

/** Publish it (saying whether the source was checked), or turn it down with a reason. Only a waiting one can be decided. */
export async function decideSubmission(id: string, d: { publish: boolean; checked?: boolean; note?: string }): Promise<boolean> {
  const [q] = await db.select({ no: quotes.no, author: quotes.author, locale: quotes.locale, by: quotes.submittedBy, category: categories.slug }).from(quotes).leftJoin(categories, eq(categories.id, quotes.categoryId)).where(and(eq(quotes.id, id), waiting));
  if (!q) return false;
  const set = d.publish
    ? { status: "published" as const, sourceState: d.checked ? ("checked" as const) : ("unsure" as const), authorId: await authorFor(db, q.author, q.locale), reviewNote: null }
    : { status: "archived" as const, reviewNote: d.note || null };
  const done = await db.update(quotes).set(set).where(and(eq(quotes.id, id), inArray(quotes.status, ["review"]))).returning({ id: quotes.id });
  if (!done.length) return false;
  if (q.by) {
    const [u] = await db.select({ locale: users.locale }).from(users).where(eq(users.id, q.by));
    const bn = u?.locale !== "en";
    await notify(
      q.by,
      {
        kind: "system",
        title: d.publish ? (bn ? "আপনার পাঠানো বাণী প্রকাশিত হয়েছে" : "The quote you sent is published") : bn ? "আপনার পাঠানো বাণী প্রকাশ করা যায়নি" : "The quote you sent wasn't published",
        body: d.publish ? q.author : (d.note ?? null),
        href: d.publish ? quotePath(q.category, q.no) : "/quotes/new",
      },
      { email: false },
    );
  }
  return true;
}
