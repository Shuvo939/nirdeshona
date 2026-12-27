"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { addMyCards, answerMyCard, editMyCard, myCards, myDueCards, trashMyCards } from "@/app/actions/own-cards";
import { toast } from "@/components/community/toast";
import { Layers, List, Pencil, Play, Plus, Trash2 } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import type { OwnCard } from "@/lib/study/own-cards";

import { TextBox } from "./kit/text-box";

const main = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-50";
const soft = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-border/70";

/** Cards in the member's own words, beside the question bank's: go through what is due, add, change, delete. */
export function OwnCards({ lang, due, total }: { lang: Locale; due: number; total: number }) {
  const S = toolText(lang);
  const T = S.cards;
  const n = (v: number) => formatNumber(v, lang);
  const router = useRouter();
  const [open, setOpen] = useState<"play" | "all" | "form" | null>(null);
  const [cards, setCards] = useState<OwnCard[] | null>(null);
  const [edit, setEdit] = useState<OwnCard | null>(null);
  const [confirm, dialog] = useConfirm(lang);

  const load = (what: "play" | "all") => {
    setCards(null);
    setOpen(what);
    (what === "play" ? myDueCards() : myCards()).then(setCards).catch(() => (setOpen(null), toast(S.history.failed)));
  };
  const close = () => {
    setOpen(null);
    setEdit(null);
    router.refresh();
  };
  async function remove(c: OwnCard) {
    if (!(await confirm({ title: T.removeTitle }))) return;
    if (!(await trashMyCards([c.id]).catch(() => 0))) return toast(S.history.failed);
    setCards((x) => x?.filter((y) => y.id !== c.id) ?? null);
    toast(T.removed);
  }

  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6" data-own-cards>
      {dialog}
      <div className="flex items-start gap-3">
        <span className="tint-green grid size-11 shrink-0 place-items-center rounded-2xl">
          <Layers className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{T.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{total ? `${due ? T.due.replace("{n}", n(due)) : T.none}, ${T.total.replace("{n}", n(total))}` : T.text}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {due > 0 && (
          <button type="button" className={main} onClick={() => load("play")} data-play-cards>
            <Play className="size-4" /> {T.start}
          </button>
        )}
        <button type="button" className={soft} onClick={() => setOpen("form")} data-add-card>
          <Plus className="size-4" /> {T.add}
        </button>
        {total > 0 && (
          <button type="button" className={soft} onClick={() => load("all")}>
            <List className="size-4" /> {T.all}
          </button>
        )}
      </div>

      <Overlay open={open === "play"} onClose={close} side="full" title={T.title} closeLabel={S.close} z={80}>
        {cards ? cards.length ? <Deck lang={lang} cards={cards} onClose={close} /> : <p className="p-6 text-sm text-muted-foreground">{T.none}</p> : <Loading />}
      </Overlay>

      <Overlay open={open === "all"} onClose={close} side="full" title={T.all} closeLabel={S.close} z={80}>
        {!cards ? (
          <Loading />
        ) : cards.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">{T.empty}</p>
        ) : (
          <ul className="divide-y divide-border px-5">
            {cards.map((c) => (
              <li key={c.id} className="py-3">
                {edit?.id === c.id ? (
                  <Form
                    lang={lang}
                    card={c}
                    onSave={async (x) => {
                      if (!(await editMyCard(c.id, x).catch(() => false))) return toast(T.failed);
                      setCards(cards.map((y) => (y.id === c.id ? { ...y, ...x } : y)));
                      setEdit(null);
                    }}
                  />
                ) : (
                  <div className="flex items-start gap-1">
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-wrap break-words text-[0.95rem] font-semibold leading-relaxed">{c.front}</p>
                      <p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{c.back}</p>
                    </div>
                    <button type="button" aria-label={`${T.edit}: ${c.front}`} onClick={() => setEdit(c)} className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
                      <Pencil className="size-4" />
                    </button>
                    <button type="button" aria-label={`${T.remove}: ${c.front}`} onClick={() => void remove(c)} className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Overlay>

      <Overlay open={open === "form"} onClose={close} side="bottom" title={T.add} closeLabel={S.close} z={80}>
        <div className="p-5">
          <Form
            lang={lang}
            onSave={async (x) => {
              if (!(await addMyCards([x], "self").catch(() => 0))) return toast(T.failed);
              toast(S.quiz.inReview.replace("{n}", n(1)));
              close();
            }}
          />
        </div>
      </Overlay>
    </section>
  );
}

const Loading = () => <div aria-hidden className="m-5 h-40 animate-pulse rounded-3xl bg-muted" />;

function Form({ lang, card, onSave }: { lang: Locale; card?: OwnCard; onSave: (c: { front: string; back: string }) => Promise<unknown> }) {
  const S = toolText(lang);
  const [front, setFront] = useState(card?.front ?? "");
  const [back, setBack] = useState(card?.back ?? "");
  const [busy, setBusy] = useState(false);
  const id = card?.id ?? "new";
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        await onSave({ front: front.trim(), back: back.trim() });
        setBusy(false);
      }}
    >
      <TextBox id={`card-front-${id}`} lang={lang} label={S.cards.front} value={front} onChange={setFront} max={1500} rows={2} />
      <TextBox id={`card-back-${id}`} lang={lang} label={S.cards.back} value={back} onChange={setBack} max={3000} rows={3} />
      <button disabled={busy || !front.trim() || !back.trim()} className={main}>
        {S.save}
      </button>
    </form>
  );
}

function Deck({ lang, cards, onClose }: { lang: Locale; cards: OwnCard[]; onClose: () => void }) {
  const S = toolText(lang);
  const T = S.cards;
  const n = (v: number) => formatNumber(v, lang);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [knew, setKnew] = useState(0);
  const c = cards[i];
  const answer = (yes: boolean) => {
    void answerMyCard(c.id, yes).catch(() => toast(S.history.failed));
    if (yes) setKnew(knew + 1);
    setShown(false);
    setI(i + 1);
  };
  if (!c)
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-14 text-center" data-cards-done>
        <p className="text-xl font-bold">{T.doneTitle}</p>
        <p className="text-muted-foreground">{T.doneText.replace("{n}", n(cards.length)).replace("{k}", n(knew))}</p>
        <button type="button" onClick={onClose} className={main}>
          {S.close}
        </button>
      </div>
    );
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 p-5" data-card>
      <p className="text-sm tabular-nums text-muted-foreground">{S.quiz.of.replace("{i}", n(i + 1)).replace("{n}", n(cards.length))}</p>
      <div className="min-h-44 rounded-3xl bg-muted p-5">
        <p className="whitespace-pre-wrap break-words text-lg font-semibold leading-relaxed">{c.front}</p>
        {shown && <p className="mt-4 whitespace-pre-wrap break-words border-t border-border pt-4 leading-relaxed">{c.back}</p>}
      </div>
      {shown ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => answer(false)} className="h-12 rounded-full bg-danger-soft text-sm font-semibold text-danger">
            {T.not}
          </button>
          <button type="button" onClick={() => answer(true)} className="h-12 rounded-full bg-success/15 text-sm font-semibold text-success">
            {T.knew}
          </button>
        </div>
      ) : (
        <button type="button" autoFocus onClick={() => setShown(true)} className="h-12 rounded-full bg-foreground text-sm font-semibold text-background">
          {T.show}
        </button>
      )}
    </div>
  );
}
