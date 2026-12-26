import type { Block } from "../../types";

/** Source text as typed: \n stays \n. */
export const R = String.raw;

/** A whole C program from the lines inside main(); `head` holds other headers and functions. */
export function prog(body: string, head = ""): string {
  const inside = body.trim().split("\n").map((l) => (l ? `    ${l}` : l)).join("\n");
  return `#include <stdio.h>\n${head ? `${head.trim()}\n` : ""}\nint main() {\n${inside}\n    return 0;\n}\n`;
}
/** Runnable C in the lesson (every one is run by c-run.test.ts). */
export const c = (caption: string, code: string, input?: string): Block => ({ t: "code", lang: "c", caption, code, input });
export const fence = (code: string) => `\`\`\`c\n${code.trim()}\n\`\`\``;
