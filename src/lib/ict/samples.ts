/*
 * The studio's sample programs: text files in public/code-samples, one for each language, fetched when somebody looks for one.
 *
 *   ## group            the topic (or chapter) the next samples belong to
 *   # title             a sample; the English title after " | "
 *   ? something to try
 *   < a line of input
 *   @ style.css         the next lines are this file (without it: the main file)
 */
import { INPUT, MAIN, type PFile, type ProjectKind } from "./studio";

export type CodeSample = { id: string; kind: ProjectKind; group: string; groupEn: string; title: string; titleEn: string; ask: string; files: PFile[] };

const two = (s: string) => {
  const [a, b] = s.split(" | ");
  return [a.trim(), (b ?? a).trim()] as const;
};

export function parseSamples(kind: ProjectKind, text: string): CodeSample[] {
  const out: CodeSample[] = [];
  let group = ["", ""] as readonly [string, string];
  let now: (CodeSample & { input: string[] }) | null = null;
  let file: PFile | null = null;
  const end = () => {
    if (!now) return;
    const { input, ...s } = now;
    for (const f of s.files) f.code = `${f.code.replace(/^\n+|\s+$/g, "")}\n`;
    if (input.length) s.files.push({ name: INPUT, code: input.join("\n") });
    out.push(s);
    now = null;
  };
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (line.startsWith("## ")) {
      end();
      group = two(line.slice(3));
    } else if (line.startsWith("# ") && !(kind === "python" && file && !/ \| /.test(line))) {
      end();
      const [title, titleEn] = two(line.slice(2));
      file = null;
      now = { id: `${kind}-${titleEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`, kind, group: group[0], groupEn: group[1], title, titleEn, ask: "", files: [], input: [] };
    } else if (!now) continue;
    else if (!file && line.startsWith("? ")) now.ask = line.slice(2).trim();
    else if (!file && /^< ?/.test(line) && !/^<[!a-z]/i.test(line)) now.input.push(line.replace(/^< ?/, ""));
    else if (line.startsWith("@ ") && /^@ [\w.\-]+$/.test(line)) now.files.push((file = { name: line.slice(2).trim(), code: "" }));
    else if (file) file.code += `${line}\n`;
    else if (line.trim()) now.files.push((file = { name: MAIN[kind], code: `${line}\n` }));
  }
  end();
  return out;
}

/** Title, topic and code all count; every word must be somewhere. */
export function findSamples(list: CodeSample[], q: string): CodeSample[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((s) => {
    const all = `${s.title} ${s.titleEn} ${s.group} ${s.groupEn} ${s.ask} ${s.files.map((f) => f.code).join(" ")}`.toLowerCase();
    return words.every((w) => all.includes(w));
  });
}
