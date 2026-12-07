/** h:mm:ss or m:ss for durations (safe for client and server). */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

/** Human duration: "৩ মিনিট ২০ সেকেন্ড" / "3 min 20 s". */
export function humanDuration(ms: number, locale: string): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  const bn = locale === "bn";
  const d = (n: number) => (bn ? String(n).replace(/\d/g, (x) => "০১২৩৪৫৬৭৮৯"[Number(x)]) : String(n));
  if (m === 0) return bn ? `${d(s)} সেকেন্ড` : `${s} s`;
  if (s === 0) return bn ? `${d(m)} মিনিট` : `${m} min`;
  return bn ? `${d(m)} মিনিট ${d(s)} সেকেন্ড` : `${m} min ${s} s`;
}

/** Compact duration for tight spaces: "১ মি ২১ সে" / "1 min 21 sec". */
export function shortDuration(ms: number, locale: string): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const bn = locale === "bn";
  const d = (n: number) => (bn ? String(n).replace(/\d/g, (x) => "০১২৩৪৫৬৭৮৯"[Number(x)]) : String(n));
  const parts: string[] = [];
  if (h) parts.push(bn ? `${d(h)} ঘ` : `${h} hr`);
  if (m) parts.push(bn ? `${d(m)} মি` : `${m} min`);
  if (s || parts.length === 0) parts.push(bn ? `${d(s)} সে` : `${s} sec`);
  return parts.join(" ");
}
