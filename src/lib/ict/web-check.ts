/*
 * Does a page have the tags a challenge asks for? The checker runs inside the page's own frame (a sandbox without an origin)
 * and sends back one true or false for each line. Practice only: nothing of it is a mark.
 */
import type { WebCheck } from "./types";
import { composePage } from "./web-page";

/** Written out as text into the frame: it may use nothing from outside itself. */
function look(checks: WebCheck[]): boolean[] {
  return checks.map((c) => {
    let found: Element[];
    try {
      found = Array.from(document.querySelectorAll(c.sel)).filter((e) => e.tagName !== "SCRIPT");
    } catch {
      return false;
    }
    if (c.n === undefined ? !found.length : found.length !== c.n) return false;
    const fits = (e: Element) =>
      (!c.text || new RegExp(c.text).test(e.textContent || "")) &&
      (!c.html || new RegExp(c.html, "i").test(e.innerHTML.replace(/\s+/g, ""))) &&
      Object.entries(c.attr || {}).every(([k, v]) => new RegExp(v, k === "type" ? "" : "i").test((e.getAttribute(k) || "").trim()));
    if (c.same && new Set(found.map((e) => e.getAttribute(c.same!))).size !== 1) return false;
    return c.n === undefined ? found.some(fits) : found.every(fits);
  });
}

/** The learner's page with the checker at its end. Answers `{ ndCheck: turn, got: boolean[] }` to the page around it. */
export function checkPage(html: string, checks: WebCheck[], turn: number): string {
  const doc = composePage([{ name: "index.html", code: html }], "index.html", false);
  const ask = JSON.stringify(checks).replace(/</g, "\\u003c");
  const script = `<script>(function(){var look=${look.toString()};parent.postMessage({ndCheck:${turn},got:look(${ask})},"*")})()</script>`;
  const at = doc.toLowerCase().lastIndexOf("</body>");
  return at < 0 ? doc + script : doc.slice(0, at) + script + doc.slice(at);
}
