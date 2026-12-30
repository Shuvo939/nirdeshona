import "server-only";

import { inArray, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";
import { media } from "@/lib/db/schema";
import { deleteObject } from "@/lib/storage/r2";

import { MEDIA_REFS, type MediaRef } from "./media-refs";

export const MEDIA_TYPES = ["all", "image", "pdf", "other"] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];
export const MEDIA_SORTS = ["newest", "oldest", "largest", "smallest"] as const;
export type MediaSort = (typeof MEDIA_SORTS)[number];

export type MediaRow = {
  id: string;
  bucket: string;
  key: string;
  mime: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  createdAt: Date;
  uploaderId: string | null;
  uploaderName: string | null;
  /** Where the file is referenced (cover, body, avatar, document…); empty = unused. */
  usedIn: string[];
};

const PAGE = 48;

const has = (r: MediaRef, k: SQL) =>
  sql.join(
    [
      ...(r.key ?? []).map((c) => sql`${sql.raw(`t.${c}`)} = ${k}`),
      ...(r.text ?? []).map((c) => sql`${sql.raw(`t.${c}`)} like '%' || ${k} || '%'`),
      ...(r.json ?? []).map((c) => sql`${sql.raw(`t.${c}::text`)} like '%' || ${k} || '%'`),
    ],
    sql` or `,
  );
/** Where a key is used, by the list of every such place (./media-refs.ts). In SQL, so "unused" can be filtered in the database. */
const usageOf = (k: SQL) => sql`array_remove(array[${sql.join(
  MEDIA_REFS.map((r) => sql`case when exists (select 1 from ${sql.raw(r.table)} t where ${has(r, k)}) then ${sql.raw(`'${r.label.replace(/'/g, "''")}'`)} end`),
  sql`, `,
)}], null)`;
const USAGE = usageOf(sql`m.key`);

function filters(o: { q?: string; type: MediaType; bucket?: string; folder?: string; unused?: boolean }) {
  const parts = [sql`true`];
  if (o.q) parts.push(sql`(m.key ilike ${"%" + o.q + "%"} or coalesce(m.alt, '') ilike ${"%" + o.q + "%"})`);
  if (o.type === "image") parts.push(sql`m.mime like 'image/%'`);
  if (o.type === "pdf") parts.push(sql`m.mime = 'application/pdf'`);
  if (o.type === "other") parts.push(sql`m.mime not like 'image/%' and m.mime <> 'application/pdf'`);
  if (o.bucket === "public" || o.bucket === "private") parts.push(sql`m.bucket = ${o.bucket}`);
  if (o.folder) parts.push(sql`split_part(m.key, '/', 1) = ${o.folder}`);
  if (o.unused) parts.push(sql`cardinality(${USAGE}) = 0`);
  return sql.join(parts, sql` and `);
}

export async function listMedia(o: { q?: string; type: MediaType; bucket?: string; folder?: string; unused?: boolean; sort: MediaSort; page: number }) {
  const order = {
    newest: sql`m.created_at desc`,
    oldest: sql`m.created_at asc`,
    largest: sql`m.size desc`,
    smallest: sql`m.size asc`,
  }[o.sort];
  const rows = await db.execute<{
    id: string;
    bucket: string;
    key: string;
    mime: string;
    size: number;
    width: number | null;
    height: number | null;
    alt: string | null;
    created_at: Date;
    uploader_id: string | null;
    uploader_name: string | null;
    used_in: string[];
    total: number;
  }>(sql`
    select m.id, m.bucket, m.key, m.mime, m.size, m.width, m.height, m.alt, m.created_at,
      u.id as uploader_id, u.name as uploader_name, ${USAGE} as used_in, ${totalRows} as total
    from media m left join users u on u.id = m.uploaded_by
    where ${filters(o)}
    order by ${order}
    limit ${PAGE} offset ${(o.page - 1) * PAGE}`);
  const list = [...rows].map(
    (r): MediaRow => ({
      id: r.id,
      bucket: r.bucket,
      key: r.key,
      mime: r.mime,
      size: Number(r.size),
      width: r.width,
      height: r.height,
      alt: r.alt,
      createdAt: new Date(r.created_at),
      uploaderId: r.uploader_id,
      uploaderName: r.uploader_name,
      usedIn: r.used_in ?? [],
    }),
  );
  return { rows: list, pages: paged([...rows], o.page, PAGE).pages };
}

