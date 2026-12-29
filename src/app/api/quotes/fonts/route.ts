import { json } from "@/lib/http";
import { studioFonts } from "@/lib/quotes/studio/fonts";

/** Fonts for quote pictures switched on in the admin: the same for everyone, asked when the studio opens. */
export async function GET() {
  const fonts = await studioFonts().catch(() => null);
  if (!fonts) return json({ error: "failed" }, 503);
  const res = json({ fonts });
  res.headers.set("cache-control", "public, max-age=300, s-maxage=1800");
  return res;
}
