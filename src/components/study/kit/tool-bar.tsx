"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";

import { History, LayoutGrid } from "@/components/icons";
import { openSathi } from "@/components/help/open-sathi";
import Link from "@/components/ui/link";
import { Popover } from "@/components/ui/popover";
import type { Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import type { RunTool } from "@/lib/study/run-rules";
import { TOOL_KEYS, TOOLS, type ToolKey } from "@/lib/study/tools";
import { href } from "@/lib/utils";

import { ToolIcon } from "./tool-icon";

const HistorySheet = dynamic(() => import("./history").then((m) => m.HistorySheet), { ssr: false });

const btn = "inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-muted text-sm font-semibold hover:bg-border/70 sm:px-4";

export function ToolBar({ lang, tool, names, history, keeps }: { lang: Locale; tool: ToolKey; names: Record<ToolKey, string>; history?: RunTool; keeps: boolean }) {
  const T = toolText(lang);
  const [menu, setMenu] = useState(false);
  const [past, setPast] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const row = "flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm font-semibold hover:bg-muted";
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {history && (
        <button type="button" className={btn} onClick={() => setPast(true)} aria-label={T.history.title} data-tool-history>
          <History className="size-[18px]" /> <span className="hidden sm:inline">{T.history.title}</span>
        </button>
      )}
      <button ref={anchor} type="button" className={btn} aria-expanded={menu} aria-label={T.switch} onClick={() => setMenu((v) => !v)} data-tool-switch>
        <LayoutGrid className="size-[18px]" /> <span className="hidden sm:inline">{T.switch}</span>
      </button>
      <Popover open={menu} onClose={() => setMenu(false)} anchor={anchor} width={280} label={T.switch} className="max-h-[70dvh] overflow-y-auto p-1.5">
        <ul>
          {TOOL_KEYS.filter((k) => k !== tool).map((k) => (
            <li key={k}>
              {k === "tutor" ? (
                <button type="button" className={row} onClick={() => (setMenu(false), openSathi())}>
                  <ToolIcon tool={k} className="size-9 rounded-xl" /> {names[k]}
                </button>
              ) : (
                <Link href={href(lang, TOOLS[k].path)} className={row} onClick={() => setMenu(false)}>
                  <ToolIcon tool={k} className="size-9 rounded-xl" /> {names[k]}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </Popover>
      {past && history && <HistorySheet lang={lang} tool={history} path={href(lang, TOOLS[tool].path)} keeps={keeps} onClose={() => setPast(false)} />}
    </div>
  );
}
