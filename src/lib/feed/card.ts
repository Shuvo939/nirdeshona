/*
 * One shape for every post and question card (components/feed/post-card.tsx): the community feed,
 * profiles, group pages and a post's own page all render the same card, so each has every action.
 * No server code here: shared by the server (loaders) and the browser (the card).
 */

export type CardThread = {
  kind: "post" | "question";
  id: string;
  title: string | null;
  /** The whole text (Markdown); the card shortens long ones with "See more". */
  body: string;
  anonymous: boolean;
  author: { id: string; name: string; image: string | null; username: string | null; tutor?: boolean } | null;
  /** image: the group's picture, when its admins set one. */
  group: { slug: string; name: string; image?: string | null } | null;
  likes: number;
  liked: boolean;
  comments: number;
  answers: number;
  solved: boolean;
  views: number;
  createdAt: string;
  editedAt: string | null;
  pinned: boolean;
  mine: boolean;
  saved: boolean;
  following: boolean;
};

/** The look of a card: Facebook-like, a group post, a tutor's post and a member's post read differently at a glance. */
export type CardKind = "question" | "group" | "tutor" | "member";

export function cardKind(t: Pick<CardThread, "kind" | "group" | "author">): CardKind {
  if (t.kind === "question") return "question";
  if (t.group) return "group";
  if (t.author?.tutor) return "tutor";
  return "member";
}

/** Where a card's own page is (without the language prefix). */
export function threadPath(t: Pick<CardThread, "kind" | "id" | "group">): string {
  return t.kind === "question" ? `/community/questions/${t.id}` : t.group ? `/community/groups/${t.group.slug}/posts/${t.id}` : `/community/posts/${t.id}`;
}
