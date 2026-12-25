import type { Metadata } from "next";
import { HardDrive, Search } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { MediaLibrary, MediaUpload } from "@/components/admin/media-library";
import { AdminHeader, btnGhost, Empty, input, Pager } from "@/components/admin/ui";
import { listMedia, MEDIA_SORTS, MEDIA_TYPES, mediaStats, type MediaSort, type MediaType } from "@/lib/admin/media";
import { formatBytes as bytes, R2_FREE_BYTES, storageLevel } from "@/lib/admin/media-core";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { setting } from "@/lib/settings";
import { requireRole } from "@/lib/auth/session";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { publicUrl } from "@/lib/storage/url";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata: Metadata = { robots: { index: false }, title: "Media" };

const TYPE_LABEL: Record<MediaType, string> = { all: "All files", image: "Images", pdf: "PDFs", other: "Other" };
const SORT_LABEL: Record<MediaSort, string> = { newest: "Newest first", oldest: "Oldest first", largest: "Largest first", smallest: "Smallest first" };

/** Every file in R2 that has a media row: browse, search, preview, copy links, edit alt text, upload, delete. */
export default async function MediaAdmin({ params, searchParams }: PageProps<"/[lang]/admin/media">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const q = sp(s, "q")?.slice(0, 100);
  const type: MediaType = (MEDIA_TYPES as readonly string[]).includes(sp(s, "type") ?? "") ? (sp(s, "type") as MediaType) : "all";
  const sort: MediaSort = (MEDIA_SORTS as readonly string[]).includes(sp(s, "sort") ?? "") ? (sp(s, "sort") as MediaSort) : "newest";
  const bucket = sp(s, "bucket");
  const folder = sp(s, "folder")?.slice(0, 40);
  const unused = sp(s, "unused") === "1";
  const page = pageOf(s);
  const [stats, { rows, hasNext }, alertMb] = await Promise.all([mediaStats(), listMedia({ q, type, bucket, folder, unused, sort, page }), setting("media.alertMb")]);
  const level = storageLevel(stats.bytes, alertMb);
  const freePct = Math.min(100, (stats.bytes / R2_FREE_BYTES) * 100);
  const base = `/${lang}/admin/media`;
  const keep = { q, type, sort, bucket, folder, unused: unused ? "1" : undefined };

  const tiles: [string, string, string][] = [
    ["Files", formatNumber(stats.total, "en"), `+${formatNumber(stats.week, "en")} this week`],
    ["Storage used", bytes(stats.bytes), `${freePct < 0.1 && stats.bytes ? "<0.1" : freePct.toFixed(1)}% of R2's free 10 GB`],
    ["Images", formatNumber(stats.images, "en"), "WebP after upload"],
    ["PDFs", formatNumber(stats.pdfs, "en"), "documents and lessons"],
    ["Private", formatNumber(stats.private, "en"), "signed links only"],
  ];

  return (
    <>
      <AdminHeader
        title="Media"
        text="Every uploaded file in one place. Open a file to see where it is used, crop it or replace it everywhere at once. Unused files are safe to delete; a file still in use asks before it goes."
        action={<MediaUpload />}
      />

      {level.over && (
        <div role="alert" className="mb-4 flex items-start gap-3 rounded-2xl bg-warning-soft p-4 text-sm">
          <HardDrive className="mt-0.5 size-5 shrink-0 text-warning" />
          <p>
            <b>Storage alert:</b> {bytes(stats.bytes)} stored, past the {bytes(level.limitBytes)} alert ({level.pct}%).{" "}
            <Link href={qs(base, { unused: "1", sort: "largest" })} className="font-semibold underline underline-offset-2">
              Show the largest unused files
            </Link>{" "}
            or change the alert in{" "}
            <Link href={`/${lang}/admin/settings`} className="font-semibold underline underline-offset-2">
              Settings
            </Link>
            .
          </p>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
        {tiles.map(([label, value, sub], i) => (
          <div key={label} className={cn("min-w-0 rounded-2xl bg-card p-3", i === tiles.length - 1 && "col-span-2 sm:col-span-1")}>
            <span className="block truncate text-2xl font-bold tabular-nums">{value}</span>
            <span className="block truncate text-sm font-medium">{label}</span>
            <span className="block truncate text-[11px] text-muted-foreground">{sub}</span>
          </div>
        ))}
      </div>

      <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
        <Link href={qs(base, { ...keep, folder: undefined, page: undefined })} className={chip(!folder)}>
          All folders
        </Link>
        {stats.folders.map((f) => (
          <Link key={f.folder} href={qs(base, { ...keep, folder: f.folder, page: undefined })} className={chip(folder === f.folder)}>
            {f.folder} <span className="opacity-60">{formatNumber(f.n, "en")}</span>
          </Link>
        ))}
      </div>

      <form method="get" className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        {folder && <input type="hidden" name="folder" value={folder} />}
        <label className="relative col-span-2 sm:min-w-64 sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder="File key or alt text" className={cn(input, "h-10 pl-9 pr-11")} />
          <VoiceButton className="absolute right-0.5 top-1/2 -translate-y-1/2" />
        </label>
        <select name="type" defaultValue={type} className={cn(input, "h-10 sm:w-36")}>
          {MEDIA_TYPES.map((x) => (
            <option key={x} value={x}>
              {TYPE_LABEL[x]}
            </option>
          ))}
        </select>
        <select name="bucket" defaultValue={bucket ?? ""} className={cn(input, "h-10 sm:w-36")}>
          <option value="">Both buckets</option>
          <option value="public">Public</option>
          <option value="private">Private</option>
        </select>
        <select name="sort" defaultValue={sort} className={cn(input, "h-10 sm:w-40")}>
          {MEDIA_SORTS.map((x) => (
            <option key={x} value={x}>
              {SORT_LABEL[x]}
            </option>
          ))}
        </select>
        <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-3 text-sm">
          <input type="checkbox" name="unused" value="1" defaultChecked={unused} className="size-4 accent-[var(--primary)]" /> Unused only
        </label>
        <button className={cn(btnGhost, "col-span-2 h-10 sm:col-span-1")}>Apply</button>
      </form>

      {rows.length === 0 ? (
        <Empty>No files match.</Empty>
      ) : (
        <MediaLibrary
          lang={lang}
          rows={rows.map((r) => ({
            ...r,
            createdAt: r.createdAt.toISOString(),
            url: r.bucket === "public" ? publicUrl(r.key) : null,
            sizeLabel: bytes(r.size),
          }))}
        />
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { ...keep, page: p })} />
    </>
  );
}

function chip(on: boolean) {
  return cn(
    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition",
    on ? "border-foreground bg-foreground text-background" : "border-border bg-card",
  );
}
