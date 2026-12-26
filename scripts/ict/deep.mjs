/*
 * The "deeper" part of every HSC ICT lesson (more explanation, worked examples, tips, how the exam asks it, written
 * answers), written as plain text in content/ict/deep/ch<N>.txt and turned into src/lib/ict/content/deep/ch<N>.ts.
 * Run after editing the text: node scripts/ict/deep.mjs   (deep.test.ts fails when the two differ)
 *
 *   @lesson-slug
 *   !md                       Markdown until the next marker
 *   !def term | English       the definition on the next lines
 *   !table caption            rows "a | b | c", the first is the head
 *   !formula title | $expr$   optional "part = meaning" lines
 *   !ex title                 "given: …", steps "- …", "ans: …"
 *   !code c caption           code until the next marker (c, python, sql); a first line "input: 5 3" is its input
 *   !sql preset caption      SQL lab on a starting database (students, school, shop, enroll, empty)
 *   !view caption             HTML shown as code with its result
 *   !memory                   a way to remember it
 *   !tricks / !exam / !mist   items "- …"
 *   !w                        written questions: "2? question" (the marks), then the answer
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

export function parse(text, name) {
  const out = {};
  let lesson = null;
  let cur = null;
  const fail = (m) => {
    throw new Error(`${name}: ${m}`);
  };
  const items = (lines, where) => {
    const v = [];
    for (const l of lines) {
      if (l.startsWith("- ")) v.push(l.slice(2).trim());
      else if (l.trim()) v.length ? (v[v.length - 1] += ` ${l.trim()}`) : fail(`${where}: a list must start with "- "`);
    }
    return v.length ? v : fail(`${where}: empty list`);
  };
  const close = () => {
    if (!cur) return;
    const { kind, arg, lines } = cur;
    const body = lines.join("\n").trim();
    const where = `${lesson} !${kind}`;
    const L = out[lesson];
    const add = (b) => L.blocks.push(b);
    if (kind === "md") add({ t: "md", md: body || fail(`${where}: empty`) });
    else if (kind === "memory") add({ t: "memory", md: body });
    else if (kind === "tip" || kind === "warn" || kind === "note") add({ t: kind, md: body });
    else if (kind === "def") add({ t: "def", term: arg.split("|")[0].trim(), en: arg.split("|")[1]?.trim(), md: body });
    else if (kind === "table") {
      const rows = lines.filter((l) => l.trim()).map((l) => l.split(" | ").map((c) => c.trim()));
      if (rows.some((r) => r.length !== rows[0].length)) fail(`${where}: rows of different lengths: ${rows.find((r) => r.length !== rows[0].length).join(" / ")}`);
      add({ t: "table", ...(arg && { caption: arg }), rows });
    } else if (kind === "formula") {
      const [title, expr] = arg.split(" | ");
      const parts = lines.filter((l) => l.includes(" = ")).map((l) => [l.slice(0, l.indexOf(" = ")).trim(), l.slice(l.indexOf(" = ") + 3).trim()]);
      add({ t: "formula", title, expr: expr ?? fail(`${where}: no formula`), ...(parts.length && { parts }) });
    } else if (kind === "ex") {
      const given = lines.find((l) => l.startsWith("given:"))?.slice(6).trim() ?? fail(`${where}: no given`);
      const answer = lines.find((l) => l.startsWith("ans:"))?.slice(4).trim() ?? fail(`${where}: no ans`);
      add({ t: "example", title: arg, given, steps: items(lines.filter((l) => !/^(given|ans):/.test(l)), where), answer });
    } else if (kind === "code") {
      const [lang, ...cap] = arg.split(" ");
      const input = lines[0]?.startsWith("input:") ? lines.shift().slice(6).trim() : "";
      add({ t: "code", lang, ...(input && { input }), code: lines.join("\n").replace(/^\n+|\s+$/g, ""), ...(cap.length && { caption: cap.join(" ") }) });
    } else if (kind === "sql") {
      const [preset, ...cap] = arg.split(" ");
      add({ t: "lab", lab: "sql", props: { preset, sql: body }, caption: cap.join(" ") });
    } else if (kind === "view") add({ t: "figure", fig: "html-view", props: { html: body, caption: arg } });
    else if (kind === "tricks" || kind === "exam") add({ t: kind, items: items(lines, where) });
    else if (kind === "mist") L.mistakes.push(...items(lines, where));
    else if (kind === "w") {
      const qs = [];
      for (const l of lines) {
        const m = /^([1-4])\? (.+)$/.exec(l);
        if (m) qs.push({ q: m[2].trim(), a: "", m: Number(m[1]) });
        else if (qs.length) qs[qs.length - 1].a += `${l}\n`;
      }
      for (const q of qs) q.a = q.a.trim() || fail(`${where}: no answer to ${q.q}`);
      add({ t: "written", items: qs });
    } else fail(`${where}: unknown marker`);
    cur = null;
  };
  for (const line of text.replace(/\r/g, "").split("\n")) {
    if (line.startsWith("@")) {
      close();
      lesson = line.slice(1).trim();
      if (out[lesson]) fail(`${lesson} is there twice`);
      out[lesson] = { blocks: [], mistakes: [] };
    } else if (/^!(?!\[)/.test(line)) {
      close();
      const [k, ...rest] = line.slice(1).split(" ");
      cur = { kind: k, arg: rest.join(" ").trim(), lines: [] };
    } else cur?.lines.push(line);
  }
  close();
  return out;
}
export const FILES = () => readdirSync("content/ict/deep").filter((f) => /^ch\d\.txt$/.test(f)).sort();
export const render = (f) => {
  const n = f[2];
  return `// Written by scripts/ict/deep.mjs from content/ict/deep/${f}. Edit the text file, not this one.\nimport type { ChapterDeep } from "./types";\n\nexport const deep${n}: ChapterDeep = ${JSON.stringify(parse(readFileSync(`content/ict/deep/${f}`, "utf8"), f), null, 1)};\n`;
};
if (process.argv[1]?.endsWith("deep.mjs"))
  for (const f of FILES()) {
    const s = render(f);
    writeFileSync(`src/lib/ict/content/deep/${f.replace(".txt", ".ts")}`, s);
    console.log(f, (s.match(/^ "[a-z0-9-]+": \{/gm) ?? []).length, "lessons", Math.round(s.length / 1024), "k characters");
  }
