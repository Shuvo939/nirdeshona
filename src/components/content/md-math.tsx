import { isValidElement } from "react";
import type { Components, Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

import { MathTex } from "@/components/content/math";

/*
 * For browser components that render Markdown themselves (practice, chats): the same maths as the site's
 * <Markdown math> — `$…$` in the text, `$$…$$` on its own line. Spread MATH_PARTS into `components`.
 */
export const MD_MATH: NonNullable<Options["remarkPlugins"]> = [remarkGfm, remarkMath];

export const MATH_PARTS: Pick<Components, "code" | "pre"> = {
  code: ({ className, children }) => (className?.includes("math-") ? <MathTex tex={String(children)} display={className.includes("math-display")} /> : <code className={className}>{children}</code>),
  pre: ({ children }) => {
    const cls = isValidElement<{ className?: string }>(children) ? children.props.className : "";
    return cls?.includes("math-display") ? <>{children}</> : <pre>{children}</pre>;
  },
};

/** AI models also write \( … \) and \[ … \]; Markdown maths uses dollars. */
export const tidyTex = (s: string) => s.replace(/\\\(([\s\S]+?)\\\)/g, (_, x: string) => `$${x.trim()}$`).replace(/\\\[([\s\S]+?)\\\]/g, (_, x: string) => `\n$$$$\n${x.trim()}\n$$$$\n`.replace(/\$\$\$\$/g, () => "$$"));
