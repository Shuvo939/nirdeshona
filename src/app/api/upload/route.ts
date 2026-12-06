import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { media } from "@/lib/db/schema";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { makeKey, putObject, sniffMatches, validateFile, type BucketKind } from "@/lib/storage/r2";
import { publicUrl } from "@/lib/storage/url";

/*
 * Uploads go through the Worker into R2 (multipart form: file, folder, bucket).
 * Students may upload only their avatar; staff (editor+) may upload content files.
 * Type, size and magic bytes are checked before storing; every file gets a `media` row.
 */
const STAFF_FOLDERS = new Set(["articles", "documents", "questions", "quotes", "misc"]);
// Teachers build courses, so they may upload course covers and lesson files.
const TEACHER_FOLDERS = new Set(["courses"]);

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("normal", `upload:${user.id}`)) return tooMany();

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const folder = String(form?.get("folder") ?? "misc");
  const kind: BucketKind = form?.get("bucket") === "private" ? "private" : "public";
  if (!(file instanceof File)) return json({ error: "no_file" }, 400);

  const isAvatar = folder === "avatars";
  if (!isAvatar && !(STAFF_FOLDERS.has(folder) && roleAtLeast(user.role, "editor")) && !(TEACHER_FOLDERS.has(folder) && roleAtLeast(user.role, "teacher")))
    return json({ error: "forbidden" }, 403);

  const problem = validateFile(file.type, file.size, isAvatar);
  if (problem) return json({ error: problem }, 400);
  const body = await file.arrayBuffer();
  if (!sniffMatches(file.type, new Uint8Array(body.slice(0, 16)))) return json({ error: "type_mismatch" }, 400);

  const key = makeKey(folder, file.type);
  try {
    await putObject(kind, key, body, file.type);
  } catch (err) {
    console.error("[upload]", err);
    return json({ error: "storage_unavailable" }, 503);
  }
  const width = Number(form?.get("width")) || null;
  const height = Number(form?.get("height")) || null;
  const [row] = await db
    .insert(media)
    .values({ bucket: kind, key, mime: file.type, size: file.size, width, height, alt: String(form?.get("alt") ?? "") || null, uploadedBy: user.id })
    .returning({ id: media.id });
  return json({ id: row.id, key, url: kind === "public" ? publicUrl(key) : null, name: file.name, size: file.size, mime: file.type });
}
