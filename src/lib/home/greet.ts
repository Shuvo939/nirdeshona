/**
 * Greeting for the time of day in Bangladesh: morning 5–12, noon 12–15, afternoon 15–18, evening
 * 18–21. From 9 pm to 5 am there is no "good night" (in Bengali that is a goodbye), so a welcome.
 */
export function greet(M: { morning: string; noon: string; afternoon: string; evening: string; night: string }, now: number) {
  const h = new Date(now + 6 * 3600_000).getUTCHours();
  if (h >= 5 && h < 12) return M.morning;
  if (h >= 12 && h < 15) return M.noon;
  if (h >= 15 && h < 18) return M.afternoon;
  if (h >= 18 && h < 21) return M.evening;
  return M.night;
}
