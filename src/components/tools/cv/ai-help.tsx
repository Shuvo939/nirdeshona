"use client";

import { createContext, useContext, useEffect, useState } from "react";

import { Loader2, Sparkles } from "@/components/icons";
import { CreditLine, type ToolCredits } from "@/components/credits/credit-line";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import type { Lang } from "@/lib/tools/cv/model";

import { Area, Field, Input, softBtn } from "../base/parts";
import { OwnMark } from "@/components/credits/own-line";
import { ownHeaders, sawOwn, useOwn } from "@/lib/browser/own-ai";
import { ownSay } from "@/lib/i18n/own-ai";

/** What is asked of the AI, and where the words go when the person takes them. */
export type Ask = { job: "polish"; about: string; headline: string; text: string; lang: Lang; apply: (text: string) => void } | { job: "letter"; cv: string; post: string; company: string; lang: Lang; apply: (text: string) => void } | { job: "application"; about: string; to: string; lang: Lang; apply: (text: string) => void };

const AskContext = createContext<((a: Ask) => void) | null>(null);
export const AskProvider = AskContext.Provider;

/** Beside a text of one's own. Not there until enough is written to work on. */
export function PolishButton({ T, ...ask }: Omit<Extract<Ask, { job: "polish" }>, "job"> & { T: CvText }) {
  const open = useContext(AskContext);
  if (!open || ask.text.trim().length < 15) return null;
  return (
    <button type="button" onClick={() => open({ job: "polish", ...ask })} className={`${softBtn} self-start`}>
      <Sparkles className="size-4" /> {T.ai.polish}
    </button>
  );
}
export function DraftButton({ T, ...ask }: Omit<Extract<Ask, { job: "letter" }>, "job"> & { T: CvText }) {
  const open = useContext(AskContext);
  if (!open) return null;
  return (
    <button type="button" onClick={() => open({ job: "letter", ...ask })} className={`${softBtn} self-start`}>
      <Sparkles className="size-4" /> {T.ai.draft}
    </button>
  );
}

export function ApplicationButton({ T, ...ask }: Omit<Extract<Ask, { job: "application" }>, "job"> & { T: CvText }) {
  const open = useContext(AskContext);
  if (!open) return null;
  return (
    <button type="button" onClick={() => open({ job: "application", ...ask })} className={`${softBtn} self-start`}>
      <Sparkles className="size-4" /> {T.ai.draft}
    </button>
  );
}

/** The window where the AI's words are read and changed before they go anywhere. */
export function AiHelp({ ask, onClose, signedIn, loginHref, locale, T }: { ask: Ask; onClose: () => void; signedIn: boolean; loginHref: string; locale: Locale; T: CvText }) {
  const A = T.ai;
  const [credits, setCredits] = useState<ToolCredits | null>(null);
  const [post, setPost] = useState(ask.job === "letter" ? ask.post : "");
  const [company, setCompany] = useState(ask.job === "letter" ? ask.company : "");
  const [about, setAbout] = useState(ask.job === "application" ? ask.about : "");
  const [points, setPoints] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState("");

  useEffect(() => {
    if (!signedIn) return;
    let gone = false;
    fetch("/api/tools/cv-write")
      .then((r) => (r.ok ? r.json() : null))
      .then((c) => !gone && c && setCredits(c as ToolCredits), () => {});
    return () => {
      gone = true;
    };
  }, [signedIn]);

  const few = (ask.job === "letter" && (post.trim().length < 2 || ask.cv.length + points.trim().length < 20)) || (ask.job === "application" && (about.trim().length < 3 || points.trim().length < 15));
  const own = useOwn("cv", signedIn);
  const run = async () => {
    setBusy(true);
    setError("");
    const body = ask.job === "polish" ? { job: "polish", lang: ask.lang, about: ask.about, headline: ask.headline.slice(0, 200), text: ask.text.slice(0, 3000) } : ask.job === "application" ? { job: "application", lang: ask.lang, about, to: ask.to.slice(0, 200), points } : { job: "letter", lang: ask.lang, post, company, points, cv: ask.cv };
    try {
      const r = await fetch("/api/tools/cv-write", { method: "POST", headers: { "content-type": "application/json", ...ownHeaders(credits?.cost) }, body: JSON.stringify(body) });
      const got = (await r.json()) as { ok?: boolean; own?: boolean; text?: string; remaining?: number | null; error?: string };
      if (got.ok && got.text) {
        setText(got.text);
        sawOwn("cv", got.own);
        if (got.remaining != null) setCredits((c) => c && { ...c, left: got.remaining! });
      } else setError(ownSay(locale, got.error) ?? (got.error === "exam" ? A.exam : got.error === "quota" ? A.quota : got.error === "limit" ? A.limit : got.error === "rate_limited" ? A.wait : A.failed));
    } catch {
      setError(A.failed);
    }
    setBusy(false);
  };

  return (
    <Overlay
      open
      onClose={onClose}
      side="bottom"
      title={ask.job === "polish" ? A.polish : A.draft}
      closeLabel={T.bar.close}
      footer={
        signedIn && text ? (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} onClick={() => void run()} className={softBtn}>{busy ? <Loader2 className="size-4 animate-spin" /> : null} {A.again}</button>
            <button type="button" disabled={busy || !text.trim()} onClick={() => (ask.apply(text.trim()), onClose())} className="h-11 rounded-xl bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-50 lg:h-10">{A.use}</button>
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4 p-4" data-cv-ai>
        {!signedIn ? (
          <>
            <p className="text-sm leading-relaxed">{A.login}</p>
            {/* A full load, so what is written is saved first. */}
            <a href={loginHref} className="grid h-11 place-items-center rounded-xl bg-foreground text-sm font-semibold text-background">{A.loginGo}</a>
          </>
        ) : (
          <>
            {ask.job === "letter" && !text && (
              <>
                <Field label={A.post}><Input value={post} maxLength={200} onChange={(e) => setPost(e.target.value)} /></Field>
                <Field label={A.company}><Input value={company} maxLength={200} onChange={(e) => setCompany(e.target.value)} /></Field>
                <Field label={A.points} hint={ask.cv ? A.fromCv : A.noCv}><Area className="min-h-20" maxLength={1000} value={points} onChange={(e) => setPoints(e.target.value)} /></Field>
              </>
            )}
            {ask.job === "application" && !text && (
              <>
                <Field label={A.about}><Input value={about} maxLength={300} onChange={(e) => setAbout(e.target.value)} /></Field>
                <Field label={A.say} hint={A.sayHint}><Area className="min-h-28" maxLength={1500} value={points} onChange={(e) => setPoints(e.target.value)} /></Field>
              </>
            )}
            {ask.job === "polish" && (
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">{A.yours}</p>
                <p className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl bg-muted/60 p-3 text-sm leading-relaxed">{ask.text}</p>
              </div>
            )}
            {text && (
              <Field label={A.result} hint={A.check}><Area value={text} onChange={(e) => setText(e.target.value)} className="min-h-32" /></Field>
            )}
            {text && <OwnMark of="cv" lang={locale} />}
            {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
            {!text && (
              <button type="button" disabled={busy || few || (!!credits && credits.left < credits.cost && !own.goes(true))} onClick={() => void run()} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-foreground px-4 font-semibold text-background disabled:opacity-50">
                {busy ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />} {busy ? A.working : ask.job === "polish" ? A.run : A.runDraft}
              </button>
            )}
            {credits && <CreditLine {...credits} lang={locale} tool="cv" />}
            <p className="text-xs leading-relaxed text-muted-foreground">{A.privacy}</p>
          </>
        )}
      </div>
    </Overlay>
  );
}
