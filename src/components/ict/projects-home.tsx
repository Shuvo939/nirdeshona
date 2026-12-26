"use client";

import { ArrowRight, Code2, Database, FileCode2, Globe, Loader2 } from "@/components/icons";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import type { CodeLang } from "@/lib/ict/types";
import { cn } from "@/lib/utils";

import { starterFiles, Workspace } from "./workspace";

const KINDS: { kind: CodeLang; icon: typeof Code2 }[] = [
  { kind: "c", icon: Code2 },
  { kind: "python", icon: FileCode2 },
  { kind: "web", icon: Globe },
  { kind: "sql", icon: Database },
];

/** Playground home: the student's saved projects and a scratch workspace in any language. */
export function ProjectsHome({ locale, L }: { locale: Locale; L: IctLabels }) {
  const { status, user } = useAccount();
  const [kind, setKind] = useState<CodeLang>("c");
  const [all, setAll] = useState(false);
  const [list, setList] = useState<{ id: string; title: string; kind: CodeLang; updatedAt: string }[] | null>(null);
  useEffect(() => {
    if (status !== "ready" || !user) return;
    void fetch("/api/ict/projects", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { projects: [] }))
      .then((j: { projects: typeof list }) => setList(j.projects ?? []))
      .catch(() => setList([]));
  }, [status, user]);
  return (
    <div className="flex flex-col gap-6">
      {user && (
        <section className="rounded-3xl bg-card p-4 shadow-soft">
          <h2 className="mb-2 font-bold">{L.projects}</h2>
          {list === null ? (
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          ) : list.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">{L.noProjects}</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {(all ? list : list.slice(0, 6)).map((p) => (
                <li key={p.id}>
                  <Link href={`/${locale}/ict/code/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-muted/50 p-3 hover:bg-muted">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {L.kinds[p.kind]} · {new Date(p.updatedAt).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB")}
                      </span>
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {list && list.length > 6 && !all && (
            <button type="button" onClick={() => setAll(true)} className="mt-2 h-9 rounded-full bg-muted px-4 text-sm font-semibold">
              {L.showAll} ({list.length.toLocaleString(locale === "bn" ? "bn-BD" : "en")})
            </button>
          )}
        </section>
      )}
      <section>
        <h2 className="mb-3 px-1 text-lg font-bold">{L.newProject}</h2>
        {/* Four kinds as one segmented row (2 × 2 on small phones). */}
        <div role="tablist" className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-card p-1 shadow-soft min-[400px]:grid-cols-4">
          {KINDS.map(({ kind: k, icon: I }) => (
            <button key={k} type="button" role="tab" aria-selected={k === kind} onClick={() => setKind(k)} className={cn("inline-flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-[13px] font-semibold transition", k === kind ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
              <I className="size-4 shrink-0" /> <span className="truncate">{L.kindsShort[k]}</span>
            </button>
          ))}
        </div>
        <div className="rounded-3xl bg-card p-3 shadow-soft sm:p-4">
          <Workspace key={kind} locale={locale} L={L} project={{ id: null, title: L.kinds[kind], kind, files: starterFiles(kind) }} />
        </div>
      </section>
    </div>
  );
}
