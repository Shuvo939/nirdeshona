/*
 * The real board MCQs of each HSC ICT lesson, from the board packs and content/ict/board-map.txt:
 *   public/vendor/ict-board/<chapter>-<lesson>.json   what the lesson's "asked in board exams" deck fetches
 *   src/lib/ict/content/board.ts               how many each lesson has
 * Run after changing a board pack or the map: node scripts/ict/board.mjs
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const PACKS = "content/packs/hsc/ict";
const BOARD = { dhaka: "ঢাকা", rajshahi: "রাজশাহী", cumilla: "কুমিল্লা", jashore: "যশোর", chattogram: "চট্টগ্রাম", barishal: "বরিশাল", sylhet: "সিলেট", dinajpur: "দিনাজপুর", mymensingh: "ময়মনসিংহ" };
const bn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
export const paper = (b) => (b.name === "madrasah" ? `আলিম ${bn(b.year)}` : BOARD[b.name] ? `${BOARD[b.name]} বোর্ড ${bn(b.year)}` : `সকল বোর্ড ${bn(b.year)}`);

export function build() {
  const byChapter = {};
  for (const f of readdirSync(PACKS).filter((x) => /^board-.*\.json$/.test(x)).sort()) {
    const p = JSON.parse(readFileSync(`${PACKS}/${f}`, "utf8"));
    for (const q of p.questions) {
      // A flawed question of the real paper (every option gets the mark) stays in its paper only: it teaches nothing in a lesson.
      if (Array.isArray(q.answer)) continue;
      const c = "১২৩৪৫৬".indexOf(/অধ্যায় ([১-৬])/.exec(q.path.join(" "))[1]) + 1;
      const from = [...new Set((q.board ?? [p.board]).map(paper))];
      (byChapter[c] ??= []).push({ q: q.q.trim(), options: q.options, a: q.answer, why: q.explain, from });
    }
  }
  const files = {};
  const seen = new Set();
  for (const line of readFileSync("content/ict/board-map.txt", "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const [ch, slug, ...ns] = line.split(" ");
    const key = `${ch}/${slug}`;
    const out = [];
    for (const n of ns.map(Number)) {
      if (seen.has(`${ch}:${n}`)) throw new Error(`${ch} question ${n} is placed twice`);
      seen.add(`${ch}:${n}`);
      const q = byChapter[ch.slice(2)]?.[n - 1];
      if (!q) throw new Error(`${ch} has no question ${n}`);
      // The same question asked in more than one paper is shown once, with every paper.
      const same = out.find((x) => x.q === q.q && x.options[x.a] === q.options[q.a]);
      if (same) same.from = [...new Set([...same.from, ...q.from])];
      else out.push({ ...q });
    }
    files[key] = out;
  }
  for (const [c, qs] of Object.entries(byChapter)) for (let i = 1; i <= qs.length; i++) if (!seen.has(`ch${c}:${i}`)) throw new Error(`ch${c} question ${i} has no lesson`);
  return files;
}

if (process.argv[1]?.endsWith("board.mjs")) {
  const files = build();
  const dir = "public/vendor/ict-board";
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const [k, v] of Object.entries(files)) writeFileSync(`${dir}/${k.replace("/", "-")}.json`, JSON.stringify(v));
  const rows = Object.entries(files).map(([k, v]) => `  "${k}": ${v.length},`);
  writeFileSync("src/lib/ict/content/board.ts", `// Written by scripts/ict/board.mjs: how many real board MCQs each lesson has (the questions are in public/vendor/ict-board).\nexport const BOARD_COUNT: Record<string, number> = {\n${rows.join("\n")}\n};\n`);
  console.log(Object.keys(files).length, "lessons,", Object.values(files).flat().length, "questions");
}
