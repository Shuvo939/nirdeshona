import { createCaptcha } from "@/lib/captcha";
import { json } from "@/lib/http";

// A fresh challenge each call; never cached.
export async function GET() {
  const c = await createCaptcha();
  const res = json(c);
  res.headers.set("cache-control", "no-store");
  return res;
}
