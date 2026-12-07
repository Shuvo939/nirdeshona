import { getSessionUser } from "@/lib/auth/session";
import { myPractice } from "@/lib/exam/stats";
import { json } from "@/lib/http";

/**
 * The signed-in reader's practice numbers for the card on /exams. Loaded in the browser so the
 * exams list itself stays the same for every visitor and can be served from the edge cache.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ summary: null });
  const p = await myPractice(user.id).catch(() => null);
  const res = json({ summary: p ? { attempts: p.attempts, answered: p.answered, correct: p.correct, streak: p.streak } : null });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
