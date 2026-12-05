/** 0 (weak) … 3 (strong). A simple, dependency-free estimate for the strength meter. */
const COMMON = ["password", "12345678", "123456789", "1234567890", "qwerty", "qwertyuiop", "11111111", "abc12345", "iloveyou", "bangladesh", "nirdeshona", "password1", "admin123"];

export function passwordScore(pw: string): 0 | 1 | 2 | 3 {
  if (pw.length < 8) return 0;
  const lower = pw.toLowerCase();
  if (COMMON.some((c) => lower.includes(c)) || /^(.)\1+$/.test(pw) || /^(?:0123|1234|2345|3456|4567|5678|6789|abcd)/i.test(pw)) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /[0-9০-৯]/, /[^A-Za-z0-9০-৯]/].filter((r) => r.test(pw)).length;
  let score = 0;
  if (kinds >= 2) score++;
  if (kinds >= 3 || pw.length >= 14) score++;
  if (pw.length >= 12 && kinds >= 3) score++;
  return Math.min(3, Math.max(score, kinds >= 2 ? 1 : 0)) as 0 | 1 | 2 | 3;
}
