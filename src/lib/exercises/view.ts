import type { AnyView, ChildData, ChildView, DataOf, Kind, ViewOf } from "./model";

/* Deterministic shuffles: the same seed gives the same order on the server and in the browser. */

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], rand: () => number, avoidSame = false): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  // For ordering tasks the shuffled list must not already be the answer.
  if (avoidSame && a.length > 1 && a.every((x, i) => x === items[i])) a.push(a.shift()!);
  return a;
}

type Opts = { shuffle: boolean; seed: string };

function viewOf<K extends Kind>(kind: K, data: DataOf[K], o: Opts): ViewOf[K] {
  const rand = rng(hashSeed(o.seed));
  const mix = <T,>(xs: readonly T[], avoidSame = false) => (o.shuffle || avoidSame ? shuffled(xs, rand, avoidSame) : [...xs]);
  const d = data as DataOf[Kind];
  switch (kind) {
    case "choice": {
      const c = d as DataOf["choice"];
      return { question: c.question, multiple: c.multiple, options: mix(c.options).map(({ id, text }) => ({ id, text })) } as ViewOf[K];
    }
    case "true_false":
      return { statement: (d as DataOf["true_false"]).statement } as ViewOf[K];
    case "blanks": {
      const b = d as DataOf["blanks"];
      const choices: Record<string, string[]> = {};
      for (const x of b.blanks) if (x.distractors.length) choices[x.id] = shuffled([x.accepted[0], ...x.distractors], rand);
      return { segments: b.segments, choices } as ViewOf[K];
    }
    case "drag_words": {
      const w = d as DataOf["drag_words"];
      return { segments: w.segments, bank: shuffled([...w.blanks.map((b) => b.answer), ...w.extras], rand) } as ViewOf[K];
    }
    case "mark_words": {
      const m = d as DataOf["mark_words"];
      return { prompt: m.prompt, tokens: m.tokens.map(({ id, text }) => ({ id, text })) } as ViewOf[K];
    }
    case "matching": {
      const m = d as DataOf["matching"];
      return {
        prompt: m.prompt,
        lefts: mix(m.pairs).map((p) => ({ id: p.id, text: p.left })),
        rights: shuffled([...new Set([...m.pairs.map((p) => p.right), ...m.extras])], rand),
      } as ViewOf[K];
    }
    case "ordering": {
      const x = d as DataOf["ordering"];
      return { prompt: x.prompt, items: mix(x.items, true) } as ViewOf[K];
    }
    case "grouping": {
      const g = d as DataOf["grouping"];
      return { prompt: g.prompt, groups: g.groups.map((x) => x.name), items: shuffled(g.groups.flatMap((x) => x.items), rand) } as ViewOf[K];
    }
    case "short_answer":
      return { question: (d as DataOf["short_answer"]).question } as ViewOf[K];
    case "numeric": {
      const n = d as DataOf["numeric"];
      return { question: n.question, units: n.units } as ViewOf[K];
    }
    case "summary": {
      const s = d as DataOf["summary"];
      return { prompt: s.prompt, steps: s.steps.map((st) => shuffled([st.correct, ...st.wrong], rand)) } as ViewOf[K];
    }
    case "flashcards": {
      const f = d as DataOf["flashcards"];
      return { cards: mix(f.cards) } as ViewOf[K];
    }
    case "memory": {
      const m = d as DataOf["memory"];
      const cards = m.pairs.flatMap((p, i) => [
        { id: `m${i}a`, text: p.a, pair: i },
        { id: `m${i}b`, text: p.b, pair: i },
      ]);
      return { cards: shuffled(cards, rand) } as ViewOf[K];
    }
    case "write_compare": {
      const w = d as DataOf["write_compare"];
      return { prompt: w.prompt, keywordCount: w.keywords.length } as ViewOf[K];
    }
    case "set": {
      const s = d as DataOf["set"];
      return { items: s.items.map((it, i) => childView(it, { ...o, seed: `${o.seed}:${i}` })) } as ViewOf[K];
    }
    case "video": {
      const v = d as DataOf["video"];
      return { youtube: v.youtube, at: v.at, items: v.items.map((it, i) => childView(it, { ...o, seed: `${o.seed}:${i}` })) } as ViewOf[K];
    }
    case "timeline":
      return d as ViewOf[K];
    case "hotspot": {
      const h = d as DataOf["hotspot"];
      return { image: h.image, question: h.question } as ViewOf[K];
    }
    case "labelling": {
      const l = d as DataOf["labelling"];
      return {
        image: l.image,
        prompt: l.prompt,
        points: l.points.map(({ id, x, y }) => ({ id, x, y })),
        labels: shuffled([...new Set([...l.points.map((p) => p.label), ...l.extras])], rand),
      } as ViewOf[K];
    }
  }
  throw new Error(`unknown kind ${kind}`);
}

function childView(c: ChildData, o: Opts): ChildView {
  return { kind: c.kind, view: viewOf(c.kind, c.data as never, o) } as ChildView;
}

export function toView<K extends Kind>(kind: K, data: DataOf[K], o: Opts): ViewOf[K] {
  return viewOf(kind, data, o);
}

export type { AnyView };
