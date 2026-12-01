import "server-only";

import { env } from "@/lib/env";

/** The Google button shows only when the server can complete a Google sign-in. */
export function googleEnabled(): boolean {
  return !!env("GOOGLE_CLIENT_ID") && !!env("GOOGLE_CLIENT_SECRET");
}
