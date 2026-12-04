/** `::exercise[slug-or-id]` on a line of its own embeds an exercise in Markdown. */
export const EMBED_LINE = /^::exercise\[([A-Za-z0-9_-]{1,80})\]$/;

export function exerciseRefs(markdown: string): string[] {
  const refs = new Set<string>();
  for (const line of markdown.split("\n")) {
    const m = line.trim().match(EMBED_LINE);
    if (m) refs.add(m[1]);
  }
  return [...refs].slice(0, 30);
}

export const embedCode = (slug: string) => `::exercise[${slug}]`;
