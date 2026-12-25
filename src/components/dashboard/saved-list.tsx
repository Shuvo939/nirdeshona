"use client";

import { useConfirm } from "@/components/ui/confirm";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { Bookmark, BookmarkX, Clock, Search } from "@/components/icons";
import Link from "@/components/ui/link";
import { useMemo, useState } from "react";

import { bookmark } from "@/app/actions/community";
import { toast } from "@/components/community/toast";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export type SavedItem = { id: string; title: string; excerpt: string | null; href: string; cover: string | null; section: string; sectionName: string; publishedAt: string | null; minutes: number; order: number };
type Sort = "saved" | "new" | "title";

/** Saved articles: search, section filter, sort, and remove (with undo). */
export function SavedList({ items: initial, locale, labels }: { items: SavedItem[]; locale: Locale; labels: { search: string; allSections: string; sortSaved: string; sortNew: string; sortTitle: string; removed: string; undo: string; unsave: string; noMatch: string; readMin: string; empty: string } }) {
  const [items, setItems] = useState(initial);
  const [confirm, dialog] = useConfirm(locale);
  const D = DELETE_UI[locale === "en" ? "en" : "bn"];
  const [q, setQ] = useState("");
  const [section, setSection] = useState("");
  const [sort, setSort] = useState<Sort>("saved");
  const sections = useMemo(() => [...new Map(items.map((i) => [i.section, i.sectionName])).entries()], [items]);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = items.filter((i) => (!section || i.section === section) && (!needle || i.title.toLowerCase().includes(needle) || (i.excerpt ?? "").toLowerCase().includes(needle)));
    if (sort === "new") rows.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
    else if (sort === "title") rows.sort((a, b) => a.title.localeCompare(b.title, locale === "bn" ? "bn" : "en"));
    else rows.sort((a, b) => a.order - b.order);
    return rows;
  }, [items, q, section, sort, locale]);

  const remove = async (item: SavedItem) => {
    if (!(await confirm({ title: D.unsaveArticleTitle, text: D.unsaveArticleText, confirmLabel: D.remove }))) return;
    setItems((xs) => xs.filter((x) => x.id !== item.id));
    const r = await bookmark(item.id);
    if (r.saved) await bookmark(item.id); // it was already gone elsewhere; keep it removed
    toast(labels.removed);
  };

  if (initial.length === 0 && items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
        <span className="grid size-14 place-items-center rounded-full bg-muted">
          <Bookmark className="size-6" />
        </span>
        <p className="mt-3 max-w-sm text-sm text-muted-foreground">{labels.empty}</p>
      </div>
    );
  }

  const field = "h-10 rounded-full bg-muted px-3 text-sm outline-none focus:ring-2 focus:ring-foreground/15";
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 rounded-3xl bg-card p-3 shadow-soft sm:flex sm:flex-wrap">
        <label className="relative col-span-2 sm:min-w-60 sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.search} className={cn(field, "pr-11 w-full pl-9")} />
          <VoiceButton onText={setQ} className="absolute right-0.5 top-1/2 -translate-y-1/2" />
        </label>
        <select value={section} onChange={(e) => setSection(e.target.value)} className={cn(field, "min-w-0")}>
          <option value="">{labels.allSections}</option>
          {sections.map(([slug, name]) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={field}>
          <option value="saved">{labels.sortSaved}</option>
          <option value="new">{labels.sortNew}</option>
          <option value="title">{labels.sortTitle}</option>
        </select>
      </div>

      {list.length === 0 ? (
        <p className="rounded-3xl bg-card px-5 py-8 text-center text-sm text-muted-foreground shadow-soft">{labels.noMatch}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((a) => (
            <li key={a.id} className="flex gap-3 rounded-3xl bg-card p-3 shadow-soft transition hover:shadow-hover">
              <Link href={a.href} className="w-24 shrink-0 overflow-hidden rounded-2xl bg-muted sm:w-28">
                {a.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.cover} alt="" loading="lazy" className="aspect-[4/3] size-full object-cover" />
                ) : (
                  <span className="grid aspect-[4/3] size-full place-items-center text-muted-foreground">
                    <Bookmark className="size-6" />
                  </span>
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-1 py-0.5">
                <span className="text-xs font-semibold text-muted-foreground">{a.sectionName}</span>
                <Link href={a.href} className="line-clamp-2 font-semibold leading-snug hover:underline">
                  {a.title}
                </Link>
                <span className="mt-auto flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="size-3.5" /> {formatNumber(a.minutes, locale)} {labels.readMin}
                  {a.publishedAt && <span>· {formatDate(a.publishedAt, locale)}</span>}
                </span>
              </div>
              <button type="button" onClick={() => remove(a)} title={labels.unsave} aria-label={labels.unsave} className="grid size-9 shrink-0 place-items-center self-start rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                <BookmarkX className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {dialog}
    </div>
  );
}