export async function mediaStats() {
  const [row] = [
    ...(await db.execute<{ total: number; bytes: number; images: number; pdfs: number; private: number; week: number }>(sql`
      select count(*)::int as total, coalesce(sum(size), 0)::bigint as bytes,
        count(*) filter (where mime like 'image/%')::int as images,
        count(*) filter (where mime = 'application/pdf')::int as pdfs,
        count(*) filter (where bucket = 'private')::int as private,
        count(*) filter (where created_at > now() - interval '7 days')::int as week
      from media`)),
  ];
  const folders = [
    ...(await db.execute<{ folder: string; n: number }>(sql`
      select split_part(key, '/', 1) as folder, count(*)::int as n from media group by 1 order by 2 desc`)),
  ];
  return {
    total: Number(row?.total ?? 0),
    bytes: Number(row?.bytes ?? 0),
    images: Number(row?.images ?? 0),
    pdfs: Number(row?.pdfs ?? 0),
    private: Number(row?.private ?? 0),
    week: Number(row?.week ?? 0),
    folders: folders.map((f) => ({ folder: f.folder, n: Number(f.n) })),
  };
}

/** Usage of one file (used before deleting). */
export async function mediaUsage(id: string): Promise<{ key: string; bucket: string; usedIn: string[] } | null> {
  const [row] = [
    ...(await db.execute<{ key: string; bucket: string; used_in: string[] }>(sql`
      select m.key, m.bucket, ${USAGE} as used_in from media m where m.id = ${id}`)),
  ];
  return row ? { key: row.key, bucket: row.bucket, usedIn: row.used_in ?? [] } : null;
}

export type MediaUse = { label: string; title: string; href: string };

/** Every place one key is used, with a link to the admin page that edits it (at most 30). */
export async function mediaWhere(key: string): Promise<MediaUse[]> {
  const rows = await db.execute<{ label: string; title: string; href: string }>(
    sql.join(
      MEDIA_REFS.map((r) => sql`(select ${r.label}::text as label, ${sql.raw(r.title)}::text as title, ${sql.raw(r.href)}::text as href from ${sql.raw(r.table)} t where ${has(r, sql`${key}`)} limit 10)`),
      sql` union all `,
    ),
  );
  return [...rows].slice(0, 30).map((r) => ({ label: r.label[0].toUpperCase() + r.label.slice(1), title: r.title || "(untitled)", href: r.href }));
}

/** One file's new key in every place but the blog posts (their translations need more: app/actions/media.ts). */
export async function moveRefs(tx: Pick<typeof db, "execute">, from: string, to: string): Promise<void> {
  for (const r of MEDIA_REFS) {
    if (r.table === "articles") continue;
    const set = [
      ...(r.key ?? []).map((c) => sql`${sql.raw(c)} = case when ${sql.raw(`t.${c}`)} = ${from} then ${to} else ${sql.raw(`t.${c}`)} end`),
      ...(r.text ?? []).map((c) => sql`${sql.raw(c)} = replace(${sql.raw(`t.${c}`)}, ${from}, ${to})`),
      ...(r.json ?? []).map((c) => sql`${sql.raw(c)} = replace(${sql.raw(`t.${c}::text`)}, ${from}, ${to})::jsonb`),
    ];
    await tx.execute(sql`update ${sql.raw(r.table)} t set ${sql.join(set, sql`, `)} where ${has(r, sql`${from}`)}`);
  }
}

/**
 * Share pictures of quotes that no quote has any more: its words changed, or the drawing was cut short. They are drawn by
 * the machine and can be drawn again, so they go by themselves a day later (cron); anything a person uploaded waits for a person.
 */
export async function sweepQuotePictures(limit = 100): Promise<number> {
  const old = await db.execute<{ id: string; key: string }>(sql`
    select m.id, m.key from media m
    where m.key like 'quotes/%' and m.bucket = 'public' and m.mime = 'image/jpeg' and m.width = 1200 and m.height = 630
      and m.created_at < now() - interval '1 day' and cardinality(${USAGE}) = 0
    order by m.created_at limit ${limit}`);
  const gone: string[] = [];
  for (const m of old) if (await deleteObject("public", m.key).then(() => true).catch(() => false)) gone.push(m.id);
  if (gone.length) await db.delete(media).where(inArray(media.id, gone));
  return gone.length;
}

/** Total bytes of stored files, for the storage alert (admin home and the media page). */
export async function storedBytes(): Promise<number> {
  const [row] = [...(await db.execute<{ bytes: number }>(sql`select coalesce(sum(size), 0)::bigint as bytes from media`))];
  return Number(row?.bytes ?? 0);
}
