/** The menu link the reader is on: the longest address that holds this page, so /exams/practice is not "All exams" too. */
export function activeHref(links: { href: string }[], pathname: string): string | null {
  let best: string | null = null;
  // A link to a part of a page ("/contact?topic=report") is never the open page itself.
  for (const { href } of links) if (!href.includes("?") && (pathname === href || pathname.startsWith(`${href}/`)) && href.length > (best?.length ?? 0)) best = href;
  return best;
}
