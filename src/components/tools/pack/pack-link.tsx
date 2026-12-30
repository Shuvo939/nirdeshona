"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { changeItem, copyInPack, readPacks, writePacks } from "@/lib/browser/pack-files";
import { carryOver, newPack, refreshPack, type FromCircular, type Pack } from "@/lib/tools/pack/model";

/** What fits is taken from the packs of before; says how many. */
export async function fillFrom(p: Pack, old: Pack[]): Promise<number> {
  let took = 0;
  for (const c of carryOver(p, old))
    if (await copyInPack(c.from, { pack: p.id, item: c.item.id })) {
      changeItem(p.id, c.item.id, { file: c.file });
      took++;
    }
  return took;
}

/** On a circular's page: a pack with its sizes, papers and last date; the same one again when it is there already. */
export function PackLink({ from, to, className, children }: { from: FromCircular; to: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const go = async () => {
    const old = readPacks();
    const had = old.find((p) => p.slug === from.slug);
    // First in the list and newest: the page opens on it.
    const p = { ...(had ? refreshPack(had, from) : newPack(from.kind, "", from)), at: Date.now() };
    writePacks([p, ...old.filter((x) => x !== had)]);
    if (!had) await fillFrom(p, old);
    router.push(to);
  };
  return <button type="button" onClick={() => void go()} className={className}>{children}</button>;
}
