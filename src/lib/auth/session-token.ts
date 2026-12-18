/** The session token from a Cookie header (the signed `token.signature` value). */
export function sessionTokenFrom(cookie: string | null | undefined): string | null {
  for (const part of (cookie ?? "").split(/;\s*/)) {
    const i = part.indexOf("=");
    const name = part.slice(0, i);
    if (name === "nd.session_token" || name === "__Secure-nd.session_token") {
      const v = decodeURIComponent(part.slice(i + 1));
      const token = v.split(".")[0];
      return token || null;
    }
  }
  return null;
}

