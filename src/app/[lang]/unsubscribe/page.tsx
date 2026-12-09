import type { Metadata } from "next";
import { CheckCircle2, MailX } from "lucide-react";
import { notFound } from "next/navigation";

import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { env } from "@/lib/env";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { checkUnsubToken, isUnsubScope } from "@/lib/notifications/token";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function UnsubscribePage({ params, searchParams }: PageProps<"/[lang]/unsubscribe">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const t = getDict(lang);
  const n = t.notifyPrefs;
  const done = one("done");
  const [u, s, tok] = [one("u"), one("s"), one("t")];
  const valid = !done && !!u && isUnsubScope(s) && (await checkUnsubToken(u, s, tok, env("AUTH_SECRET") ?? "dev-only-secret"));
  const scopeName = (x: string) => (isUnsubScope(x) ? n.scopes[x] : "");

  return (
    <>
      <PageHero title={n.unsubTitle} compact />
      <div className="mx-auto max-w-xl px-4 pb-12">
        <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-soft">
          {done ? (
            <>
              <CheckCircle2 className="mx-auto size-10" aria-hidden />
              <p className="mt-3 font-semibold">{scopeName(done)}</p>
              <p className="mt-2 text-muted-foreground">{n.unsubDone}</p>
            </>
          ) : valid ? (
            <form method="post" action="/api/email/unsubscribe">
              <MailX className="mx-auto size-10" aria-hidden />
              <p className="mt-3 font-semibold">{scopeName(s)}</p>
              <p className="mt-2 text-muted-foreground">{n.unsubText}</p>
              <input type="hidden" name="u" value={u} />
              <input type="hidden" name="s" value={s} />
              <input type="hidden" name="t" value={tok} />
              <input type="hidden" name="lang" value={lang} />
              <button type="submit" className="mt-5 rounded-full bg-foreground px-6 py-2.5 font-semibold text-background transition hover:opacity-90">
                {n.unsubButton}
              </button>
            </form>
          ) : (
            <p className="text-muted-foreground">{n.unsubBad}</p>
          )}
          <p className="mt-6 text-sm">
            <Link href={href(lang, "/dashboard/notifications/settings")} className="underline">
              {n.title}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
