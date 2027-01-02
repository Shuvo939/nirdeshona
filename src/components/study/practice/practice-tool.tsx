"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";

import { keepPracticeSet, removePracticeSet, reviseMissed, usedPracticeSet } from "@/app/actions/practice";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { PracticeRunner, type PracticeQ } from "@/components/exam/practice-runner";
import { BadgeCheck, BookmarkPlus, Check, ChevronDown, Coins, FileText, GraduationCap, Lightbulb, Loader2, Play, RotateCcw, Sparkles, Target, TrendingDown, Zap } from "@/components/icons";
import Link from "@/components/ui/link";
import { useDraft } from "@/lib/browser/draft";
import { countIn, isLong, presets, rowsFor, tally, EMPTY_SETUP, type BankRow, type PresetKey } from "@/lib/exam/builder";
import { COUNT_MAX, COUNT_MIN, CUSTOM_DIFFICULTIES, CUSTOM_SOURCES, CUSTOM_TYPES, TOTAL_MAX, type PracticeSetup } from "@/lib/exam/custom-input";
import { defaultLevelId, splitByGroup, type MinePick } from "@/lib/exam/quiz-defaults";
import type { PracticeSet } from "@/lib/exam/saved";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { practiceText } from "@/lib/i18n/practice";
import { cn, href } from "@/lib/utils";

import { MySets, setLine } from "./my-sets";

const SIZES = [5, 10, 20, 30, 50];
const PACES = [30, 45, 60, 90, 120, 0];
const WRITTEN = [0, 1, 2, 3, 5];
const CHAPTERS_SHOWN = 8;
const ICONS: Record<PresetKey, typeof Zap> = { weak: TrendingDown, mistakes: RotateCcw, unseen: Sparkles, board: BadgeCheck, quick: Zap, exam: Target };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)));
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

export type PracticeCredits = { left: number; perAnswer: number };

/**
 * Own practice on one screen: one-tap sets, then subject, chapter, which questions, type, difficulty,
 * number, time and written questions with a live count of what the bank has. Two ways: to learn (each
 * answer checked at once, nothing kept) or like an exam (an attempt, kept in results).
 */
