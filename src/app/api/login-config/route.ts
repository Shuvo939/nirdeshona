import { googleClientId, googleEnabled } from "@/lib/auth/google";
import { json } from "@/lib/http";

/** What the login popup needs to know (pages are cached, so it asks at open time). Public values only. */
export async function GET() {
  const res = json({
    google: googleEnabled(),
    googleClientId: googleClientId(),
  });
  res.headers.set("cache-control", "no-store");
  return res;
}
