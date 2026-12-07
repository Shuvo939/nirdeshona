import "server-only";

import { safe, stub } from "./index";

type Summary = { seeded: false } | { seeded: true; counts: Record<string, number>; mine: string | null; saved: boolean; comments: number };
type PostStatsStub = {
  summary(userId: string | null, articleId: string): Promise<Summary>;
  seed(reactions: { user: string; kind: string }[], saves: { article: string; user: string }[], comments: number): Promise<boolean>;
  react(userId: string, kind: string | null): Promise<boolean>;
  save(articleId: string, userId: string, saved: boolean): Promise<boolean>;
  setComments(n: number): Promise<boolean>;
  reset(): Promise<boolean>;
};

/*
 * One object per article id. The Bangla and English versions share reactions and comments, so
 * every write updates the object of each version (the ids come from articleFamily, read while the
 * database is awake for the write anyway) and a read needs only the id in the URL.
 */
const s = (articleId: string) => stub<PostStatsStub>("POST_STATS", articleId);

export async function readPostStats(articleId: string, userId: string | null) {
  const r = await safe(() => s(articleId)?.summary(userId, articleId), "post.summary");
  return r && r.seeded ? r : null;
}
export const seedPostStats = (articleId: string, reactions: { user: string; kind: string }[], saves: { article: string; user: string }[], comments: number) =>
  safe(() => s(articleId)?.seed(reactions, saves, comments), "post.seed");

/** Apply to each version; a failed update forgets that copy so the next reader re-seeds it. */
async function each(ids: string[], label: string, fn: (x: PostStatsStub) => Promise<boolean>) {
  await Promise.all(
    [...new Set(ids)].map(async (id) => {
      const ok = await safe(() => {
        const x = s(id);
        return x ? fn(x) : null;
      }, label);
      if (ok === null) await safe(() => s(id)?.reset(), "post.reset");
    }),
  );
}
export const postReacted = (ids: string[], userId: string, kind: string | null) => each(ids, "post.react", (x) => x.react(userId, kind));
export const postSaved = (ids: string[], articleId: string, userId: string, saved: boolean) => each(ids, "post.save", (x) => x.save(articleId, userId, saved));
export const postComments = (ids: string[], n: number) => each(ids, "post.comments", (x) => x.setComments(n));
