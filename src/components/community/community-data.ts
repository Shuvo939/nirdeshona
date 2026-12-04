"use client";

import type { CommentView } from "@/lib/community/comments";
import type { ReactionSummary } from "@/lib/community/reactions";

export type CommunityData = { comments: CommentView[]; total: number; reactions: ReactionSummary };

/*
 * One request per article for the live, viewer-specific parts (reaction bar + comments),
 * shared by both components. `fresh` drops the memo after the viewer changed something.
 */
const memo = new Map<string, Promise<CommunityData | null>>();

export function loadCommunity(articleId: string, fresh = false): Promise<CommunityData | null> {
  if (fresh) memo.delete(articleId);
  let p = memo.get(articleId);
  if (!p) {
    p = fetch(`/api/articles/${articleId}/community`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<CommunityData>) : null))
      .catch(() => null);
    memo.set(articleId, p);
  }
  return p;
}
