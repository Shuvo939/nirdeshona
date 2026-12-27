"use client";

import { useState } from "react";

import { openSathi } from "@/components/help/open-sathi";
import { ArrowRight, ChevronRight, Loader2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import type { TopicDetail } from "@/lib/coach";
import { levelOf, topicMap, topicName, type Level, type TopicStat } from "@/lib/coach/rules";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import { coachText } from "@/lib/i18n/coach";
import { cn, href } from "@/lib/utils";

const SHOWN = 6;
// The word says it; the colour and the number of bars only repeat it.
const LOOK: Record<Level, { bars: number; text: string; bar: string }> = {
  weak: { bars: 1, text: "text-danger", bar: "bg-danger" },
  middle: { bars: 2, text: "text-foreground", bar: "bg-foreground" },
  strong: { bars: 3, text: "text-success", bar: "bg-success" },
  few: { bars: 0, text: "text-muted-foreground", bar: "bg-border" },
};

export function LevelMark({ level, lang }: { level: Level; lang: Locale }) {
  const l = LOOK[level];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold", l.text)}>
      <span className="flex items-end gap-0.5" aria-hidden>
        {[1, 2, 3].map((k) => (
          <span key={k} className={cn("w-1 rounded-full", k <= l.bars ? l.bar : "bg-border")} style={{ height: 4 + k * 3 }} />
        ))}
      </span>
      {coachText(lang).level[level]}
    </span>
  );
}

type Loaded = TopicDetail | "failed" | null;

export function TopicMap({ lang, topics, types, sample }: { lang: Locale; topics: TopicStat[]; /** Names of the question types. */ types: Record<string, string>; sample?: Record<string, TopicDetail> }) {
  const T = coachText(lang);
  const [all, setAll] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState<TopicStat | null>(null);
  const [detail, setDetail] = useState<Loaded>(null);
  const num = (x: number) => formatNumber(x, lang);
  const pct = (x: number) => `${num(Math.round(x * 100))}%`;

  async function load(t: TopicStat) {
    setOpen(t);
    if (sample) return setDetail(sample[t.key] ?? { right: t.answered, slips: [], types: [], questions: [] });
    setDetail(null);
    try {
      const r = await fetch(`/api/study/coach/topic?subject=${t.subjectId}${t.chapterId ? `&chapter=${t.chapterId}` : ""}`);
      setDetail(r.ok ? ((await r.json()) as TopicDetail) : "failed");
    } catch {
      setDetail("failed");
    }
  }

  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-6" data-topic-map>
      <h2 className="text-base font-semibold">{T.map.title}</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">{T.map.text}</p>
      <div className="mt-4 flex flex-col gap-5">
        {topicMap(topics).map((g) => {
          const whole = all.has(g.subjectId);
          const list = whole ? g.topics : g.topics.slice(0, SHOWN);
          return (
            <div key={g.subjectId}>
              <h3 className="text-sm font-semibold text-muted-foreground">{g.subject}</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {list.map((t) => {
                  const level = levelOf(t);
                  return (
                    <li key={t.key} className="min-w-0">
                      <button type="button" onClick={() => void load(t)} className="flex h-full min-h-16 w-full items-center gap-2 rounded-2xl bg-muted/60 px-3.5 py-2.5 text-left hover:bg-muted" data-topic={level}>
                        <span className="min-w-0 flex-1">
                          <span className="block break-words text-sm font-semibold leading-snug">{t.chapter ?? t.subject}</span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                            <LevelMark level={level} lang={lang} />
                            {level !== "few" && <span className="font-semibold tabular-nums text-foreground">{pct(t.pct)}</span>}
                            <span>{T.answers.replace("{n}", num(t.answered))}</span>
                          </span>
                        </span>
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {g.topics.length > SHOWN && (
                <button
                  type="button"
                  onClick={() => {
                    const next = new Set(all);
                    if (!next.delete(g.subjectId)) next.add(g.subjectId);
                    setAll(next);
                  }}
                  className="mt-1 min-h-11 text-sm font-semibold underline underline-offset-4"
                >
                  {whole ? T.map.less : T.map.more.replace("{n}", num(g.topics.length - SHOWN))}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <Overlay
        open={open !== null}
        onClose={() => setOpen(null)}
        side="bottom"
        title={open ? (open.chapter ?? open.subject) : ""}
        closeLabel={lang === "bn" ? "বন্ধ করুন" : "Close"}
        z={70}
        footer={
          open && (
            <Link href={href(lang, `/exams/practice${sample ? "" : `?subject=${open.subjectId}${open.chapterId ? `&chapter=${open.chapterId}` : ""}`}`)} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background">
              {T.topic.practice} <ArrowRight className="size-4" />
            </Link>
          )
        }
      >
        {open && (
          <div className="flex flex-col gap-5 p-4 sm:p-5" data-topic-detail>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <LevelMark level={levelOf(open)} lang={lang} />
              <span className="font-semibold tabular-nums">{pct(open.pct)}</span>
              <span className="text-muted-foreground">{T.answers.replace("{n}", num(open.answered))}</span>
              {open.avgSec > 0 && <span className="text-muted-foreground">{T.perQ.replace("{n}", num(open.avgSec))}</span>}
            </div>
            {detail === null ? (
              <Loader2 className="mx-auto my-8 size-6 animate-spin text-muted-foreground" />
            ) : detail === "failed" ? (
              <div role="alert" className="flex flex-col items-start gap-2 text-sm">
                {T.topic.failed}
                <button type="button" onClick={() => void load(open)} className="min-h-11 rounded-full bg-muted px-4 font-semibold">
                  {T.topic.retry}
                </button>
              </div>
            ) : detail.slips.length === 0 ? (
              <p className="text-sm">{T.topic.clean}</p>
            ) : (
              <>
                <div>
                  <h3 className="text-sm font-semibold">{T.topic.slips}</h3>
                  <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                    {detail.slips.map((s) => (
                      <li key={s.kind} className="rounded-full bg-muted px-3 py-1.5">
                        {T.slip[s.kind]} <span className="font-semibold tabular-nums">{num(s.n)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{T.topic.types}</h3>
                  <ul className="mt-1 text-sm">
                    {detail.types.filter((x) => x.wrong > 0).map((x) => (
                      <li key={x.type} className="flex justify-between gap-3 py-1">
                        <span className="min-w-0 truncate">{types[x.type] ?? x.type}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{T.topic.typeLine.replace("{n}", num(x.n)).replace("{w}", num(x.wrong))}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{T.topic.questions}</h3>
                  <ul className="mt-1 flex flex-col divide-y divide-border">
                    {detail.questions.map((q) => (
                      <li key={q.id}>
                        {sample ? (
                          <p className="py-2.5 text-sm">{q.stem}</p>
                        ) : (
                          <Link href={href(lang, `/exams/attempt/${q.attemptId}`)} className="flex min-h-11 items-center gap-3 py-2.5 text-sm hover:opacity-80">
                            <span className="line-clamp-2 min-w-0 flex-1 break-words">{q.stem}</span>
                            <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setOpen(null);
                openSathi({ question: T.topic.askText.replace("{topic}", topicName(open)), draft: true });
              }}
              className="min-h-11 self-start rounded-full bg-muted px-4 text-sm font-semibold hover:bg-border/70"
            >
              {T.topic.ask}
            </button>
          </div>
        )}
      </Overlay>
    </section>
  );
}
