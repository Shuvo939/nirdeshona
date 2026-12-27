"use client";

import ReactMarkdown from "react-markdown";

import { MATH_PARTS, MD_MATH } from "@/components/content/md-math";
import { publicUrl } from "@/lib/storage/url";
import { cn } from "@/lib/utils";

/** A question's text in the browser: Markdown with maths, tables and its pictures. */
export function QuestionMd({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("prose-nd", className)}>
      <ReactMarkdown
        remarkPlugins={MD_MATH}
        components={{
          ...MATH_PARTS,
          // eslint-disable-next-line @next/next/no-img-element
          img: ({ src, alt }) => <img src={typeof src === "string" ? (publicUrl(src) ?? "") : ""} alt={alt ?? ""} className="rounded-2xl" />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
