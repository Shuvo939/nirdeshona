import { normalizeText, parseNumber } from "@/lib/grading/normalize";

import type { ChildData, DataOf, Kind, ResponseOf, Result, Settings } from "./model";

/*
 * Rule-based checking for every exercise kind. Runs in the browser for practice blocks and
 * on the server for assessed ones — the same code, so both always agree.
 */

type Opts = Pick<Settings, "caseSensitive" | "typoTolerance">;

export function sameText(answer: string, accepted: string, o: Opts): boolean {
  const n = { caseSensitive: o.caseSensitive, ignorePunctuation: true };
  const a = normalizeText(answer, n);
  const b = normalizeText(accepted, n);
  if (!a) return false;
  if (a === b) return true;
  return o.typoTolerance && [...b].length >= 5 && withinOneEdit(a, b);
}

/** True when a and b differ by at most one inserted, deleted or changed letter (code points, so Bangla works). */
function withinOneEdit(a: string, b: string) {
  const A = [...a];
  const B = [...b];
  if (Math.abs(A.length - B.length) > 1) return false;
  const [s, l] = A.length <= B.length ? [A, B] : [B, A];
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < s.length && j < l.length) {
    if (s[i] === l[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (s.length === l.length) i++;
    j++;
  }
  return edits + (l.length - j) <= 1;
}

const done = (score: number, max: number, marks: Record<string, boolean>, solution?: unknown, tips?: string[]): Result => ({
  score: Math.round(score * 100) / 100,
  max,
  correct: max > 0 && score >= max - 1e-9,
  marks,
  solution,
  ...(tips?.length ? { tips } : {}),
});

function checkOne<K extends Kind>(kind: K, data: DataOf[K], response: ResponseOf[K] | null | undefined, o: Opts): Result {
  const d = data as DataOf[Kind];
  const r = (response ?? {}) as Partial<ResponseOf[Kind]>;
  switch (kind) {
    case "choice": {
      const c = d as DataOf["choice"];
      const chosen = new Set(((r as ResponseOf["choice"]).ids ?? []).filter((id) => c.options.some((x) => x.id === id)));
      const marks: Record<string, boolean> = {};
      for (const id of chosen) marks[id] = !!c.options.find((x) => x.id === id)?.correct;
      const right = c.options.filter((x) => x.correct);
      const tips = c.options.filter((x) => chosen.has(x.id) && x.tip).map((x) => x.tip!);
      let score: number;
      if (!c.multiple) score = chosen.size === 1 && marks[[...chosen][0]] ? 1 : 0;
      else {
        const good = [...chosen].filter((id) => marks[id]).length;
        score = Math.max(0, good - (chosen.size - good)) / right.length;
      }
      return done(score, 1, marks, right.map((x) => x.id), tips);
    }
    case "true_false": {
      const t = d as DataOf["true_false"];
      const v = (r as ResponseOf["true_false"]).value;
      const ok = v === t.answer;
      return done(ok ? 1 : 0, 1, v === null || v === undefined ? {} : { [String(v)]: ok }, t.answer);
    }
    case "blanks": {
      const b = d as DataOf["blanks"];
      const values = (r as ResponseOf["blanks"]).values ?? {};
      const marks: Record<string, boolean> = {};
      for (const x of b.blanks) marks[x.id] = x.accepted.some((acc) => sameText(values[x.id] ?? "", acc, x.distractors.length ? { ...o, typoTolerance: false } : o));
      const solution = Object.fromEntries(b.blanks.map((x) => [x.id, x.accepted[0]]));
      return done(Object.values(marks).filter(Boolean).length, b.blanks.length, marks, solution);
    }
    case "drag_words": {
      const w = d as DataOf["drag_words"];
      const values = (r as ResponseOf["drag_words"]).values ?? {};
      const marks: Record<string, boolean> = {};
      for (const x of w.blanks) marks[x.id] = !!values[x.id] && sameText(values[x.id], x.answer, { caseSensitive: true, typoTolerance: false });
      return done(Object.values(marks).filter(Boolean).length, w.blanks.length, marks, Object.fromEntries(w.blanks.map((x) => [x.id, x.answer])));
    }
    case "mark_words": {
      const m = d as DataOf["mark_words"];
      const chosen = new Set((r as ResponseOf["mark_words"]).ids ?? []);
      const marks: Record<string, boolean> = {};
      let good = 0;
      let bad = 0;
      for (const t of m.tokens) {
        if (!chosen.has(t.id)) continue;
        marks[t.id] = t.correct;
        if (t.correct) good++;
        else bad++;
      }
      const right = m.tokens.filter((t) => t.correct);
      return done(Math.max(0, good - bad), right.length, marks, right.map((t) => t.id));
    }
    case "matching": {
      const m = d as DataOf["matching"];
      const pairs = (r as ResponseOf["matching"]).pairs ?? {};
      const marks: Record<string, boolean> = {};
      for (const p of m.pairs) if (pairs[p.id]) marks[p.id] = pairs[p.id] === p.right;
      return done(Object.values(marks).filter(Boolean).length, m.pairs.length, marks, Object.fromEntries(m.pairs.map((p) => [p.id, p.right])));
    }
    case "ordering": {
      const x = d as DataOf["ordering"];
      const order = (r as ResponseOf["ordering"]).order ?? [];
      const marks: Record<string, boolean> = {};
      order.forEach((item, i) => (marks[item] = x.items[i] === item));
      return done(Object.values(marks).filter(Boolean).length, x.items.length, marks, x.items);
    }
    case "grouping": {
      const g = d as DataOf["grouping"];
      const placement = (r as ResponseOf["grouping"]).placement ?? {};
      const marks: Record<string, boolean> = {};
      const solution: Record<string, number> = {};
      g.groups.forEach((grp, gi) =>
        grp.items.forEach((item) => {
          solution[item] = gi;
          if (placement[item] !== undefined) marks[item] = placement[item] === gi;
        }),
      );
      return done(Object.values(marks).filter(Boolean).length, Object.keys(solution).length, marks, solution);
    }
    case "short_answer": {
      const s = d as DataOf["short_answer"];
      const text = (r as ResponseOf["short_answer"]).text ?? "";
      const ok = s.accepted.some((a) => sameText(text, a, o));
      return done(ok ? 1 : 0, 1, text.trim() ? { answer: ok } : {}, s.accepted[0]);
    }
    case "numeric": {
      const n = d as DataOf["numeric"];
      const raw = ((r as ResponseOf["numeric"]).text ?? "").trim();
      let ok = false;
      const m = raw.match(/^([-+০-৯0-9.,/\s]+?)\s*([^\d০-৯.,\s/-].*)?$/u);
      if (m) {
        const value = parseNumber(m[1].replace(/\s+/g, ""));
        const unit = (m[2] ?? "").trim();
        const unitOk = !unit || n.units.length === 0 || n.units.some((u) => sameText(unit, u, { caseSensitive: false, typoTolerance: false }));
        ok = value !== null && unitOk && Math.abs(value - n.value) <= n.tolerance + 1e-9;
      }
      const unit = n.units[0] ? ` ${n.units[0]}` : "";
      return done(ok ? 1 : 0, 1, raw ? { answer: ok } : {}, `${n.value}${n.tolerance ? ` ± ${n.tolerance}` : ""}${unit}`);
    }
    case "summary": {
      const s = d as DataOf["summary"];
      const first = (r as ResponseOf["summary"]).firstTry ?? [];
      const marks = Object.fromEntries(s.steps.map((_, i) => [String(i), !!first[i]]));
      return done(first.filter(Boolean).length, s.steps.length, marks, s.steps.map((x) => x.correct));
    }
    case "flashcards": {
      const f = d as DataOf["flashcards"];
      const known = Math.min(f.cards.length, Math.max(0, (r as ResponseOf["flashcards"]).known ?? 0));
      return done(known, f.cards.length, {});
    }
    case "memory": {
      const m = d as DataOf["memory"];
      const moves = Math.max(m.pairs.length, (r as ResponseOf["memory"]).moves ?? m.pairs.length);
      // Perfect play = one move per pair; every wasted move costs a little.
      return done(Math.max(1, m.pairs.length - Math.floor((moves - m.pairs.length) / 2)), m.pairs.length, {});
    }
    case "write_compare": {
      const w = d as DataOf["write_compare"];
      const text = normalizeText((r as ResponseOf["write_compare"]).text ?? "");
      const marks = Object.fromEntries(w.keywords.map((k) => [k, text.includes(normalizeText(k))]));
      const found = Object.values(marks).filter(Boolean).length;
      return done(found, Math.max(1, w.keywords.length), marks, { model: w.model, keywords: w.keywords });
    }
    case "set": {
      const s = d as DataOf["set"];
      const answers = (r as ResponseOf["set"]).answers ?? [];
      const items = s.items.map((it: ChildData, i: number) => checkOne(it.kind, it.data as never, (answers[i] ?? null) as never, o));
      const marks = Object.fromEntries(items.map((x, i) => [String(i), x.correct]));
      // Every question is worth one point, whatever its own size.
      const score = items.reduce((t, x) => t + (x.max ? x.score / x.max : 0), 0);
      return { ...done(score, items.length, marks), items };
    }
    case "video":
      // Scored exactly like a question set.
      return checkOne("set", { items: (d as DataOf["video"]).items }, r as ResponseOf["set"], o);
    case "timeline":
      return done(1, 1, {});
    case "hotspot": {
      const h = d as DataOf["hotspot"];
      const at = r as ResponseOf["hotspot"];
      const ok = !!at && typeof at.x === "number" && typeof at.y === "number";
      // Right areas win where areas overlap.
      const inside = ok ? h.spots.filter((s) => at.x >= s.x && at.x <= s.x + s.w && at.y >= s.y && at.y <= s.y + s.h) : [];
      const hit = inside.find((s) => s.correct) ?? inside[0];
      const right = !!hit?.correct;
      const solution = h.spots.filter((s) => s.correct).map(({ x, y, w, h: hh, label }) => ({ x, y, w, h: hh, label }));
      return done(right ? 1 : 0, 1, ok ? { answer: right } : {}, solution, hit?.tip ? [hit.tip] : undefined);
    }
    case "labelling": {
      const l = d as DataOf["labelling"];
      const values = (r as ResponseOf["labelling"]).values ?? {};
      const marks: Record<string, boolean> = {};
      for (const p of l.points) if (values[p.id]) marks[p.id] = values[p.id] === p.label;
      const score = Object.values(marks).filter(Boolean).length;
      return done(score, l.points.length, marks, Object.fromEntries(l.points.map((p) => [p.id, p.label])));
    }
  }
  throw new Error(`unknown kind ${kind}`);
}

export function check<K extends Kind>(kind: K, data: DataOf[K], response: ResponseOf[K] | null | undefined, o: Opts): Result {
  return checkOne(kind, data, response, o);
}

export function percent(r: Pick<Result, "score" | "max">): number {
  return r.max > 0 ? Math.round((r.score / r.max) * 100) : 0;
}
