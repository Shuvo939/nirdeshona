"use client";

import dynamic from "next/dynamic";

import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import type { LabId } from "@/lib/ict/types";

import { BenchPlace } from "@/components/course-kit/bench";

/* Each lab is its own chunk, loaded when it is on the page. */
const skeleton = () => <div className="h-72 animate-pulse rounded-3xl bg-card shadow-soft" />;
const Number_ = dynamic(() => import("./labs/number-lab").then((m) => m.NumberLab), { ssr: false, loading: skeleton });
const Arith = dynamic(() => import("./labs/arith-lab").then((m) => m.ArithLab), { ssr: false, loading: skeleton });
const Encoding = dynamic(() => import("./labs/encoding-lab").then((m) => m.EncodingLab), { ssr: false, loading: skeleton });
const Gates = dynamic(() => import("./labs/gates-lab").then((m) => m.GatesLab), { ssr: false, loading: skeleton });
const Circuit = dynamic(() => import("./labs/circuit-lab").then((m) => m.CircuitLab), { ssr: false, loading: skeleton });
const Boolean_ = dynamic(() => import("./labs/boolean-lab").then((m) => m.BooleanLab), { ssr: false, loading: skeleton });
const Network = dynamic(() => import("./labs/network-lab").then((m) => m.NetworkLab), { ssr: false, loading: skeleton });
const Subnet = dynamic(() => import("./labs/small-labs").then((m) => m.SubnetLab), { ssr: false, loading: skeleton });
const Transfer = dynamic(() => import("./labs/small-labs").then((m) => m.TransferLab), { ssr: false, loading: skeleton });
const Cipher = dynamic(() => import("./labs/small-labs").then((m) => m.CipherLab), { ssr: false, loading: skeleton });
const DbDesign = dynamic(() => import("./labs/small-labs").then((m) => m.DbDesignLab), { ssr: false, loading: skeleton });
const Web = dynamic(() => import("./labs/web-lab").then((m) => m.WebLab), { ssr: false, loading: skeleton });
const Sql = dynamic(() => import("./labs/sql-lab").then((m) => m.SqlLab), { ssr: false, loading: skeleton });
const Trace = dynamic(() => import("./labs/trace-lab").then((m) => m.TraceLab), { ssr: false, loading: skeleton });
const Flow = dynamic(() => import("./labs/flowchart-lab").then((m) => m.FlowchartLab), { ssr: false, loading: skeleton });
const Article = dynamic(() => import("@/components/eng2/article-lab").then((m) => m.ArticleLab), { ssr: false, loading: skeleton });
const Preposition = dynamic(() => import("@/components/eng2/preposition-lab").then((m) => m.PrepositionLab), { ssr: false, loading: skeleton });
const Change = dynamic(() => import("@/components/eng2/change-lab").then((m) => m.ChangeLab), { ssr: false, loading: skeleton });
const Marks = dynamic(() => import("@/components/eng2/marks-lab").then((m) => m.MarksLab), { ssr: false, loading: skeleton });
const Vocab = dynamic(() => import("@/components/eng2/vocab-lab").then((m) => m.VocabLab), { ssr: false, loading: skeleton });
const Words = dynamic(() => import("@/components/eng2/words-lab").then((m) => m.WordsLab), { ssr: false, loading: skeleton });
const Connector = dynamic(() => import("@/components/eng2/connector-lab").then((m) => m.ConnectorLab), { ssr: false, loading: skeleton });
const Modifier = dynamic(() => import("@/components/eng2/modifier-lab").then((m) => m.ModifierLab), { ssr: false, loading: skeleton });
const Link = dynamic(() => import("@/components/eng2/link-lab").then((m) => m.LinkLab), { ssr: false, loading: skeleton });
const Narration = dynamic(() => import("@/components/eng2/narration-lab").then((m) => m.NarrationLab), { ssr: false, loading: skeleton });
const Sentence = dynamic(() => import("@/components/eng2/sentence-lab").then((m) => m.SentenceLab), { ssr: false, loading: skeleton });
const Tense = dynamic(() => import("@/components/eng2/tense-lab").then((m) => m.TenseLab), { ssr: false, loading: skeleton });
const Shorten = dynamic(() => import("@/components/eng1/shorten-lab").then((m) => m.ShortenLab), { ssr: false, loading: skeleton });
const FlowChart = dynamic(() => import("@/components/eng1/flow-lab").then((m) => m.FlowLab), { ssr: false, loading: skeleton });
const Gap = dynamic(() => import("@/components/eng1/gap-lab").then((m) => m.GapLab), { ssr: false, loading: skeleton });
const Graph = dynamic(() => import("@/components/eng1/graph-lab").then((m) => m.GraphLab), { ssr: false, loading: skeleton });
const Plot = dynamic(() => import("@/components/eng1/plot-lab").then((m) => m.PlotLab), { ssr: false, loading: skeleton });
const BookWords = dynamic(() => import("@/components/eng1/book-words").then((m) => m.BookWords), { ssr: false, loading: skeleton });
const Order = dynamic(() => import("@/components/eng1/order-lab").then((m) => m.OrderLab), { ssr: false, loading: skeleton });
const Verb = dynamic(() => import("@/components/eng2/verb-lab").then((m) => m.VerbLab), { ssr: false, loading: skeleton });
const Runner = dynamic(() => import("./code-runner").then((m) => m.CodeRunner), { ssr: false, loading: skeleton });

