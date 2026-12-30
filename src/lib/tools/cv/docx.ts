import { zip, type ZipEntry } from "@/lib/browser/zip";

import { lines, shownSections, tagsOf, usedFact, usedItem, type Doc, type Section } from "./model";
import { marginOf, sheetOf } from "./paper";
import { ink } from "./color";
import { lookOf } from "./templates";
import { headOf, PRINT } from "./words";

/*
 * The same document as a Word file, for those who must send .docx or want to go on in Word. One plain
 * column in the template's colour: it opens the same way everywhere and machines read it well.
 * Bangla goes in as Unicode with a complex-script font, so Word joins the letters itself.
 */
const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Run = { b?: boolean; i?: boolean; color?: string; /** Half points. */ size?: number };
type Para = { align?: "center" | "right" | "both"; before?: number; after?: number; bullet?: boolean; keep?: boolean; line?: string; rightTab?: number; style?: string; /** Every line but the first stands this far in (a list of references). */ hang?: number };


/** Words, paragraphs and tables in Word's own language. `base`: the letter size in half points; `gap`: 1 is the usual space. */
export function wordKit(base: number, gap = 1) {
  const run = (text: string, r: Run = {}) => {
    const size = r.size ?? base;
    const props = `${r.b ? "<w:b/><w:bCs/>" : ""}${r.i ? "<w:i/><w:iCs/>" : ""}${r.color ? `<w:color w:val="${r.color}"/>` : ""}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`;
    return text.split("\t").map((part, n) => `<w:r><w:rPr>${props}</w:rPr>${n ? "<w:tab/>" : ""}<w:t xml:space="preserve">${esc(part)}</w:t></w:r>`).join("");
  };
  const para = (runs: string, p: Para = {}) =>
    `<w:p><w:pPr>${p.style ? `<w:pStyle w:val="${p.style}"/>` : ""}${p.keep ? "<w:keepNext/>" : ""}${p.bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ""}${p.line ? `<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="3" w:color="${p.line}"/></w:pBdr>` : ""}${p.rightTab ? `<w:tabs><w:tab w:val="right" w:pos="${p.rightTab}"/></w:tabs>` : ""}<w:spacing w:before="${Math.round((p.before ?? 0) * gap)}" w:after="${Math.round((p.after ?? 0) * gap)}"/>${p.hang ? `<w:ind w:left="${p.hang}" w:hanging="${p.hang}"/>` : ""}${p.align ? `<w:jc w:val="${p.align}"/>` : ""}</w:pPr>${runs}</w:p>`;
  const cell = (w: number, inner: string, shade = "") => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : ""}</w:tcPr>${inner}</w:tc>`;
  const table = (widths: number[], rows: string[], lined: boolean) =>
    `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/>${lined ? `<w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="A3A3A3"/>`).join("")}</w:tblBorders>` : ""}<w:tblLayout w:type="fixed"/>${lined ? '<w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar>' : ""}</w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows.map((r) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r}</w:tr>`).join("")}</w:tbl>`;
  return { run, para, cell, table };
}

type Pack = { base: number; latin: string; bangla: string; page: { w: number; h: number; side: number; top: number; /** Where the four are not two alike. */ right?: number; bottom?: number }; /** A number at the foot of every page. */ foot?: boolean; photo: { ext: "png" | "jpeg"; /** Base64. */ data: string } | null };
/** The parts of a .docx round its words. */
export function pack(body: string, { base, latin, bangla, page, photo, foot }: Pack): ZipEntry[] {
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
  const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const ext = photo?.ext ?? "jpeg";
  const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const files: ZipEntry[] = [
    { name: "[Content_Types].xml", data: `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="${ext}" ContentType="image/${ext}"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>${foot ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ""}</Types>` },
    { name: "_rels/.rels", data: `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>` },
    { name: "word/_rels/document.xml.rels", data: `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rIdNum" Type="${REL}/numbering" Target="numbering.xml"/><Relationship Id="rIdSet" Type="${REL}/settings" Target="settings.xml"/>${photo ? `<Relationship Id="rIdPhoto" Type="${REL}/image" Target="media/photo.${ext}"/>` : ""}${foot ? `<Relationship Id="rIdFoot" Type="${REL}/footer" Target="footer1.xml"/>` : ""}</Relationships>` },
    // Without this Word opens it in its old "compatibility mode".
    { name: "word/settings.xml", data: `${XML}<w:settings ${NS}><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>` },
    { name: "word/styles.xml", data: `${XML}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${latin}" w:hAnsi="${latin}" w:eastAsia="${latin}" w:cs="${bangla}"/><w:sz w:val="${base}"/><w:szCs w:val="${base}"/><w:lang w:val="en-GB" w:eastAsia="en-GB" w:bidi="bn-BD"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style></w:styles>` },
    { name: "word/numbering.xml", data: `${XML}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="240"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>` },
    { name: "word/document.xml", data: `${XML}<w:document ${NS}><w:body>${body}<w:sectPr>${foot ? '<w:footerReference w:type="default" r:id="rIdFoot"/>' : ""}<w:pgSz w:w="${page.w}" w:h="${page.h}"/><w:pgMar w:top="${page.top}" w:right="${page.right ?? page.side}" w:bottom="${page.bottom ?? page.top}" w:left="${page.side}" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>` },
  ];
  if (foot) files.push({ name: "word/footer1.xml", data: `${XML}<w:ftr ${NS}><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>` });
  if (photo) files.push({ name: `word/media/photo.${ext}`, data: Uint8Array.from(atob(photo.data), (c) => c.charCodeAt(0)) });
  return files;
}