export function PracticeTool({
  rows,
  lang,
  userId,
  t,
  q,
  initial,
  mine,
  weak,
  credits,
  sets: firstSets,
}: {
  rows: BankRow[];
  lang: Locale;
  /** Null: a guest, who can look and count but logs in to start. */
  userId: string | null;
  t: Dict["exams"];
  q: Dict["quiz"];
  /** From a link: ?subject=&chapter=&source=&set=&like= */
  initial?: { subject?: string; chapter?: string; source?: "board"; set?: string; /** A question to find more like. */ like?: string };
  mine: MinePick | null;
  /** Chapters the coach found weak. */
  weak: string[];
  credits: PracticeCredits | null;
  sets: PracticeSet[];
}) {
  const T = practiceText(lang);
  const router = useRouter();
  const n = (v: number) => formatNumber(v, lang);
  const put = (s: string, v: Record<string, number>) => Object.entries(v).reduce((x, [k, y]) => x.replace(`{${k}}`, n(y)), s);

  const levels = useMemo(() => {
    const m = new Map<string, { id: string; slug: string; name: string; n: number }>();
    for (const r of rows) m.set(r.levelId, { id: r.levelId, slug: r.levelSlug, name: r.levelName, n: (m.get(r.levelId)?.n ?? 0) + r.n });
    return [...m.values()];
  }, [rows]);
  const mineLevel = useMemo(() => defaultLevelId(rows, mine) ?? null, [rows, mine]);
  const empty = useMemo<PracticeSetup>(() => ({ ...EMPTY_SETUP, levelId: mineLevel ?? [...levels].sort((a, b) => b.n - a.n)[0]?.id ?? null }), [mineLevel, levels]);
  const start0 = useMemo<PracticeSetup | null>(() => {
    const set = initial?.set ? firstSets.find((s) => s.id === initial.set) : undefined;
    if (set) return set.setup;
    const row = initial?.subject ? rows.find((r) => r.subjectId === initial.subject && (!initial.chapter || r.chapterId === initial.chapter)) : undefined;
    if (!row && !initial?.source) return null;
    return { ...empty, levelId: row?.levelId ?? empty.levelId, subjectIds: row ? [row.subjectId] : [], chapterIds: row?.chapterId && initial?.chapter ? [row.chapterId] : [], source: initial?.source ?? "all" };
  }, [initial, firstSets, rows, empty]);

  // The choice survives a reload and logging in (kept on this device).
  const { value: s, change, reset } = useDraft<PracticeSetup>("practice", userId, empty, start0);
  const [sets, setSets] = useState(firstSets);
  const last = sets.find((x) => !x.name);
  const [all, setAll] = useState(false);
  const [allChapters, setAllChapters] = useState(false);
  const [ownCount, setOwnCount] = useState<string | null>(null);
  const [ownMinutes, setOwnMinutes] = useState<string | null>(null);
  const [run, setRun] = useState<{ n: number; setup: PracticeSetup; questions: PracticeQ[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [naming, setNaming] = useState<string | null>(null);

  const levelId = s.levelId && levels.some((l) => l.id === s.levelId) ? s.levelId : s.levelId ? empty.levelId : null;
  const inLevel = rows.filter((r) => !levelId || r.levelId === levelId);
  const subjectList = (() => {
    const m = new Map<string, { id: string; slug: string; name: string; n: number }>();
    for (const r of inLevel) {
      const cur = m.get(r.subjectId) ?? { id: r.subjectId, slug: r.subjectSlug, name: r.subjectName, n: 0 };
      if (!isLong(r)) cur.n += countIn(r, s.source);
      m.set(r.subjectId, cur);
    }
    return [...m.values()];
  })();
  // On the member's own class only the subjects they take are shown; the others sit behind one chip.
  const grouped = levelId === mineLevel ? splitByGroup(subjectList, mine?.group, levels.find((l) => l.id === levelId)?.slug, mine?.subjects) : { mine: subjectList, other: [] };
  const own = grouped.other.length ? grouped.mine.map((x) => x.id).slice(0, 40) : [];
  // "All subjects" means the ones shown, so another group's questions never slip in.
  const picked = s.subjectIds.length ? s.subjectIds : all ? [] : own;
  const everything = !s.subjectIds.length || (!!own.length && same(s.subjectIds, own));
  const setup: PracticeSetup = { ...s, levelId, subjectIds: picked, written: s.mode === "exam" ? s.written : 0 };
  const sum = tally(rows, setup);
  const shownSubjects = all ? [...grouped.mine, ...grouped.other] : [...grouped.mine, ...grouped.other.filter((x) => s.subjectIds.includes(x.id))];

  const chapterList = (() => {
    if (picked.length !== 1) return [];
    const m = new Map<string, { id: string; name: string; n: number }>();
    for (const r of inLevel) {
      if (r.subjectId !== picked[0] || !r.chapterId) continue;
      const cur = m.get(r.chapterId) ?? { id: r.chapterId, name: r.chapterName ?? "", n: 0 };
      if (!isLong(r)) cur.n += countIn(r, s.source);
      m.set(r.chapterId, cur);
    }
    return [...m.values()];
  })();
  const chapters = allChapters ? chapterList : chapterList.filter((c, i) => i < CHAPTERS_SHOWN || s.chapterIds.includes(c.id));
  const quick = presets(rows, { mode: s.mode, levelId, subjectIds: picked, weak });
  /** How many a filter would leave, the other choices as they are. */
  const left = (over: Partial<PracticeSetup>) => rowsFor(rows, { ...setup, ...over }).reduce((x, r) => x + countIn(r, over.source ?? s.source), 0);

  const say = (e: unknown) => (e === "invalid" ? T.few : e === "max_attempts" ? T.limit : e === "slow_down" ? T.slow : T.failed);

  async function begin(what: PracticeSetup, from: string, like?: string) {
    if (!userId) return openLogin();
    if (busy) return;
    setBusy(from);
    setError(null);
    const learn = what.mode === "learn";
    const res = await fetch(learn ? "/api/exams/practice/draw" : "/api/exams/custom", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...what, locale: lang, like }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.status === 401) {
      setBusy(null);
      return openLogin();
    }
    if (res?.ok && data.attemptId) return router.push(`/${lang}/exams/attempt/${data.attemptId}`);
    setBusy(null);
    if (res?.ok && Array.isArray(data.questions)) {
      setRun((r) => ({ n: (r?.n ?? 0) + 1, setup: what, questions: data.questions }));
      window.scrollTo({ top: 0 });
      return;
    }
    setRun(null); // a failed "new questions" goes back here, where the message is
    setError(say(data.error));
  }

  async function keep() {
    const name = naming?.trim();
    if (!name) return;
    setBusy("keep");
    const r = await keepPracticeSet(name, setup).catch(() => ({ error: "x" }) as { set?: PracticeSet; error?: string });
    setBusy(null);
    if (!r.set) return toast(r.error === "too_many" ? T.sets.tooMany : T.sets.failed);
    const made = r.set;
    setSets((x) => [...x.filter((y) => !y.name), made, ...x.filter((y) => y.name)]);
    setNaming(null);
    toast(T.sets.saved);
  }

  if (run)
    return (
      <div className="mx-auto max-w-3xl">
        <PracticeRunner
          key={run.n}
          questions={run.questions}
          locale={lang}
          t={t}
          q={q}
          onExit={() => setRun(null)}
          onNewSet={() => void begin(run.setup, "again")}
          onMissed={async (ids) => (await reviseMissed(ids).catch(() => ({ n: undefined }))).n ?? null}
        />
      </div>
    );

  if (!rows.length) return <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">{T.empty}</p>;

  const count = (v: number) => <span className="text-xs tabular-nums opacity-65">{n(v)}</span>;
  const short = credits !== null && sum.answers > 0 && credits.left < sum.answers * credits.perAnswer;
  const written = WRITTEN.filter((w) => w === 0 || w <= sum.long);

  const summary = (
    <>
      <p className="font-semibold tabular-nums" data-practice-sum>
        {[sum.asked || !sum.written ? put(T.sum.questions, { n: sum.asked }) : null, sum.written ? put(T.sum.written, { n: sum.written }) : null, sum.timed ? put(T.sum.minutes, { n: sum.minutes }) : T.sum.free].filter(Boolean).join(", ")}
      </p>
      <p className={cn("text-xs", sum.enough ? "text-muted-foreground" : "text-danger")}>{sum.enough ? put(T.sum.bank, { n: sum.quick + (sum.written ? sum.long : 0) }) : T.few}</p>
    </>
  );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-6">
      <div className="flex min-w-0 flex-col gap-4">
        {/* How: the one choice that changes everything below. */}
        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-6">
          <div role="radiogroup" aria-label={T.mode.label} className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
            {(
              [
                ["learn", Lightbulb],
                ["exam", GraduationCap],
              ] as const
            ).map(([m, Icon]) => (
              <button key={m} type="button" role="radio" aria-checked={s.mode === m} data-mode={m} onClick={() => change({ mode: m })} className={cn("flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold transition", s.mode === m ? "bg-card shadow-soft" : "text-muted-foreground")}>
                <Icon className="size-4 shrink-0" /> {T.mode[m]}
              </button>
            ))}
          </div>
          <p className="mt-2 px-1 text-[13px] leading-relaxed text-muted-foreground">{s.mode === "learn" ? T.mode.learnHint : T.mode.examHint}</p>

          <h2 className="mt-5 flex flex-wrap items-baseline gap-x-2 text-base font-semibold">
            {T.quickTitle} <span className="text-xs font-normal text-muted-foreground">{everything ? T.quickText.own : T.quickText.picked}</span>
          </h2>
          {initial?.like && (
            <button type="button" data-like-practice disabled={!!busy} onClick={() => void begin({ ...setup, mode: "learn", types: [], difficulties: [], source: "all", questionIds: undefined, count: 10, written: 0 }, "like", initial.like)} className="mt-2.5 flex min-h-14 w-full items-center gap-2.5 rounded-2xl bg-foreground px-4 py-2.5 text-left text-background transition active:scale-[0.99] disabled:opacity-60">
              {busy === "like" ? <Loader2 className="size-5 shrink-0 animate-spin" /> : <Target className="size-5 shrink-0" />}
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug">{T.like.title}</span>
                <span className="block text-xs leading-snug opacity-75">{T.like.text}</span>
              </span>
            </button>
          )}
          {last && !initial?.like && (
            <button type="button" data-last-practice disabled={!!busy} onClick={() => void begin(last.setup, last.id)} className="mt-2.5 flex min-h-14 w-full items-center gap-2.5 rounded-2xl bg-foreground px-4 py-2.5 text-left text-background transition active:scale-[0.99] disabled:opacity-60">
              {busy === last.id ? <Loader2 className="size-5 shrink-0 animate-spin" /> : <RotateCcw className="size-5 shrink-0" />}
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug">{T.sets.last}</span>
                <span className="block truncate text-xs leading-snug opacity-75 tabular-nums">{setLine(last.setup, rows, lang)}</span>
              </span>
            </button>
          )}
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {quick.map((p) => {
              const Icon = ICONS[p.key];
              const off = p.n < COUNT_MIN;
              return (
                <button key={p.key} type="button" data-preset={p.key} disabled={off || !!busy} onClick={() => void begin(p.setup, p.key)} className="flex min-h-16 items-center gap-2.5 rounded-2xl bg-muted px-3 py-2.5 text-left transition hover:bg-border/70 disabled:opacity-55">
                  {busy === p.key ? <Loader2 className="size-5 shrink-0 animate-spin" /> : <Icon className="size-5 shrink-0" />}
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-snug">{T.presets[p.key]}</span>
                    <span className="block text-xs leading-snug text-muted-foreground tabular-nums">{off ? T.presetNone[p.key] : put(T.nQuestions, { n: p.n })}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-5 rounded-3xl bg-card p-4 shadow-soft sm:p-6" data-builder>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.build}</h2>
            <button type="button" onClick={() => (reset(), setOwnCount(null), setOwnMinutes(null), setAll(false))} className="-mr-2 inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
              <RotateCcw className="size-4" /> {T.reset}
            </button>
          </div>

          {levels.length > 1 && (
            <Pick label={T.level} value={levelId ?? ""} onChange={(v) => (setAll(false), change({ levelId: v, subjectIds: [], chapterIds: [] }))}>
              {[...levels].sort((a, b) => Number(b.id === mineLevel) - Number(a.id === mineLevel)).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                  {l.id === mineLevel ? ` (${q.mineLevel})` : ""}
                </option>
              ))}
            </Pick>
          )}

          <Group label={T.subject}>
            <Chip on={everything} onClick={() => change({ subjectIds: [], chapterIds: [] })}>
              {T.allSubjects}
            </Chip>
            {shownSubjects.map((x) => {
              const on = !everything && s.subjectIds.includes(x.id);
              return (
                <Chip key={x.id} on={on} dim={!x.n} onClick={() => change({ subjectIds: toggle(everything ? [] : s.subjectIds, x.id), chapterIds: [] })}>
                  {x.name} {count(x.n)}
                </Chip>
              );
            })}
            {grouped.other.length > 0 && (
              <button type="button" data-more-subjects onClick={() => setAll((v) => !v)} className="min-h-11 rounded-full px-3 text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">
                {all ? T.fewerSubjects : put(T.moreSubjects, { n: grouped.other.length })}
              </button>
            )}
          </Group>

          {chapterList.length > 0 && (
            <Group label={T.chapter}>
              <Chip on={!s.chapterIds.length} onClick={() => change({ chapterIds: [] })}>
                {T.allChapters}
              </Chip>
              {chapters.map((c) => (
                <Chip key={c.id} on={s.chapterIds.includes(c.id)} dim={!c.n} onClick={() => change({ chapterIds: toggle(s.chapterIds, c.id) })}>
                  {c.name} {count(c.n)}
                </Chip>
              ))}
              {chapterList.length > CHAPTERS_SHOWN && (
                <button type="button" onClick={() => setAllChapters((v) => !v)} className="min-h-11 rounded-full px-3 text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">
                  {allChapters ? T.fewerChapters : put(T.allChaptersN, { n: chapterList.length })}
                </button>
              )}
            </Group>
          )}

          <Group label={T.source}>
            {CUSTOM_SOURCES.map((x) => (
              <Chip key={x} on={s.source === x} dim={!left({ source: x })} onClick={() => change({ source: x })}>
                {q.sources[x]} {count(left({ source: x }))}
              </Chip>
            ))}
          </Group>

          <div className="grid gap-5 sm:grid-cols-2">
            <Group label={T.type}>
              <Chip on={!s.types.length} onClick={() => change({ types: [] })}>
                {T.any}
              </Chip>
              {CUSTOM_TYPES.filter((x) => s.types.includes(x) || left({ types: [x] })).map((x) => (
                <Chip key={x} on={s.types.includes(x)} onClick={() => change({ types: toggle(s.types, x) })}>
                  {q.typeNames[x]} {count(left({ types: [x] }))}
                </Chip>
              ))}
            </Group>
            <Group label={T.difficulty}>
              <Chip on={!s.difficulties.length} onClick={() => change({ difficulties: [] })}>
                {T.any}
              </Chip>
              {CUSTOM_DIFFICULTIES.map((x) => (
                <Chip key={x} on={s.difficulties.includes(x)} dim={!left({ difficulties: [x] })} onClick={() => change({ difficulties: toggle(s.difficulties, x) })}>
                  {q.levels[x]} {count(left({ difficulties: [x] }))}
                </Chip>
              ))}
            </Group>
          </div>

          <div className={cn("grid gap-3", s.mode === "exam" && "sm:grid-cols-2")}>
            <Pick
              label={T.count}
              value={ownCount !== null || !SIZES.includes(s.count) ? "own" : String(s.count)}
              onChange={(v) => (v === "own" ? setOwnCount(String(s.count)) : (setOwnCount(null), change({ count: Number(v) })))}
              extra={
                (ownCount !== null || !SIZES.includes(s.count)) && (
                  <NumberBox label={`${T.count} (${put(T.countHint, { min: COUNT_MIN, max: COUNT_MAX })})`} value={ownCount ?? String(s.count)} onText={setOwnCount} onValue={(v) => change({ count: clamp(v, COUNT_MIN, COUNT_MAX) })} />
                )
              }
            >
              {SIZES.map((x) => (
                <option key={x} value={x}>
                  {put(T.nQuestions, { n: x })}
                </option>
              ))}
              <option value="own">{T.own}</option>
            </Pick>
            {s.mode === "exam" && (
              <Pick
                label={T.time}
                value={s.totalMinutes !== null ? "own" : String(s.secondsPerQuestion)}
                onChange={(v) => (v === "own" ? (setOwnMinutes(String(sum.minutes)), change({ totalMinutes: sum.minutes })) : (setOwnMinutes(null), change({ secondsPerQuestion: Number(v), totalMinutes: null })))}
                extra={s.totalMinutes !== null && <NumberBox label={T.totalLabel} value={ownMinutes ?? String(s.totalMinutes)} onText={setOwnMinutes} onValue={(v) => change({ totalMinutes: clamp(v, 1, TOTAL_MAX) })} />}
              >
                {PACES.map((x) => (
                  <option key={x} value={x}>
                    {x ? put(T.perQ, { n: x }) : T.noTimer}
                  </option>
                ))}
                <option value="own">{T.total}</option>
              </Pick>
            )}
          </div>

          {/* Written questions cost credits, so they are off until asked for, with the most they can cost beside them. */}
          {s.mode === "exam" && sum.long > 0 && (
            <div className="rounded-2xl bg-muted/60 p-4" data-written>
              <p className="flex items-center gap-2 text-sm font-semibold">
                <FileText className="size-4" /> {T.written.title}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{T.written.text}</p>
              <div role="radiogroup" aria-label={T.written.title} className="mt-3 flex flex-wrap gap-2">
                {written.map((w) => (
                  <Chip key={w} radio on={sum.written === w} onClick={() => change({ written: w })}>
                    {w ? put(T.written.n, { n: w }) : T.written.none}
                  </Chip>
                ))}
              </div>
              {sum.written > 0 && credits && (
                <div className="mt-3 text-[13px] leading-relaxed" data-written-cost>
                  <p className="flex items-start gap-2 tabular-nums">
                    <Coins className="mt-0.5 size-4 shrink-0" /> {put(T.written.cost, { n: sum.written, c: sum.answers * credits.perAnswer, left: credits.left })}
                  </p>
                  {short && (
                    <p className="mt-2 text-danger">
                      {T.written.short}{" "}
                      <button type="button" onClick={() => change({ written: 0 })} className="font-semibold underline underline-offset-4">
                        {T.written.drop}
                      </button>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm font-medium">
            {T.shuffle}
            <input type="checkbox" checked={s.shuffleOptions} onChange={(e) => change({ shuffleOptions: e.target.checked })} className="size-5 accent-[var(--primary)]" />
          </label>
        </section>

        <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-10 flex flex-col gap-2.5 rounded-3xl bg-card/95 p-3 shadow-float backdrop-blur sm:p-4 md:bottom-3">
          {error && (
            <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 pl-1">{summary}</div>
            <button type="button" data-start-practice onClick={() => void begin(setup, "build")} disabled={!!busy || !sum.enough} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-50">
              {busy === "build" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} {T.start}
            </button>
          </div>
        </div>
      </div>

      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-16">
        <MySets
          sets={sets.filter((x) => x.name)}
          lang={lang}
          rows={rows}
          busy={busy}
          onStart={(x) => {
            void usedPracticeSet(x.id).catch(() => {});
            void begin(x.setup, x.id);
          }}
          onOpen={(x) => {
            change(x.setup);
            setOwnCount(null);
            setOwnMinutes(null);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onRemove={async (x) => {
            const r = await removePracticeSet(x.id).catch(() => ({ error: "x" }));
            if ("error" in r && r.error) return toast(T.sets.failed);
            setSets((y) => y.filter((z) => z.id !== x.id));
            toast(T.sets.removed);
          }}
        >
          {naming === null ? (
            <button type="button" data-keep-set onClick={() => (userId ? setNaming("") : openLogin())} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-border/70">
              <BookmarkPlus className="size-4" /> {T.sets.keep}
            </button>
          ) : (
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void keep();
              }}
            >
              <p className="text-xs text-muted-foreground tabular-nums">{[put(T.sum.questions, { n: sum.asked }), sum.written ? put(T.sum.written, { n: sum.written }) : null, T.mode[s.mode]].filter(Boolean).join(", ")}</p>
              <div className="flex gap-2">
                <input autoFocus value={naming} onChange={(e) => setNaming(e.target.value)} maxLength={60} placeholder={T.sets.namePh} aria-label={T.sets.name} className="h-11 min-w-0 flex-1 rounded-2xl bg-muted px-3.5 text-[15px] outline-none focus:ring-2 focus:ring-foreground/15" />
                <button disabled={!naming.trim() || busy === "keep"} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-50">
                  {busy === "keep" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {T.sets.save}
                </button>
              </div>
            </form>
          )}
        </MySets>
        {mineLevel && (
          <p className="px-2 text-xs leading-relaxed text-muted-foreground">
            {q.forYou}{" "}
            <Link href={href(lang, "/welcome")} className="font-semibold text-foreground underline underline-offset-2">
              {q.changeClass}
            </Link>
          </p>
        )}
      </aside>
    </div>
  );
}

function Chip({ on, dim, radio, onClick, children }: { on: boolean; dim?: boolean; radio?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" role={radio ? "radio" : undefined} aria-checked={radio ? on : undefined} aria-pressed={radio ? undefined : on} onClick={onClick} className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-1.5 text-left text-sm font-medium leading-snug transition", on ? "bg-foreground text-background" : "bg-muted hover:bg-border/70", dim && !on && "opacity-50")}>
      {on && <Check className="size-3.5 shrink-0" />}
      <span>{children}</span>
    </button>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Pick({ label, value, onChange, extra, children }: { label: string; value: string; onChange: (v: string) => void; extra?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-2 text-sm font-semibold">
        {label}
        <span className="relative">
          <select value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-full appearance-none rounded-2xl bg-muted pl-4 pr-10 text-[15px] font-medium outline-none focus:ring-2 focus:ring-foreground/15">
            {children}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2" />
        </span>
      </label>
      {extra}
    </div>
  );
}

function NumberBox({ label, value, onText, onValue }: { label: string; value: string; onText: (v: string) => void; onValue: (v: number) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-[13px] text-muted-foreground">
      {label}
      <input
        inputMode="numeric"
        value={value}
        onChange={(e) => {
          const v = e.target.value.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/\D/g, "").slice(0, 3);
          onText(v);
          if (Number(v) > 0) onValue(Number(v));
        }}
        className="h-11 w-24 rounded-2xl bg-muted text-center text-base font-semibold text-foreground tabular-nums outline-none focus:ring-2 focus:ring-foreground/15"
      />
    </label>
  );
}
