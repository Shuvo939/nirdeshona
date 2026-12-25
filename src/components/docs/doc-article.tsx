import {
  AlertTriangle,
  Info,
  Lightbulb,
  OctagonAlert,
  type LucideIcon,
} from "@/components/icons";
import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import Link from "@/components/ui/link";
import type { DocHeading } from "@/lib/docs/types";
import { localiseLinks } from "@/lib/help/agent-core";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { CodeBlock } from "./code-block";

type MdNode = {
  type: string;
  depth?: number;
  value?: string;
  children?: MdNode[];
  data?: { hName?: string; hProperties?: Record<string, string> };
};

const CALLOUT: Record<
  string,
  { icon: LucideIcon; box: string; label: { bn: string; en: string } }
> = {
  note: {
    icon: Info,
    box: "border-primary/25 bg-primary/5",
    label: { bn: "জেনে রাখুন", en: "Note" },
  },
  tip: {
    icon: Lightbulb,
    box: "border-success/30 bg-success-soft",
    label: { bn: "পরামর্শ", en: "Tip" },
  },
  warning: {
    icon: AlertTriangle,
    box: "border-warning/35 bg-warning-soft",
    label: { bn: "সতর্কতা", en: "Warning" },
  },
  danger: {
    icon: OctagonAlert,
    box: "border-danger/35 bg-danger-soft",
    label: { bn: "বিপদ", en: "Danger" },
  },
};

/**
 * Remark plugin: gives h2/h3 the ids the build computed (same order), and turns
 * `> [!NOTE]` blockquotes into callouts.
 */
function docPlugin(headings: DocHeading[]) {
  return () => (tree: MdNode) => {
    let i = 0;
    const walk = (n: MdNode) => {
      if (n.type === "heading" && (n.depth === 2 || n.depth === 3)) {
        const h = headings[i++];
        if (h) n.data = { ...n.data, hProperties: { id: h.id } };
      }
      if (n.type === "blockquote") {
        const first = n.children?.[0];
        const text =
          first?.type === "paragraph" ? first.children?.[0] : undefined;
        const m =
          text?.type === "text"
            ? text.value?.match(/^\[!(NOTE|TIP|WARNING|DANGER)\]\s*\n?/i)
            : null;
        if (m && text) {
          text.value = text.value!.slice(m[0].length);
          if (!text.value && first?.children?.[1]?.type === "break")
            first.children.splice(0, 2);
          n.data = {
            hName: "aside",
            hProperties: { "data-callout": m[1].toLowerCase() },
          };
        }
      }
      n.children?.forEach(walk);
    };
    walk(tree);
  };
}

const textOf = (c: ReactNode): string =>
  typeof c === "string" ? c : Array.isArray(c) ? c.map(textOf).join("") : "";

/** A documentation page's body. */
export function DocArticle({
  body,
  headings,
  locale,
  labels,
}: {
  body: string;
  headings: DocHeading[];
  locale: Locale;
  labels: { copy: string; copied: string };
}) {
  const Heading = (Tag: "h2" | "h3") =>
    function H({ id, children }: { id?: string; children?: ReactNode }) {
      return (
        <Tag id={id} className="group relative">
          {children}
          {id && (
            <a
              href={`#${id}`}
              aria-label="#"
              className="ml-2 inline-block text-muted-foreground/50 no-underline opacity-0 transition group-hover:opacity-100 focus:opacity-100 print:hidden"
            >
              #
            </a>
          )}
        </Tag>
      );
    };
  return (
    <div className="prose-nd docs-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, docPlugin(headings)]}
        components={{
          h2: Heading("h2"),
          h3: Heading("h3"),
          a: ({ href, children }) =>
            href?.startsWith("/") ? (
              <Link href={href}>{children}</Link>
            ) : href?.startsWith("#") ? (
              <a href={href}>{children}</a>
            ) : (
              <a href={href} target="_blank" rel="noreferrer noopener">
                {children}
              </a>
            ),
          table: ({ children }) => (
            <div className="nd-table">
              <table>{children}</table>
            </div>
          ),
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children }) => {
            const code = textOf(children);
            const lang = /language-(\w+)/.exec(className ?? "")?.[1] ?? null;
            if (!lang && !code.includes("\n")) return <code>{children}</code>;
            return (
              <CodeBlock
                code={code.replace(/\n$/, "")}
                lang={lang}
                labels={labels}
              />
            );
          },
          aside: (props: { children?: ReactNode; "data-callout"?: string }) => {
            const c = CALLOUT[props["data-callout"] ?? "note"] ?? CALLOUT.note;
            return (
              <aside
                className={cn(
                  "not-prose my-5 flex gap-3 rounded-2xl border px-4 py-3.5",
                  c.box,
                )}
              >
                <c.icon className="mt-1 size-[18px] shrink-0" />
                <div className="min-w-0 flex-1 [&>p]:m-0 [&>p+p]:mt-2">
                  <p className="!mb-1 text-sm font-bold">{c.label[locale]}</p>
                  {props.children}
                </div>
              </aside>
            );
          },
        }}
      >
        {localiseLinks(body, locale)}
      </ReactMarkdown>
    </div>
  );
}