export const C_STARTER = '#include <stdio.h>\n\nint main() {\n    int n;\n    printf("একটি সংখ্যা দাও: ");\n    scanf("%d", &n);\n    printf("\\nতুমি দিয়েছ %d, এর বর্গ %d\\n", n, n * n);\n    return 0;\n}\n';
export const PY_STARTER = 'n = int(input("একটি সংখ্যা দাও: "))\nprint()\nprint("তুমি দিয়েছ", n, "— এর বর্গ", n * n)\n';

type LabProps = { id: LabId; props?: Record<string, unknown>; locale: Locale; L: IctLabels; lesson?: string };

/** Any lab by its id, preset with the lesson's props. On its own page (no lesson) the guided experiments start open. */
export function Lab(props: LabProps) {
  return (
    <BenchPlace.Provider value={!props.lesson}>
      <LabById {...props} />
    </BenchPlace.Provider>
  );
}

function LabById({ id, props = {}, locale, L, lesson }: LabProps) {
  const p = props as Record<string, never>;
  switch (id) {
    case "number":
      return <Number_ {...p} />;
    case "arith":
      return <Arith />;
    case "encoding":
      return <Encoding {...p} />;
    case "gates":
      return <Gates {...p} />;
    case "circuit":
      return <Circuit {...p} locale={locale} />;
    case "boolean":
      return <Boolean_ {...p} />;
    case "network":
      return <Network {...p} />;
    case "subnet":
      return <Subnet />;
    case "transfer":
      return <Transfer />;
    case "cipher":
      return <Cipher />;
    case "dbdesign":
      return <DbDesign />;
    case "web":
      return <Web {...p} locale={locale} L={L} />;
    case "sql":
      return <Sql {...p} locale={locale} L={L} lesson={lesson} />;
    case "trace":
      return <Trace {...p} L={L} />;
    case "flowchart":
      return <Flow {...p} />;
    case "article":
      return <Article {...p} />;
    case "preposition":
      return <Preposition {...p} />;
    case "change":
      return <Change {...p} />;
    case "marks":
      return <Marks {...props} />;
    case "vocab":
      return <Vocab {...p} />;
    case "words":
      return <Words />;
    case "connector":
      return <Connector {...p} />;
    case "modifier":
      return <Modifier {...p} />;
    case "link":
      return <Link {...p} />;
    case "narration":
      return <Narration {...p} />;
    case "sentence":
      return <Sentence {...p} />;
    case "tense":
      return <Tense {...p} />;
    case "shorten":
      return <Shorten {...p} />;
    case "flow":
      return <FlowChart {...p} />;
    case "gap":
      return <Gap {...p} />;
    case "graph":
      return <Graph {...p} />;
    case "plot":
      return <Plot {...p} />;
    case "bookwords":
      return <BookWords {...p} />;
    case "order":
      return <Order {...p} />;
    case "verb":
      return <Verb {...p} />;
    case "c":
      return <Runner locale={locale} L={L} lang="c" initial={(p.code as string) ?? C_STARTER} initialInput={(p.input as string) ?? "7"} lesson={lesson} storageKey="nd.ict.lab.c" minHeight={260} />;
    case "python":
      return <Runner locale={locale} L={L} lang="python" initial={(p.code as string) ?? PY_STARTER} initialInput={(p.input as string) ?? "7"} lesson={lesson} storageKey="nd.ict.lab.py" minHeight={240} />;
  }
}

/** A lesson's runnable example. */
export function LessonCode({ lang, code, input, caption, locale, L, lesson, storageKey }: { lang: "c" | "python"; code: string; input?: string; caption?: string; locale: Locale; L: IctLabels; lesson?: string; storageKey?: string }) {
  return <Runner locale={locale} L={L} lang={lang} initial={code} initialInput={input ?? ""} caption={caption} lesson={lesson} storageKey={storageKey} />;
}
