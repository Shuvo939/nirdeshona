"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type Item = { id: string; text: string };

/**
 * Right column of a lesson: the headings of the page beside it, the one being read marked. Read from the
 * page itself, because a Pro lesson's body arrives later. Nothing with fewer than three headings.
 */
export function PageOutline({ selector, title }: { /** Where the lesson is. */ selector: string; title: string }) {
  const path = usePathname();
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    let timer = 0;
    const read = () => {
      const seen = new Set<string>();
      const found = [...document.querySelectorAll<HTMLElement>(`${selector} :is(h2, h3, [data-title])`)]
        .filter((h) => h.offsetParent && !h.closest("details:not([open])") && h.textContent?.trim())
        .map((h, i) => {
          h.id ||= `part-${i + 1}`;
          h.style.scrollMarginTop = "6rem";
          // The hidden copy of a formula would double the text.
          const c = h.cloneNode(true) as HTMLElement;
          c.querySelectorAll(".katex-mathml, svg, button").forEach((x) => x.remove());
          return { id: h.id, text: c.textContent!.trim() };
        })
        .filter((x) => !seen.has(x.id) && seen.add(x.id));
      setItems((old) => (old.length === found.length && old.every((o, i) => o.id === found[i].id && o.text === found[i].text) ? old : found));
    };
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(read, 250);
    };
    later();
    const main = document.getElementById("main") ?? document.body;
    const mo = new MutationObserver(later);
    mo.observe(main, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(timer);
      mo.disconnect();
    };
  }, [selector, path]);

  useEffect(() => {
    if (!items.length) return;
    const on = () => {
      const line = window.innerHeight * 0.2 + 72;
      let cur = items[0].id;
      for (const x of items) if ((document.getElementById(x.id)?.getBoundingClientRect().top ?? Infinity) <= line) cur = x.id;
      setActive(cur);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [items]);

  if (items.length < 3) return null;
  return (
    <nav aria-label={title}>
      <h2 className="mb-2 px-1 font-bold">{title}</h2>
      <ul className="border-l border-border text-sm">
        {items.map((x) => (
          <li key={x.id}>
            <a href={`#${x.id}`} aria-current={active === x.id ? "location" : undefined} className={cn("-ml-px block border-l-2 py-1.5 pl-3 leading-snug transition", active === x.id ? "border-foreground font-semibold" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {x.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
