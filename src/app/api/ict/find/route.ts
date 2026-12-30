import { courseApi } from "@/lib/course-kit/api";
import { json } from "@/lib/http";
import { kitContent } from "@/lib/course-kit/all";
import { findInKit } from "@/lib/course-kit/find";
import { isLocale } from "@/lib/i18n/config";

/** Search inside the course (lessons, labs, challenges by title, terms and text). The same for everyone, so it is cached. */
export const GET = courseApi<unknown>("find GET", async (req) => {
  const u = new URL(req.url);
  const lang = u.searchParams.get("lang") ?? "bn";
  const res = json({ hits: await findInKit(await kitContent("ict", true), (u.searchParams.get("q") ?? "").slice(0, 80), isLocale(lang) ? lang : "bn") });
  res.headers.set("cache-control", "public, max-age=3600, s-maxage=86400");
  return res;
});
