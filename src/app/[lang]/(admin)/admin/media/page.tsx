import type { Metadata } from "next";
import { HardDrive } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { MediaLibrary, MediaUpload } from "@/components/admin/media-library";
import { FilterBar } from "@/components/admin/filter-bar";
import { FilterCheck, FilterSearch, FilterSelect } from "@/components/admin/filter-fields";
import { AdminHeader, AdminTabs, Empty, Numbers, Pager } from "@/components/admin/ui";
import { listMedia, MEDIA_SORTS, MEDIA_TYPES, mediaStats, type MediaSort, type MediaType } from "@/lib/admin/media";
import { formatBytes as bytes, R2_FREE_BYTES, storageLevel } from "@/lib/admin/media-core";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { setting } from "@/lib/settings";
import { requireRole } from "@/lib/auth/session";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { publicUrl } from "@/lib/storage/url";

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
  const [stats, { rows, pages }, alertMb] = await Promise.all([mediaStats(), listMedia({ q, type, bucket, folder, unused, sort, page }), setting("media.alertMb")]);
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
        text="Every uploaded file. Open one to see where it is used, crop it or replace it everywhere at once."
        action={<MediaUpload />}
        tabs={
          <AdminTabs
            label="Folders"
            items={[
              { href: qs(base, { ...keep, folder: undefined, page: undefined }), label: "All folders", active: !folder },
              ...stats.folders.map((f) => ({ href: qs(base, { ...keep, folder: f.folder, page: undefined }), label: f.folder, count: f.n, active: folder === f.folder })),
            ]}
          />
        }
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

      <Numbers items={tiles.map(([label, value, sub]) => ({ label, value, sub }))} />
      <FilterBar keep={["folder"]}>
        {folder && <input type="hidden" name="folder" value={folder} />}
        <FilterSearch value={q} placeholder="File key or alt text" />
        <FilterSelect name="type" value={type} label="Kind of file">
          {MEDIA_TYPES.map((x) => (
            <option key={x} value={x}>
              {TYPE_LABEL[x]}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect name="bucket" value={bucket} label="Bucket">
          <option value="">Both buckets</option>
          <option value="public">Public</option>
          <option value="private">Private</option>
        </FilterSelect>
        <FilterSelect name="sort" value={sort} label="Order">
          {MEDIA_SORTS.map((x) => (
            <option key={x} value={x}>
              {SORT_LABEL[x]}
            </option>
          ))}
        </FilterSelect>
        <FilterCheck name="unused" on={unused}>
          Unused only
        </FilterCheck>
      </FilterBar>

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
      <Pager page={page} pages={pages} hrefFor={(p) => qs(base, { ...keep, page: p })} />
    </>
  );
}
