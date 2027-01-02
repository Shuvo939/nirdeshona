"use client";

import { useEffect, useRef, useState } from "react";

import { askedBefore, type AskedBefore as Before } from "@/app/actions/forum";
import { useAccount } from "@/components/account/account-provider";
import { MessagesSquare } from "@/components/icons";
import { grewEnough, questionIn } from "@/lib/feed/question-like";
import { analyze } from "@/lib/moderation/analyze";
import { decide } from "@/lib/moderation/policy";

const PAUSE = 1500;

/**
 * Under the editor of a post that asks something: up to three that asked it before. Advice only; it opens beside
 * the draft and never stands in the way of posting. Somebody in distress gets care (TextHint), not a list of links.
 */
export function AskedBefore({ text, lang }: { text: string; lang: "bn" | "en" }) {
  const { user } = useAccount();
  const [found, setFound] = useState<{ for: string; list: Before[] } | null>(null);
  const last = useRef<string | null>(null);
  const question = user ? questionIn(text) : null;
  useEffect(() => {
    if (!question || !grewEnough(last.current, question)) return;
    const id = window.setTimeout(() => {
      const d = decide(analyze(question), "post");
      if (d.care || d.action === "care" || d.action === "block") return;
      last.current = question;
      void askedBefore(question, lang)
        .then((list) => setFound({ for: question, list }))
        .catch(() => {});
    }, PAUSE);
    return () => window.clearTimeout(id);
  }, [question, lang]);
  if (!question || !found?.list.length) return null;
  return (
    <div data-asked-before className="mt-2 rounded-2xl bg-muted p-3">
      <p className="flex items-center gap-2 text-[13px] font-semibold">
        <MessagesSquare className="size-4 shrink-0" /> {lang === "en" ? "Asked before" : "এ রকম প্রশ্ন আগে হয়েছে"}
      </p>
      <ul className="mt-1.5 flex flex-col">
        {found.list.map((x) => (
          <li key={x.path}>
            {/* A new tab, so the draft stays open. */}
            <a href={x.path} target="_blank" rel="noopener" className="flex min-h-11 flex-col justify-center rounded-xl px-2 py-1.5 text-sm transition hover:bg-foreground/[0.05]">
              <span className="line-clamp-2">{x.title}</span>
              {x.replies > 0 && <span className="text-xs text-muted-foreground">{lang === "en" ? `${x.replies} ${x.replies === 1 ? "reply" : "replies"}` : `${x.repliesBn}টি উত্তর`}</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
