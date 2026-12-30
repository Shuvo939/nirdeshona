import { zip } from "@/lib/browser/zip";

import { pack, wordKit } from "../cv/docx";
import { coverParts, type Cover } from "./cover";

/** The cover page as a Word file: the same words in one centred column, those who give and get it side by side. */
export function coverDocx(c: Cover, kind: string) {
  const p = coverParts(c, kind);
  const base = Math.round(26 * (c.size / 100));
  const color = c.color.slice(1).toUpperCase();
  const { run, para, cell, table } = wordKit(base);
  const page = { w: 11906, h: 16838, side: 1300, top: 1300 };
  const wide = page.w - 2 * page.side;
  const mid = (text: string, size: number, more: { b?: boolean; color?: string } = {}, after = 80) => (text ? para(run(text, { size, ...more }), { align: "center", after }) : "");
  const half = Math.floor(wide / 2);
  const side = (title: string, rows: string[]) => para(run(title, { b: true, color }), { after: 80 }) + rows.map((x) => para(run(x), { after: 20 })).join("");
  const body = [
    mid(p.school, Math.round(base * 1.6), { b: true, color }),
    mid(p.dept, base, {}, 1300),
    mid(p.kind, Math.round(base * 1.9), { b: true }, 300),
    mid(p.title, Math.round(base * 1.25), { b: true, color }, 300),
    ...p.course.map((x) => mid(`${x.label}: ${x.value}`, base)),
    para("", { after: 1500 }),
    table(
      [half, half],
      [cell(half, p.to.length ? side(p.W.toLine, p.to) : para("")) + cell(half, side(p.W.by, [p.by.name, ...p.by.rows.map((x) => `${x.label}: ${x.value}`), ...(p.group.length ? [`${p.W.group}:`, ...p.group] : [])].filter(Boolean)))],
      false,
    ),
    para("", { after: 900 }),
    p.date ? mid(`${p.W.date}: ${p.date}`, base) : para(""),
  ].join("");
  return zip(pack(body, { base, latin: c.font === "tiro" || c.font === "serif" ? "Cambria" : "Calibri", bangla: "Nirmala UI", page, photo: null }));
}
