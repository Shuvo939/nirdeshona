import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { publicUrl } from "@/lib/storage/url";

/** Safe Markdown (raw HTML is not rendered). Relative image paths resolve to the R2 CDN. */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // eslint-disable-next-line @next/next/no-img-element
          img: ({ src, alt }) => <img src={typeof src === "string" ? (publicUrl(src) ?? "") : ""} alt={alt ?? ""} loading="lazy" className="rounded-2xl" />,
          a: ({ href, children }) => {
            const external = !!href && /^https?:\/\//.test(href) && !href.includes("nirdeshona.com");
            return (
              <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
                {children}
              </a>
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
