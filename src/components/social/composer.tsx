import { MessageCircleQuestion, PenLine, UsersRound } from "lucide-react";

import { AskLink } from "@/components/forum/ask-dialog";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

/** The "what's on your mind" card at the top of the community feed: ask, write or post in a group. */
export function CommunityComposer({ locale }: { locale: Locale }) {
  const S = getDict(locale).social;
  const actions = [
    { href: "/community/questions/ask", label: S.ask, Icon: MessageCircleQuestion, tint: "tint-blue" },
    { href: "/write/new", label: S.write, Icon: PenLine, tint: "tint-rose" },
    { href: "/community/groups", label: S.groupPost, Icon: UsersRound, tint: "tint-green" },
  ];
  return (
    <div className="rounded-2xl border border-border bg-card p-3 shadow-soft sm:p-4">
      <AskLink href={href(locale, "/community/questions/ask")} className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background">
          <MessageCircleQuestion className="size-5" />
        </span>
        <span className="min-w-0 flex-1 truncate rounded-full bg-muted px-4 py-2.5 text-sm text-muted-foreground transition hover:bg-foreground/[0.08]">{S.composer}</span>
      </AskLink>
      <div className="mt-3 grid grid-cols-3 gap-1 border-t border-border pt-2">
        {actions.map(({ href: h, label, Icon, tint }) => {
          const L = h.endsWith("/ask") ? AskLink : Link;
          return (
          <L key={h} href={href(locale, h)} className="flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[12.5px] font-semibold text-foreground/80 transition hover:bg-foreground/[0.05] sm:flex-row sm:gap-2 sm:text-sm">
            <span className={`grid size-7 shrink-0 place-items-center rounded-full ${tint}`}>
              <Icon className="size-3.5" />
            </span>
            {/* Phones: icon over the label, so "লেখা লিখুন" is never cut. */}
            <span className="text-center leading-tight sm:truncate">{label}</span>
          </L>
          );
        })}
      </div>
    </div>
  );
}

/** Short community rules for the right rail. */
export function RulesCard({ locale }: { locale: Locale }) {
  const S = getDict(locale).social;
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
      <h2 className="text-base font-semibold">{S.rules}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{S.rulesText}</p>
    </section>
  );
}
