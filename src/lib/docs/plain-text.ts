/**
 * Plain text of a page's Markdown for search: no code blocks or images, links reduced to their words.
 * Worked out when the search index is asked for (lib/docs/server) instead of being stored with every
 * page. Same rules as scripts/docs/build.mjs.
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
