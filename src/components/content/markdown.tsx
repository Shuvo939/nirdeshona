import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { slugger } from "@/lib/content/toc";
import { publicUrl } from "@/lib/storage/url";

function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : isValidElement<{ children?: ReactNode }>(c) ? textOf(c.props.children) : ""))
    .join("");
}

/** Safe Markdown (raw HTML is not rendered). Headings get stable ids for the table of contents. */
export function Markdown({ children, className }: { children: string; className?: string }) {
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

  const components: Components = {
    h1: heading("h1"),
    h2: heading("h2"),
    h3: heading("h3"),
    h4: heading("h4"),
    h5: heading("h5"),
    h6: heading("h6"),
    // eslint-disable-next-line @next/next/no-img-element
    img: ({ src, alt }) => <img src={typeof src === "string" ? (publicUrl(src) ?? "") : ""} alt={alt ?? ""} loading="lazy" className="rounded-2xl" />,
    a: ({ href, children: c }) => {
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
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
