import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getWriter } from "@/lib/blog/queries";
import { BLOG_UPLOAD_FOLDER, canWrite } from "@/lib/blog/rules";
import { db } from "@/lib/db";
import { media } from "@/lib/db/schema";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { getDict } from "@/lib/i18n/dict";
import { logImageReview, requestLocale, screenImage } from "@/lib/moderation";
import { makeKey, putObject, sniffMatches, validateFile, type BucketKind } from "@/lib/storage/r2";
import { publicUrl } from "@/lib/storage/url";

/*
 * Uploads go through the Worker into R2 (multipart form: file, folder, bucket).
 * Students may upload only their avatar; staff (editor+) may upload content files.
 * Type, size and magic bytes are checked before storing; every file gets a `media` row.
 */
const STAFF_FOLDERS = new Set(["articles", "documents", "questions", "quotes", "misc", "past-papers", "circulars", "notices"]);
// Teachers build courses, so they may upload course covers and lesson files.
const TEACHER_FOLDERS = new Set(["courses", "question-sources", "questions"]);
// Anyone signed in may send a tutor verification document; it always goes to the private bucket.
const TUTOR_DOCS = "tutor-docs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("normal", `upload:${user.id}`)) return tooMany();

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const folder = String(form?.get("folder") ?? "misc");
  const isTutorDoc = folder === TUTOR_DOCS;
  const kind: BucketKind = isTutorDoc || form?.get("bucket") === "private" ? "private" : "public";
  if (!(file instanceof File)) return json({ error: "no_file" }, 400);

  // A member's own profile pictures: the avatar and the cover (same rules: images only, checked).
  const isAvatar = folder === "avatars" || folder === "covers";
  // Approved blog writers may upload cover and inline images for their posts.
  const blogWriter = folder === BLOG_UPLOAD_FOLDER && canWrite({ role: user.role, writerSince: (await getWriter(user.id))?.writerSince ?? null });
  // Ad images and videos: owners only (they run the ads). Video goes nowhere else.
  const adImage = folder === "ads" && roleAtLeast(user.role, "super_admin") && (file.type.startsWith("image/") || file.type.startsWith("video/"));
  if (file.type.startsWith("video/") && !adImage) return json({ error: "bad_type" }, 400);
  if (!isAvatar && !isTutorDoc && !blogWriter && !adImage && !(STAFF_FOLDERS.has(folder) && roleAtLeast(user.role, "editor")) && !(TEACHER_FOLDERS.has(folder) && roleAtLeast(user.role, "teacher")))
    return json({ error: "forbidden" }, 403);
  // Writers upload images only (no PDFs or documents).
  if (blogWriter && !roleAtLeast(user.role, "editor") && !file.type.startsWith("image/")) return json({ error: "bad_type" }, 400);

  // Tutor documents: a photo or PDF of an ID or student card, nothing else.
  if (isTutorDoc && !(file.type.startsWith("image/") || file.type === "application/pdf")) return json({ error: "bad_type" }, 400);
  const problem = validateFile(file.type, file.size, isAvatar);
  if (problem) return json({ error: problem }, 400);
  const body = await file.arrayBuffer();
  if (!sniffMatches(file.type, new Uint8Array(body.slice(0, 16)))) return json({ error: "type_mismatch" }, 400);

  // Member images that become public (avatars, blog images) pass the image check first; staff are trusted.
  const checked = kind === "public" && file.type.startsWith("image/") && !roleAtLeast(user.role, "editor") ? await screenImage(user.id, body, file.type) : null;
  if (checked?.status === "block") return json({ error: "image_blocked", message: getDict(await requestLocale()).moderation.imageBlocked }, 422);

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
    .values({ bucket: kind, key, mime: file.type, size: file.size, width, height, alt: String(form?.get("alt") ?? "") || null, uploadedBy: user.id, moderation: checked?.status ?? null })
    .returning({ id: media.id });
  if (checked?.status === "review") await logImageReview(user.id, row.id);
  return json({ id: row.id, key, url: kind === "public" ? publicUrl(key) : null, name: file.name, size: file.size, mime: file.type });
}
