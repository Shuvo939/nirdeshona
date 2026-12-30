"use client";

import { useEffect, useState } from "react";

import { FlaskConical, Loader2, Search, Trophy } from "@/components/icons";
import { AppList, AppRow, GroupTitle, RowIcon } from "@/components/course-kit/app-list";
import { M } from "@/components/course-kit/maths-text";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber } from "@/lib/i18n/config";

import { termMatches, useStudySheet, type ToolProps } from "./shared";
import { unitNo } from "@/lib/course-kit/numbers";
import { useKit } from "../kit-context";

type Hit = { id: string; kind: "lesson" | "lab" | "challenge"; chapter: number; title: string; head: string | null; path: string };

/** Search the whole course: a term's definition right away, then lessons, labs and challenges. */
export default function SearchSheet({ locale, T, close, onClose }: ToolProps) {
  const kit = useKit();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ q: string; hits: Hit[] } | null>(null);
  const sheet = useStudySheet();
  const query = q.trim();
  useEffect(() => {
    if (query.length < 2) return;
    const stop = new AbortController();
    const t = window.setTimeout(() => {
      void fetch(`${kit.api}/find?lang=${locale}&q=${encodeURIComponent(query)}`, { signal: stop.signal })
        .then((r) => (r.ok ? r.json() : { hits: [] }))
        .then((j: { hits: Hit[] }) => setRes({ q: query, hits: j.hits }))
        .catch(() => null);
    }, 250);
    return () => {
      window.clearTimeout(t);
      stop.abort();
    };
  }, [query, locale, kit]);
  const typing = query.length >= 2;
  const hits = typing ? (res?.hits ?? []) : [];
  const terms = typing && sheet ? termMatches(sheet.terms, query).slice(0, 4) : [];
  const busy = typing && res?.q !== query;
  return (
    <Overlay open onClose={onClose} side="full" title={T.search} closeLabel={close} bodyClassName="course-ui bg-[var(--canvas)]">
      <div className="sticky top-0 z-10 bg-[var(--canvas)] px-4 pb-2 pt-4">
        <label className="flex items-center gap-2.5 rounded-2xl bg-card px-4 shadow-soft">
          {busy ? <Loader2 className="size-5 animate-spin text-muted-foreground" /> : <Search className="size-5 text-muted-foreground" />}
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.searchHint} aria-label={T.search} className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none" />
        </label>
      </div>
      <div className="flex flex-col gap-6 px-4 pb-8 pt-3">
        {!typing && (
          <div>
            <GroupTitle>{T.tryThese}</GroupTitle>
            <div className="flex flex-wrap gap-2">
              {T.searchIdeas.map((x) => (
                <button key={x} type="button" onClick={() => setQ(x)} className="h-10 rounded-full bg-card px-4 text-sm font-semibold shadow-soft">
                  {x}
                </button>
              ))}
            </div>
          </div>
        )}
        {terms.length > 0 && (
          <section>
            <GroupTitle>{T.terms}</GroupTitle>
            <div className="divide-y divide-border rounded-2xl bg-card shadow-soft">
              {terms.map((t) => (
                <div key={t.t} className="px-4 py-3.5">
                  <p className="font-bold">
                    {t.t} {t.e && <span className="text-sm font-semibold text-muted-foreground">({t.e})</span>}
                  </p>
                  <p className="mt-1 text-[15px] leading-relaxed"><M>{t.d}</M></p>
                </div>
              ))}
            </div>
          </section>
        )}
        {(["lesson", "lab", "challenge"] as const).map((kind) => {
          const list = hits.filter((h) => h.kind === kind);
          if (!list.length) return null;
          return (
            <section key={kind} onClick={(e) => (e.target as HTMLElement).closest("a") && onClose()}>
              <GroupTitle>{T.kinds[kind]}</GroupTitle>
              <AppList>
                {list.map((h) => (
                  <AppRow
                    key={h.id}
                    href={`/${locale}${h.path}`}
                    lead={<RowIcon>{kind === "lesson" ? <span className="font-bold">{formatNumber(unitNo(kit, h.chapter), locale)}</span> : kind === "lab" ? <FlaskConical className="size-5" /> : <Trophy className="size-5" />}</RowIcon>}
                    title={h.title}
                    sub={h.head ? <M>{h.head}</M> : T.chapterN.replace("{n}", formatNumber(unitNo(kit, h.chapter), locale))}
                    wrap
                  />
                ))}
              </AppList>
            </section>
          );
        })}
        {typing && !busy && !hits.length && !terms.length && <p className="py-8 text-center text-muted-foreground">{T.nothing}</p>}
      </div>
    </Overlay>
  );
}
