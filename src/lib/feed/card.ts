/*
 * One shape for every post card (components/feed/post-card.tsx): the community feed,
 * profiles, group pages and a post's own page all render the same card, so each has every action.
 * No server code here: shared by the server (loaders) and the browser (the card).
 */

export type CardThread = {
  id: string;
  title: string | null;
  /** The whole text (Markdown); the card shortens long ones with "See more". */
  body: string;
  anonymous: boolean;
  author: { id: string; name: string; image: string | null; username: string | null } | null;
  /** image: the group's picture, when its admins set one. */
  group: { slug: string; name: string; image?: string | null } | null;
  likes: number;
  liked: boolean;
  comments: number;
  views: number;
  createdAt: string;
  editedAt: string | null;
  pinned: boolean;
  mine: boolean;
  saved: boolean;
  following: boolean;
};

/** The look of a card: Facebook-like, a group post and a member's post read differently at a glance. */
export type CardKind = "group" | "member";

export function cardKind(t: Pick<CardThread, "group">): CardKind {
  return t.group ? "group" : "member";
}

/** Where a card's own page is (without the language prefix). */
export function threadPath(t: Pick<CardThread, "id" | "group">): string {
  return t.group ? `/community/groups/${t.group.slug}/posts/${t.id}` : `/community/posts/${t.id}`;
}
