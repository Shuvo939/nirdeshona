import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";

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

/*
 * Where a key can be referenced. Kept as SQL so "unused" can be filtered in the database.
 * Article bodies are matched by substring (markdown links to the public URL or /api/media/<key>).
 */
const USAGE = sql`array_remove(array[
  case when exists (select 1 from articles a where a.cover_key = m.key) then 'article cover' end,
  case when exists (select 1 from articles a where a.body like '%' || m.key || '%') then 'article body' end,
  case when exists (select 1 from documents d where d.file_key = m.key) then 'document' end,
  case when exists (select 1 from courses c where c.cover_key = m.key) then 'course cover' end,
  case when exists (select 1 from profiles p where p.avatar_key = m.key) then 'avatar' end,
  case when exists (select 1 from course_lessons l where l.file_key = m.key or l.body like '%' || m.key || '%') then 'lesson' end
], null)`;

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
  }>(sql`
    select m.id, m.bucket, m.key, m.mime, m.size, m.width, m.height, m.alt, m.created_at,
      u.id as uploader_id, u.name as uploader_name, ${USAGE} as used_in
    from media m left join users u on u.id = m.uploaded_by
    where ${filters(o)}
    order by ${order}
    limit ${PAGE + 1} offset ${(o.page - 1) * PAGE}`);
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
  return { rows: list.slice(0, PAGE), hasNext: list.length > PAGE };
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
