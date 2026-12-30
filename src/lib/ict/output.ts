/** Output matches when every line matches with trailing spaces ignored and trailing blank lines dropped. */
export function sameOutput(a: string, b: string): boolean {
  const norm = (s: string) =>
    s
      .replace(/\r/g, "")
      .split("\n")
      .map((l) => l.replace(/\s+$/, ""))
      .join("\n")
      .replace(/\n+$/, "");
  return norm(a) === norm(b);
}