export function docxFiles(d: Doc): ZipEntry[] {
  const t = lookOf(d);
  const bare = t.head === "none";
  const twips = (mm: number) => Math.round((mm / 25.4) * 1440);
  const sheet = sheetOf(d.look);
  const m = marginOf(d.look, t);
  const PAGE = { w: twips(sheet.w), h: twips(sheet.h), side: twips(m.left), right: twips(m.right), top: twips(m.top), bottom: twips(m.bottom) };
  const WIDE = PAGE.w - PAGE.side - PAGE.right;
  const color = ink(d.look.color || t.color).slice(1).toUpperCase();
  const P = PRINT[d.lang];
  const base = Math.round((t.dense ? 20 : bare ? 24 : 21) * (d.look.size / 100));
  const gap = d.look.gap / 100;
  const font = d.look.font || t.font;
  const serif = font === "tiro" || font === "serif";
  const latin = serif ? "Cambria" : "Calibri";
  // Nirmala UI comes with Windows; elsewhere Word picks the system's own Bangla font.
  const bangla = "Nirmala UI";

  const { run, para, cell, table } = wordKit(base, gap);

  const body: string[] = [];
  const p = d.person;
  const center = ["center", "boxed", "double", "banner"].includes(t.head);
  const align = center ? ("center" as const) : undefined;
  // Word cuts the picture itself: a circle out of the middle of the upright photo.
  const round = d.look.photo === "circle";
  const [pw, ph] = (round ? [28, 28] : [25, 30]).map((n) => Math.round(n * 36000 * (d.look.photoSize / 100)));
  const cut = Math.round(100_000 * (1 - 360 / 432));
  const crop = round ? `<a:srcRect t="${Math.round(cut * 0.25)}" b="${Math.round(cut * 0.75)}"/>` : "";
  const shape = round ? "ellipse" : d.look.photo === "soft" ? "roundRect" : "rect";
  const photo = d.look.photo === "none" ? null : /^data:image\/(jpeg|png);base64,(.+)$/.exec(p.photo);
  const pic = photo
    ? `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${pw}" cy="${ph}"/><wp:docPr id="1" name="Photo" descr="${esc(p.name)}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="Photo"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdPhoto"/>${crop}<a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${pw}" cy="${ph}"/></a:xfrm><a:prstGeom prst="${shape}"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
    : "";
  const contact = [p.phone, p.email, p.address, p.link].map((x) => x.trim()).filter(Boolean);
  const who = [
    d.kind === "biodata" ? para(run(P.biodata, { b: true, size: base + 4, color }), { align, after: 80 }) : "",
    para(run(p.name.trim() || " ", { b: true, size: Math.round(base * 1.9), color }), { align, after: 20, style: "Title" }),
    p.headline.trim() ? para(run(p.headline, { size: base + 3, color: "404040" }), { align, after: 40 }) : "",
    contact.length ? para(run(contact.join("  |  "), { size: base - 1, color: "404040" }), { align, after: 40 }) : "",
  ].join("");
  const side = Math.round(pw / 635) + 320;
  if (bare) body.length = 0;
  else if (pic) body.push(table([WIDE - side, side], [cell(WIDE - side, who) + cell(side, para(pic, { align: "right" }))], false));
  else body.push(who);
  if (!bare) body.push(para("", { line: color, after: 60 }));

  const heading = (s: Section) => {
    const title = headOf(s, d.lang);
    if (title) body.push(para(run(title, { b: true, size: base + 3, color }), { before: 200, after: 80, keep: true, line: color, style: "Heading1" }));
  };
  const factRows = (s: Section) => {
    const first = Math.round(WIDE * 0.3);
    body.push(table([first, WIDE - first], s.facts.filter(usedFact).map((f) => cell(first, para(run(f.label, { color: "525252" }))) + cell(WIDE - first, para(run(f.value)))), false));
  };

  if (d.kind === "letter") {
    const l = d.letter;
    const each = (text: string, more: Para = {}) => text.split("\n").forEach((x) => body.push(para(run(x), more)));
    if (l.date.trim()) each(l.date, { after: 160 });
    if (l.to.trim()) each(l.to);
    if (l.subject.trim()) body.push(para(run(`${P.subject}: ${l.subject}`, { b: true }), { before: 200, after: 160 }));
    if (l.hello.trim()) each(l.hello, { after: 120 });
    l.body.split(/\n+/).filter((x) => x.trim()).forEach((x) => body.push(para(run(x.trim()), { after: 140, align: "both" })));
    const [bye, ...under] = l.bye.trim().split("\n");
    if (bye) body.push(para(run(bye), { before: 160, after: 500, keep: true }));
    if (under.length) each(under.join("\n"));
    else body.push(para(run(p.name, { b: true })));
  }

  for (const s of shownSections(d)) {
    if (s.kind === "sign") {
      body.push(para(run(s.text.trim() || P.declare, { i: true }), { before: 300, after: 700, keep: true }));
      body.push(para(run("_____________________"), { align: "right", keep: true }), para(run(P.sign), { align: "right" }));
      continue;
    }
    heading(s);
    if (s.kind === "facts") factRows(s);
    else if (s.kind === "tags") body.push(para(run(tagsOf(s.text).join(", "))));
    else if (s.kind === "text") s.text.split("\n").filter((x) => x.trim()).forEach((x) => body.push(para(run(x.trim()), { after: 60 })));
    else {
      const items = s.items.filter(usedItem);
      if (t.table && s.type === "education") {
        const w = [0.32, 0.34, 0.12, 0.22].map((x) => Math.round(WIDE * x));
        const head = [P.degree, P.place, P.year, P.result].map((x, n) => cell(w[n], para(run(x, { b: true })), "F0F0F0")).join("");
        body.push(table(w, [head, ...items.map((i) => [i.title, i.place, i.time, i.result].map((x, n) => cell(w[n], para(run(x)))).join(""))], true));
        continue;
      }
      for (const i of items) {
        const points = lines(i.details);
        const under = [i.place, i.result && `${s.type === "education" ? `${P.result}: ` : ""}${i.result}`].filter((x) => x.trim()).join(" · ");
        if (i.title.trim() || i.time.trim()) body.push(para(run(i.title, { b: true }) + (i.time.trim() ? run(`\t${i.time}`, { color: "525252" }) : ""), { rightTab: WIDE, before: 60, keep: !!under || points.length > 0 }));
        if (under) body.push(para(run(under, { color: "404040" }), { keep: points.length > 0, after: points.length ? 20 : 60 }));
        points.forEach((x) => body.push(para(run(x), { bullet: s.type !== "references" })));
      }
    }
  }

  // Word wants a paragraph after the last table.
  if (body.at(-1)?.startsWith("<w:tbl>")) body.push(para(""));

  return pack(body.join(""), { base, latin, bangla, page: PAGE, foot: d.look.foot === "all", photo: photo ? { ext: photo[1] === "png" ? "png" : "jpeg", data: photo[2] } : null });
}

export const docx = (d: Doc) => zip(docxFiles(d));
export const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
