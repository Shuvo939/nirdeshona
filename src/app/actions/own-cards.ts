"use server";

import { z } from "zod";

import { actionUser } from "@/lib/auth/action";
import { addOwnCards, answerOwnCard, BACK_MAX, CARD_SOURCES, dueOwnCards, editOwnCard, FRONT_MAX, listOwnCards, trashOwnCards, type CardSource, type OwnCard } from "@/lib/study/own-cards";

/* The signed-in person's own revision cards (lib/study/own-cards). */

const Card = z.object({ front: z.string().trim().min(1).max(FRONT_MAX), back: z.string().trim().min(1).max(BACK_MAX) });

/** How many are now in revision; 0 when nothing could be added. */
export async function addMyCards(cards: { front: string; back: string }[], source: CardSource): Promise<number> {
  const user = await actionUser();
  const p = z.array(Card).min(1).max(60).safeParse(cards);
  const from = z.enum(CARD_SOURCES).safeParse(source);
  return p.success && from.success ? addOwnCards(user.id, p.data, from.data) : 0;
}

export async function answerMyCard(id: string, knew: boolean): Promise<{ box: number; dueAt: string } | null> {
  const user = await actionUser();
  return z.uuid().safeParse(id).success ? answerOwnCard(user.id, id, knew === true) : null;
}

export async function myDueCards(): Promise<OwnCard[]> {
  const user = await actionUser();
  return dueOwnCards(user.id);
}

export async function myCards(): Promise<OwnCard[]> {
  const user = await actionUser();
  return listOwnCards(user.id);
}

export async function editMyCard(id: string, card: { front: string; back: string }): Promise<boolean> {
  const user = await actionUser();
  const p = Card.safeParse(card);
  return z.uuid().safeParse(id).success && p.success && editOwnCard(user.id, id, p.data);
}

export async function trashMyCards(ids: string[]): Promise<number> {
  const user = await actionUser();
  const p = z.array(z.uuid()).min(1).max(200).safeParse(ids);
  return p.success ? trashOwnCards(user.id, p.data) : 0;
}
