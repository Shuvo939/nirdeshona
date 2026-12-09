/*
 * Notes export (dashboard → My notes). Pure: builds the file text; the browser saves it.
 * Word gets an HTML document with Word's namespaces — it opens in Word, Google Docs and
 * LibreOffice with headings and line breaks intact, which a .md file does not for most people.
 */

export type ExportNote = { body: string; pinned: boolean; updatedAt: string; lessonTitle: string; moduleTitle: string; courseTitle: string };
export type ExportLabels = { title: string; course: string; lesson: string; updated: string; pinned: string };
export type Format = "txt" | "md" | "doc";

type Group = { course: string; lessons: { lesson: string; module: string; notes: ExportNote[] }[] };

export function groupNotes(notes: ExportNote[]): Group[] {
  const out: Group[] = [];
  for (const n of notes) {
    let g = out.find((x) => x.course === n.courseTitle);
    if (!g) out.push((g = { course: n.courseTitle, lessons: [] }));
    let l = g.lessons.find((x) => x.lesson === n.lessonTitle && x.module === n.moduleTitle);
    if (!l) g.lessons.push((l = { lesson: n.lessonTitle, module: n.moduleTitle, notes: [] }));
    l.notes.push(n);
  }
  return out;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function exportNotes(notes: ExportNote[], format: Format, L: ExportLabels, date: (iso: string) => string, generated: string): string {
  const groups = groupNotes(notes);
  if (format === "txt") {
    const line = "=".repeat(40);
    return [
      L.title,
      generated,
      "",
      ...groups.flatMap((g) => [
        line,
        `${L.course}: ${g.course}`,
        line,
        "",
        ...g.lessons.flatMap((l) => [
          `${L.lesson}: ${l.lesson}${l.module ? ` (${l.module})` : ""}`,
          "-".repeat(30),
          ...l.notes.flatMap((n) => [`${n.pinned ? `[${L.pinned}] ` : ""}${n.body}`, `— ${L.updated}: ${date(n.updatedAt)}`, ""]),
        ]),
      ]),
    ]
      .join("\r\n")
      .trimEnd();
  }
  if (format === "md") {
    return [
      `# ${L.title}`,
      `_${generated}_`,
      "",
      ...groups.flatMap((g) => [
        `## ${g.course}`,
        "",
        ...g.lessons.flatMap((l) => [
          `### ${l.lesson}`,
          l.module ? `_${l.module}_\n` : "",
          ...l.notes.flatMap((n) => [`${n.pinned ? "📌 " : ""}${n.body.replace(/\n/g, "  \n")}`, "", `<sub>${L.updated}: ${date(n.updatedAt)}</sub>`, "", "---", ""]),
        ]),
      ]),
    ]
      .join("\n")
      .trimEnd();
  }
  const body = groups
    .map(
      (g) =>
        `<h2>${esc(g.course)}</h2>` +
        g.lessons
          .map(
            (l) =>
              `<h3>${esc(l.lesson)}</h3>${l.module ? `<p class="m">${esc(l.module)}</p>` : ""}` +
              l.notes
                .map((n) => `<div class="n"><p>${n.pinned ? `<b>📌 ${esc(L.pinned)}</b><br>` : ""}${esc(n.body).replace(/\n/g, "<br>")}</p><p class="d">${esc(L.updated)}: ${esc(date(n.updatedAt))}</p></div>`)
                .join(""),
          )
          .join(""),
    )
    .join("");
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(L.title)}</title>
<style>body{font-family:'Hind Siliguri','Nirmala UI',Calibri,sans-serif;font-size:12pt;line-height:1.5}h1{font-size:22pt;margin:0}h2{font-size:16pt;border-bottom:1px solid #999;padding-bottom:4pt;margin-top:18pt}h3{font-size:13pt;margin:12pt 0 2pt}.m,.d,.g{color:#666;font-size:9.5pt;margin:0 0 6pt}.n{border-left:3pt solid #ccc;padding-left:8pt;margin:6pt 0 10pt}</style></head>
<body><h1>${esc(L.title)}</h1><p class="g">${esc(generated)}</p>${body}</body></html>`;
}

export const MIME: Record<Format, string> = { txt: "text/plain;charset=utf-8", md: "text/markdown;charset=utf-8", doc: "application/msword" };

/** Safe file name from a title: keeps letters of any script, drops path characters. */
export function fileName(title: string, ext: Format): string {
  const base = title.replace(/[\/:*?"<>|\n\r]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "notes";
  return `${base}.${ext}`;
}
