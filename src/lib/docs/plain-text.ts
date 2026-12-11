/**
 * Plain text of a page's Markdown for search: no code blocks or images, links reduced to their words.
 * Worked out when the search index is asked for instead of being stored with every page, which keeps
 * the Worker bundle smaller (the docs index is bundled three times). Same rules as scripts/docs/build.mjs.
 */
export function plainText(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^>\s*\[!\w+\]/gm, " ")
    .replace(/[#>*_`|~-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
