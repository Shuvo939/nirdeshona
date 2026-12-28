import "server-only";

import { sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { paged, totalRows } from "@/lib/db/paged";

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
 * Markdown and JSON (bodies, questions, exercises, lesson resources) are matched by substring:
 * a link to the public URL or /api/media/<key> contains the key. Keys are random UUIDs, so a
 * substring match cannot hit another file. Keep this list, WHERE_USED and rewriteMediaKey in step.
 */
const like = (col: SQL, k: SQL) => sql`${col} like '%' || ${k} || '%'`;
function usageOf(k: SQL) {
  return sql`array_remove(array[
  case when exists (select 1 from articles a where a.cover_key = ${k}) then 'article cover' end,
  case when exists (select 1 from articles a where ${like(sql`a.body`, k)}) then 'blog post' end,
  case when exists (select 1 from documents d where d.file_key = ${k}) then 'document' end,
  case when exists (select 1 from courses c where c.cover_key = ${k} or ${like(sql`c.description`, k)}) then 'course' end,
  case when exists (select 1 from course_lessons l where l.file_key = ${k} or l.video_url = ${k} or ${like(sql`l.body`, k)} or ${like(sql`l.resources::text`, k)}) then 'lesson' end,
  case when exists (select 1 from profiles p where p.avatar_key = ${k}) or exists (select 1 from users u where ${like(sql`u.image`, k)}) then 'avatar' end,
  case when exists (select 1 from questions q where ${like(sql`q.stem`, k)} or ${like(sql`coalesce(q.explanation, '')`, k)}) then 'question' end,
  case when exists (select 1 from exercises e where ${like(sql`e.data::text`, k)} or ${like(sql`coalesce(e.explanation, '')`, k)}) then 'exercise' end,
  case when exists (select 1 from help_articles h where ${like(sql`h.body`, k)}) then 'help article' end,
  case when exists (select 1 from tutor_profiles t where t.doc_key = ${k}) then 'tutor document' end
], null)`;
}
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
  const k = sql`${key}`;
  const rows = await db.execute<{ label: string; title: string; href: string }>(sql`
    (select case when a.cover_key = ${k} then 'Blog post cover' else 'Blog post' end as label, a.title, '/admin/blog/' || a.id || '/edit' as href
       from articles a where a.cover_key = ${k} or ${like(sql`a.body`, k)} limit 10)
    union all (select 'Document', d.title_en, '/admin/documents/' || d.id from documents d where d.file_key = ${k} limit 5)
    union all (select 'Course', c.title, '/admin/courses/' || c.id from courses c where c.cover_key = ${k} or ${like(sql`c.description`, k)} limit 5)
    union all (select 'Lesson', l.title, '/admin/courses/' || l.course_id || '/lessons/' || l.id from course_lessons l
       where l.file_key = ${k} or l.video_url = ${k} or ${like(sql`l.body`, k)} or ${like(sql`l.resources::text`, k)} limit 10)
    union all (select 'Avatar', u.name, '/admin/users/' || u.id from users u left join profiles p on p.user_id = u.id
       where p.avatar_key = ${k} or ${like(sql`u.image`, k)} limit 5)
    union all (select 'Question', left(regexp_replace(regexp_replace(q.stem, '![[][^]]*[]][(][^)]*[)]', '', 'g'), '[[:space:]]+', ' ', 'g'), 80), '/admin/questions/' || q.id from questions q
       where ${like(sql`q.stem`, k)} or ${like(sql`coalesce(q.explanation, '')`, k)} limit 10)
    union all (select 'Exercise', e.title, '/admin/exercises/' || e.id from exercises e where ${like(sql`e.data::text`, k)} or ${like(sql`coalesce(e.explanation, '')`, k)} limit 5)
    union all (select 'Help article', h.title, '/admin/help/' || h.id from help_articles h where ${like(sql`h.body`, k)} limit 5)
    union all (select 'Tutor document', u.name, '/admin/users/' || u.id from tutor_profiles t join users u on u.id = t.user_id where t.doc_key = ${k} limit 5)`);
  return [...rows].slice(0, 30).map((r) => ({ label: r.label, title: r.title || "(untitled)", href: r.href }));
}

/** Total bytes of stored files, for the storage alert (admin home and the media page). */
export async function storedBytes(): Promise<number> {
  const [row] = [...(await db.execute<{ bytes: number }>(sql`select coalesce(sum(size), 0)::bigint as bytes from media`))];
  return Number(row?.bytes ?? 0);
}
