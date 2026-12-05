import "server-only";

import { env } from "@/lib/env";

/** The Google button shows only when the server can complete a Google sign-in. */
export function googleEnabled(): boolean {
  return !!env("GOOGLE_CLIENT_ID") && !!env("GOOGLE_CLIENT_SECRET");
}

/** The public OAuth client ID for Google's own sign-in button, or null when Google sign-in is off. */
export function googleClientId(): string | null {
  return googleEnabled() ? (env("GOOGLE_CLIENT_ID") ?? null) : null;
}
