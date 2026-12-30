import "server-only";

export const REPO = "https://github.com/Shuvo939/nirdeshona";
/** What anyone sees at the repository's address: the texts and answers of built-in courses are in it. */
export type RepoSeen = "public" | "private" | "unknown";

export async function repoSeen(): Promise<RepoSeen> {
  try {
    // Asked as a stranger, without any key: 404 is what a stranger gets for a private one.
    const res = await fetch(REPO.replace("github.com/", "api.github.com/repos/"), { headers: { accept: "application/vnd.github+json", "user-agent": "admin-check" }, signal: AbortSignal.timeout(3000), next: { revalidate: 900 } });
    return res.status === 200 ? "public" : res.status === 404 ? "private" : "unknown";
  } catch {
    return "unknown";
  }
}
