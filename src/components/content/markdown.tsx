import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown, { defaultUrlTransform, type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

import { CodeBlock } from "@/components/content/code-block";
import { MathTex } from "@/components/content/math";
import { GapBank, GapSlot } from "@/components/exam/gaps";
import { QuizBlock, type QuizLabels } from "@/components/exam/quiz-block";
import { ExerciseEmbed } from "@/components/exercises/embed";
import type { ExerciseLabels } from "@/components/exercises/types";
import { colorClass, parseColorHref } from "@/lib/content/colors";
import { remarkGaps } from "@/lib/content/remark-gaps";
import { remarkBr, tidyMarkdown } from "@/lib/content/tidy-md";
import { slugger } from "@/lib/content/toc";
import { isQuoteAddress } from "@/lib/quotes/embed";
import { EMBED_LINE } from "@/lib/exercises/embed";
import type { ExercisePayload, Kind } from "@/lib/exercises/model";
import { QUIZ_LINE, type QuizPayload } from "@/lib/quiz/syntax";
import { publicUrl } from "@/lib/storage/url";

/** Text colours are stored as `[text](color:red)`; keep those hrefs, sanitise every other URL as usual. */
// Tints, and pictures still on the device (blob:, the editor's preview before the form is sent).
const keepTints = (url: string) => (parseColorHref(url) || url.startsWith("blob:") ? url : defaultUrlTransform(url));

function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : isValidElement<{ children?: ReactNode }>(c) ? textOf(c.props.children) : ""))
    .join("");
}

/** The address of the quote a block quote ends with (lib/quotes/embed.ts), if it is one of ours. */
function quoteIn(node: ReactNode): string | null {
  let found: string | null = null;
  for (const c of Children.toArray(node)) {
    if (!isValidElement<{ href?: string; children?: ReactNode }>(c)) continue;
    found = isQuoteAddress(c.props.href) ? c.props.href : (quoteIn(c.props.children) ?? found);
  }
  return found;
}

export type EmbedContext = {
  exercises: Record<string, ExercisePayload>;
  labels: ExerciseLabels;
  kindLabels: Record<Kind, string>;
  locale: "bn" | "en";
  /** `::quiz[exam-slug]` blocks (see RichMarkdown): the quiz, its stems already rendered, and labels. */
  quizzes?: Record<string, { quiz: QuizPayload; stems: Record<string, ReactNode> }>;
  quizLabels?: QuizLabels;
};

/**
 * Safe Markdown (raw HTML is not rendered). Headings get stable ids for the table of contents.
 * A line `::exercise[slug]` becomes an interactive exercise when `embeds` has it (see RichMarkdown).
 * `$$…$$` (and `$…$` with `math`, as in questions, where a dollar sign is rarely money) are maths (typeset in the browser, components/content/math.tsx); `[[1]]` is an answer gap
 * (components/exam/gaps.tsx), printed as "(a) ______" outside an exam.
 */
/** ```c run, ```python run and ```c-run fences can be run by readers; others just get a header and Copy. */
export function codeFence(className: string | undefined, meta: string | null | undefined): { lang?: string; run: boolean } {
  const raw = className?.match(/language-([\w+-]+)/)?.[1]?.toLowerCase();
  const dashed = raw?.endsWith("-run");
  return { lang: dashed ? raw!.slice(0, -4) : raw, run: !!dashed || /(^|\s)run(\s|$)/.test(meta ?? "") };
}

export function Markdown({ children, className, embeds, math = false }: { children: string; className?: string; embeds?: EmbedContext; math?: boolean }) {
  const slug = slugger();
  const heading =
    (Tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6") =>
    // eslint-disable-next-line react/display-name
    ({ children: c }: { children?: ReactNode }) => {
      const id = slug(textOf(c).trim());
      return (
        <Tag id={id}>
          {c}
        </Tag>
      );
    };

  const components: Components & { "nd-gap": (p: { n?: string }) => ReactNode; "nd-bank": () => ReactNode } = {
    "nd-gap": ({ n }) => <GapSlot n={n ?? "1"} />,
    "nd-bank": () => <GapBank />,
    code: ({ className, children: c }) => {
      const tex = textOf(c);
      if (className?.includes("math-display")) return <MathTex tex={tex} display />;
      if (className?.includes("math-inline")) return <MathTex tex={tex} />;
      return <code className={className}>{c}</code>;
    },
    pre: ({ children: c }) => {
      // Display maths arrives as <pre><code class="math-display">: no code box around it.
      if (isValidElement<{ className?: string; node?: { data?: { meta?: string | null } } }>(c)) {
        if (c.props.className?.includes("math-display")) return <>{c}</>;
        const fence = codeFence(c.props.className, c.props.node?.data?.meta);
        return <CodeBlock lang={fence.lang} run={fence.run} code={textOf(c).replace(/\n$/, "")} />;
      }
      return <pre>{c}</pre>;
    },
    blockquote: ({ children: c }) => (quoteIn(c) ? <blockquote className="nd-quote-card">{c}</blockquote> : <blockquote>{c}</blockquote>),
    // Full-width table inside a scroll box: wide tables scroll sideways on phones, narrow ones fill the column.
    table: ({ children: c }) => (
      <div className="nd-table">
        <table>{c}</table>
      </div>
    ),
    p: ({ children: c }) => {
      const line = textOf(c).trim();
      const qm = line.match(QUIZ_LINE);
      if (qm) {
        const q = embeds?.quizzes?.[qm[1]];
        // A quiz that can't be embedded (draft, members only, no MCQ) is left out for readers.
        if (!q || !embeds?.quizLabels) return null;
        return <QuizBlock quiz={q.quiz} stems={q.stems} labels={embeds.quizLabels} fullHref={`/${embeds.locale}/exams/${q.quiz.slug}`} digits={embeds.locale} />;
      }
      const m = line.match(EMBED_LINE);
      if (!m) return <p>{c}</p>;
      const payload = embeds?.exercises[m[1]];
      // An unknown or unpublished exercise is simply left out for readers.
      if (!payload || !embeds) return null;
      return <ExerciseEmbed payload={payload} kindLabel={embeds.kindLabels[payload.kind]} labels={embeds.labels} locale={embeds.locale} />;
    },
    h1: heading("h1"),
    h2: heading("h2"),
    h3: heading("h3"),
    h4: heading("h4"),
    h5: heading("h5"),
    h6: heading("h6"),
    // eslint-disable-next-line @next/next/no-img-element
    img: ({ src, alt }) => <img src={typeof src === "string" ? (publicUrl(src) ?? "") : ""} alt={alt ?? ""} loading="lazy" className="rounded-2xl" />,
    a: ({ href, children: c }) => {
      const tint = parseColorHref(href);
      if (tint) return <span className={colorClass(tint.kind, tint.name)}>{c}</span>;
      const external = !!href && /^https?:\/\//.test(href) && !href.includes("nirdeshona.com");
      return (
        <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
          {c}
        </a>
      );
    },
  };

  return (
    <div className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm, [remarkMath, { singleDollarTextMath: math }], remarkGaps, remarkBr]} components={components} urlTransform={keepTints}>
        {typeof children === "string" ? tidyMarkdown(children) : children}
      </ReactMarkdown>
    </div>
  );
}
