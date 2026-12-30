import { zip, type ZipEntry } from "@/lib/browser/zip";

import { levelOf, lines, shownSections, tagsOf, usedFact, usedItem, type Doc, type FontId } from "./model";
import { marginOf, sheetOf } from "./paper";
import { ink, over } from "./color";
import { newBottom, RATIO, type FootPart } from "./style";
import { lookOf } from "./templates";
import { headOf, PRINT } from "./words";

/*
 * The same document as a Word file, for those who must send .docx or want to go on in Word. One plain
 * column in the template's colour: it opens the same way everywhere and machines read it well.
 * Bangla goes in as Unicode with a complex-script font, so Word joins the letters itself.
 */
const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Run = { b?: boolean; i?: boolean; /** Another letter. */ font?: string; color?: string; /** Half points. */ size?: number };
type Para = { align?: "left" | "center" | "right" | "both"; /** Begins on a new page. */ fresh?: boolean; before?: number; after?: number; bullet?: boolean; keep?: boolean; line?: string; rightTab?: number; style?: string; /** Every line but the first stands this far in (a list of references). */ hang?: number };


/** What all paragraphs of a part have, unless one says otherwise. */
type All = { color?: string; font?: string; align?: Para["align"]; /** Colour behind them. */ shade?: string; /** A line round them, or at one side. */ box?: { color: string; at: "all" | "left" | "top" }; /** Percent of the usual height of a line. */ line?: number };

/** Words, paragraphs and tables in Word's own language. `base`: the letter size in half points; `gap`: 1 is the usual space. */
export function wordKit(base: number, gap = 1, all: All = {}) {
  const edge = (side: string, color: string, size = 8) => `<w:${side} w:val="single" w:sz="${size}" w:space="4" w:color="${color}"/>`;
  const edges = (under?: string) => {
    const b = all.box;
    const at = (side: "top" | "left" | "bottom" | "right") => (side === "bottom" && under ? edge("bottom", under) : b && (b.at === "all" || b.at === side) ? edge(side, b.color, b.at === "all" ? 6 : 18) : "");
    // Word wants them in this order.
    const inner = at("top") + at("left") + at("bottom") + at("right");
    return inner && `<w:pBdr>${inner}</w:pBdr>`;
  };
  const run = (text: string, r: Run = {}) => {
    const size = r.size ?? base;
    const [color, font] = [r.color ?? all.color, r.font ?? all.font];
    const props = `${font ? `<w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>` : ""}${r.b ? "<w:b/><w:bCs/>" : ""}${r.i ? "<w:i/><w:iCs/>" : ""}${color ? `<w:color w:val="${color}"/>` : ""}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`;
    return text.split("\t").map((part, n) => `<w:r><w:rPr>${props}</w:rPr>${n ? "<w:tab/>" : ""}<w:t xml:space="preserve">${esc(part)}</w:t></w:r>`).join("");
  };
  const para = (runs: string, p: Para = {}) =>
    `<w:p><w:pPr>${p.style ? `<w:pStyle w:val="${p.style}"/>` : ""}${p.keep ? "<w:keepNext/>" : ""}${p.fresh ? "<w:pageBreakBefore/>" : ""}${p.bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ""}${edges(p.line)}${all.shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${all.shade}"/>` : ""}${p.rightTab ? `<w:tabs><w:tab w:val="right" w:pos="${p.rightTab}"/></w:tabs>` : ""}<w:spacing w:before="${Math.round((p.before ?? 0) * gap)}" w:after="${Math.round((p.after ?? 0) * gap)}"${all.line && all.line !== 100 ? ` w:line="${Math.round(2.52 * all.line)}" w:lineRule="auto"` : ""}/>${p.hang ? `<w:ind w:left="${p.hang}" w:hanging="${p.hang}"/>` : ""}${(p.align ?? all.align) ? `<w:jc w:val="${p.align ?? all.align}"/>` : ""}</w:pPr>${runs}</w:p>`;
  const cell = (w: number, inner: string, shade = "") => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : ""}</w:tcPr>${inner}</w:tc>`;
  const table = (widths: number[], rows: string[], lined: boolean) =>
    `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/>${lined ? `<w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="A3A3A3"/>`).join("")}</w:tblBorders>` : ""}<w:tblLayout w:type="fixed"/>${lined ? '<w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar>' : ""}</w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows.map((r) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r}</w:tr>`).join("")}</w:tbl>`;
  return { run, para, cell, table };
}

type Pack = { base: number; latin: string; bangla: string; page: { w: number; h: number; side: number; top: number; /** Where the four are not two alike. */ right?: number; bottom?: number }; /** At the foot of every page: a number, or paragraphs of one's own. */ foot?: boolean | string; photo: { ext: "png" | "jpeg"; /** Base64. */ data: string } | null; /** The signature, base64 of a png. */ sign?: string; /** Colours of the paper and the words. */ back?: string; text?: string };
const bytes = (data: string) => Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
/** A number Word fills in itself. */
const field = (name: "PAGE" | "NUMPAGES", props = "") => ["begin", "", "end"].map((x) => `<w:r>${props && `<w:rPr>${props}</w:rPr>`}${x ? `<w:fldChar w:fldCharType="${x}"/>` : `<w:instrText xml:space="preserve"> ${name} </w:instrText>`}</w:r>`).join("");

/** Width and height of a jpeg or png, read from its first bytes. */
export function pictureSize(data: string): { w: number; h: number } | null {
  const b = bytes(data);
  if (b[0] === 0x89) return { w: (b[18] << 8) | b[19], h: (b[22] << 8) | b[23] };
  for (let i = 2; i + 9 < b.length && b[i] === 0xff; i += 2 + ((b[i + 2] << 8) | b[i + 3])) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8] };
  return null;
}
type Picture = { id: 1 | 2; rel: string; name: string; w: number; h: number; shape?: string; crop?: string; line?: { mm: number; color: string } };
/** A picture standing in the line; sizes in mm. */
function picture({ id, rel, name, w, h, shape = "rect", crop = "", line }: Picture): string {
  const [cx, cy] = [w, h].map((n) => Math.round(n * 36000));
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${rel}" descr="${esc(name)}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="${rel}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rel}"/>${crop}<a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="${shape}"><a:avLst/></a:prstGeom>${line ? `<a:ln w="${Math.round(line.mm * 36000)}"><a:solidFill><a:srgbClr val="${line.color}"/></a:solidFill></a:ln>` : ""}</pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}
/** Letters that come with Word and stand nearest to ours. */
const LATIN: Record<FontId, string> = { hind: "Calibri", tiro: "Cambria", serif: "Cambria", baloo: "Trebuchet MS", atma: "Comic Sans MS", mridul: "Calibri", sumit: "Segoe UI", bornomala: "Georgia", december: "Segoe UI", galada: "Segoe Script", playfair: "Georgia" };
const SHAPE: Partial<Record<Doc["look"]["photo"], string>> = { circle: "ellipse", oval: "ellipse", soft: "roundRect", arch: "round2SameRect", leaf: "round2DiagRect" };

/** The parts of a .docx round its words. */
export function pack(body: string, { base, latin, bangla, page, photo, foot, sign, back, text }: Pack): ZipEntry[] {
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
  const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const ext = photo?.ext ?? "jpeg";
  const types = [...new Set([ext, ...(sign ? ["png"] : [])])].map((x) => `<Default Extension="${x}" ContentType="image/${x}"/>`).join("");
  const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const files: ZipEntry[] = [
    { name: "[Content_Types].xml", data: `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${types}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>${foot ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ""}</Types>` },
    { name: "_rels/.rels", data: `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>` },
    { name: "word/_rels/document.xml.rels", data: `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rIdNum" Type="${REL}/numbering" Target="numbering.xml"/><Relationship Id="rIdSet" Type="${REL}/settings" Target="settings.xml"/>${photo ? `<Relationship Id="rIdPhoto" Type="${REL}/image" Target="media/photo.${ext}"/>` : ""}${sign ? `<Relationship Id="rIdSign" Type="${REL}/image" Target="media/sign.png"/>` : ""}${foot ? `<Relationship Id="rIdFoot" Type="${REL}/footer" Target="footer1.xml"/>` : ""}</Relationships>` },
    // Without this Word opens it in its old "compatibility mode".
    { name: "word/settings.xml", data: `${XML}<w:settings ${NS}>${back ? "<w:displayBackgroundShape/>" : ""}<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>` },
    { name: "word/styles.xml", data: `${XML}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${latin}" w:hAnsi="${latin}" w:eastAsia="${latin}" w:cs="${bangla}"/>${text ? `<w:color w:val="${text}"/>` : ""}<w:sz w:val="${base}"/><w:szCs w:val="${base}"/><w:lang w:val="en-GB" w:eastAsia="en-GB" w:bidi="bn-BD"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style></w:styles>` },
    { name: "word/numbering.xml", data: `${XML}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="240"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>` },
    { name: "word/document.xml", data: `${XML}<w:document ${NS}>${back ? `<w:background w:color="${back}"/>` : ""}<w:body>${body}<w:sectPr>${foot ? '<w:footerReference w:type="default" r:id="rIdFoot"/>' : ""}<w:pgSz w:w="${page.w}" w:h="${page.h}"/><w:pgMar w:top="${page.top}" w:right="${page.right ?? page.side}" w:bottom="${page.bottom ?? page.top}" w:left="${page.side}" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>` },
  ];
  if (foot) files.push({ name: "word/footer1.xml", data: `${XML}<w:ftr ${NS}>${typeof foot === "string" ? foot : `<w:p><w:pPr><w:jc w:val="right"/></w:pPr>${field("PAGE")}</w:p>`}</w:ftr>` });
  if (photo) files.push({ name: `word/media/photo.${ext}`, data: bytes(photo.data) });
  if (sign) files.push({ name: "word/media/sign.png", data: bytes(sign) });
  return files;
}

export function docxFiles(d: Doc): ZipEntry[] {
  const t = lookOf(d);
  const l = d.look;
  const bare = t.head === "none";
  const twips = (mm: number) => Math.round((mm / 25.4) * 1440);
  const six = (hex: string) => hex.slice(1).toUpperCase();
  const sheet = sheetOf(l);
  const m = marginOf(l, t);
  const PAGE = { w: twips(sheet.w), h: twips(sheet.h), side: twips(m.left), right: twips(m.right), top: twips(m.top), bottom: twips(m.bottom) };
  const WIDE = PAGE.w - PAGE.side - PAGE.right;
  const paper = l.back || "#ffffff";
  const pageColor = l.color || t.color;
  const color = six(ink(pageColor, paper));
  const text = l.text || (l.back ? over(l.back) : "");
  /** The quieter words, where the page's own words are the usual black ones. */
  const quiet = (own: string, grey: string) => (own ? undefined : grey);
  const P = PRINT[d.lang];
  const base = Math.round((t.dense ? 20 : bare ? 24 : 21) * (l.size / 100));
  const gap = l.gap / 100;
  const latin = LATIN[l.font || t.font || "hind"];
  // Nirmala UI comes with Windows; elsewhere Word picks the system's own Bangla font.
  const bangla = "Nirmala UI";
  const usual: All = { line: l.line, align: l.align === "justify" ? "both" : l.align || undefined };

  const page = wordKit(base, gap, usual);
  const { run, para, cell, table } = page;

  const body: string[] = [];
  const p = d.person;

  // The head, with what was chosen for it alone.
  const top = l.top;
  const align = top.align || (["center", "boxed", "double", "banner"].includes(t.head) ? ("center" as const) : undefined);
  const topText = top.text || (top.back ? over(top.back) : text);
  const head = wordKit(base, gap, { color: topText ? six(topText) : undefined, font: top.font ? LATIN[top.font] : undefined, shade: top.back ? six(top.back) : undefined, align });
  const nameColor = top.nameColor ? six(top.nameColor) : top.back ? six(ink(pageColor, top.back)) : color;
  const grey = quiet(topText, "404040");

  // Word cuts the picture itself, as the page does: out of the middle, a little nearer to the top.
  const shot = l.photo === "none" ? null : /^data:image\/(jpeg|png);base64,(.+)$/.exec(p.photo);
  const round = l.photo === "circle" || (l.photo === "auto" && !!t.round);
  const [pw, ph] = (round ? [28, 28] : [25, 25 * RATIO[l.ratio]]).map((n) => n * (l.photoSize / 100));
  const real = shot && pictureSize(shot[2]);
  const cut = real ? ph / pw / (real.h / real.w) : 1;
  const off = Math.round(100_000 * (1 - (cut < 1 ? cut : 1 / cut)));
  const crop = off < 500 ? "" : cut < 1 ? `<a:srcRect t="${Math.round(off / 4)}" b="${off - Math.round(off / 4)}"/>` : `<a:srcRect l="${Math.round(off / 2)}" r="${off - Math.round(off / 2)}"/>`;
  const pic = shot ? picture({ id: 1, rel: "rIdPhoto", name: p.name, w: pw, h: ph, shape: round ? "ellipse" : SHAPE[l.photo], crop, line: l.ring ? { mm: l.ring / 10, color: six(l.ringColor || pageColor) } : undefined }) : "";
  const contact = [p.phone, p.email, p.address, p.link].map((x) => x.trim()).filter(Boolean);
  const rows = top.contact === "stack" ? contact : top.contact === "grid" ? contact.reduce<string[]>((out, x, i) => (i % 2 ? [...out.slice(0, -1), `${out.at(-1)}  |  ${x}`] : [...out, x]), []) : contact.length ? [contact.join("  |  ")] : [];
  const who = [
    d.kind === "biodata" ? head.para(head.run(P.biodata, { b: true, size: base + 4, color: nameColor }), { after: 80 }) : "",
    head.para(head.run(p.name.trim() || " ", { b: true, size: Math.round((base * 1.9 * top.name) / 100), color: nameColor }), { after: 20, style: "Title" }),
    p.headline.trim() ? head.para(head.run(p.headline, { size: base + 3, color: grey }), { after: 40 }) : "",
    ...rows.map((x) => head.para(head.run(x, { size: base - 1, color: grey }), { after: 40 })),
  ].join("");
  const side = twips(pw) + 320;
  const shade = top.back ? six(top.back) : "";
  const beside = cell(side, head.para(pic, { align: top.photo === "left" ? "left" : "right" }), shade);
  const words = cell(WIDE - side, who, shade);
  if (!bare) {
    if (pic) body.push(top.photo === "left" ? table([side, WIDE - side], [beside + words], false) : table([WIDE - side, side], [words + beside], false));
    else body.push(who);
    body.push(para("", { line: color, after: 60 }));
  }

  const signed = /^data:image\/png;base64,(.+)$/.exec(p.sign)?.[1];
  const ruler = signed ? pictureSize(signed) : null;
  const signature = () => {
    if (!ruler?.w || !ruler.h) return "";
    const k = l.sign.size / 100;
    const high = Math.min(11 * k, (45 * k * ruler.h) / ruler.w);
    return picture({ id: 2, rel: "rIdSign", name: P.sign, w: (high * ruler.w) / ruler.h, h: high });
  };

  if (d.kind === "letter") {
    const x = d.letter;
    const each = (words: string, more: Para = {}) => words.split("\n").forEach((w) => body.push(para(run(w), more)));
    if (x.date.trim()) each(x.date, { after: 160 });
    if (x.to.trim()) each(x.to);
    if (x.subject.trim()) body.push(para(run(`${P.subject}: ${x.subject}`, { b: true }), { before: 200, after: 160 }));
    if (x.hello.trim()) each(x.hello, { after: 120 });
    x.body.split(/\n+/).filter((w) => w.trim()).forEach((w) => body.push(para(run(w.trim()), { after: 140, align: l.align === "left" ? "left" : "both" })));
    const [bye, ...under] = x.bye.trim().split("\n");
    const ink = signature();
    if (bye) body.push(para(run(bye), { before: 160, after: ink ? 80 : 500, keep: true }));
    if (ink) body.push(para(ink, { keep: true }));
    if (under.length) each(under.join("\n"));
    else body.push(para(run(p.name, { b: true })));
  }

  for (const s of shownSections(d)) {
    // A section with a look of its own gets paragraphs of its own.
    const st = s.style;
    const back = st?.back || paper;
    const own = st?.text || (st?.back ? over(st.back) : text);
    const c = st?.color || st?.back ? six(ink(st.color || pageColor, back)) : color;
    const edge = st?.box && st.box !== "fill" ? { color: six(st.color || pageColor), at: st.box === "line" ? ("all" as const) : st.box } : undefined;
    const fill = st?.back ? six(st.back) : st?.box === "fill" ? "F4F4F5" : undefined;
    const size = Math.round((base * (st?.size ?? 100)) / 100);
    const { run, para, cell, table } = st
      ? wordKit(size, (gap * st.gap) / 100, { color: own ? six(own) : undefined, font: st.font ? LATIN[st.font] : undefined, align: st.align ? (st.align === "justify" ? "both" : st.align) : usual.align, shade: fill, box: edge, line: (l.line * st.line) / 100 })
      : page;
    const grey = (x: string) => quiet(own, x);
    let fresh = !!st?.fresh;
    /** The first paragraph of the section takes the page break. */
    const add = (runs: string, more: Para = {}) => {
      body.push(para(runs, fresh ? { ...more, fresh } : more));
      fresh = false;
    };
    const list = st?.list || (t.list ?? "plain");

    if (s.kind === "sign") {
      const ink = signature();
      const at = { align: l.sign.side } as const;
      add(run(s.text.trim() || P.declare, { i: true }), { before: 300, after: ink ? 160 : 700, keep: true });
      if (ink) add(ink, { ...at, keep: true });
      if (l.sign.line) add(run("_____________________"), { ...at, keep: true });
      add(run(l.sign.label.trim() || P.sign), at);
      continue;
    }
    const title = headOf(s, d.lang);
    if (title) add(run(title, { b: true, size: size + 3, color: c }), { before: 200, after: 80, keep: true, line: (st?.mark || t.mark) === "plain" ? undefined : c, style: "Heading1" });
    if (s.kind === "facts") {
      if (fresh) add("");
      const first = Math.round(WIDE * 0.3);
      body.push(table([first, WIDE - first], s.facts.filter(usedFact).map((f) => cell(first, para(run(f.label, { color: grey("525252") })), fill) + cell(WIDE - first, para(run(f.value)), fill)), false));
    } else if (s.kind === "tags") {
      const tags = tagsOf(s.text);
      if ((st?.tags || t.tags) === "bars" && tags.some((x) => levelOf(x).level !== null)) tags.forEach((x) => add(run(x), { bullet: true }));
      else add(run(tags.join(", ")));
    } else if (s.kind === "text") s.text.split("\n").filter((x) => x.trim()).forEach((x) => add(run(x.trim()), { after: 60 }));
    else {
      const items = s.items.filter(usedItem);
      if (t.table && s.type === "education") {
        if (fresh) add("");
        const w = [0.32, 0.34, 0.12, 0.22].map((x) => Math.round(WIDE * x));
        const first = [P.degree, P.place, P.year, P.result].map((x, n) => cell(w[n], para(run(x, { b: true })), fill ?? (l.back ? "" : "F0F0F0"))).join("");
        body.push(table(w, [first, ...items.map((i) => [i.title, i.place, i.time, i.result].map((x, n) => cell(w[n], para(run(x)), fill)).join(""))], true));
        continue;
      }
      for (const i of items) {
        const points = lines(i.details);
        const under = [i.place, i.result && `${s.type === "education" ? `${P.result}: ` : ""}${i.result}`].filter((x) => x.trim()).join(" · ");
        const when = i.time.trim();
        const more: Para = { before: 60, keep: !!under || points.length > 0 };
        if (list === "date" && when) add(run(`${when}  `, { b: true, color: c }) + run(i.title, { b: true }), more);
        else if (i.title.trim() || when) add(run(i.title, { b: true }) + (when ? run(`\t${i.time}`, { color: grey("525252") }) : ""), { ...more, align: when ? "left" : undefined, rightTab: WIDE });
        if (under) add(run(under, { color: grey("404040") }), { keep: points.length > 0, after: points.length ? 20 : 60 });
        points.forEach((x) => add(run(x), { bullet: s.type !== "references" }));
      }
    }
  }

  // Word wants a paragraph after the last table.
  if (body.at(-1)?.startsWith("<w:tbl>")) body.push(para(""));

  return pack(body.join(""), {
    base, latin, bangla, page: PAGE, foot: l.foot === "all" ? footer(d, WIDE, text) : false, photo: shot ? { ext: shot[1] === "png" ? "png" : "jpeg", data: shot[2] } : null,
    sign: signed && ruler && body.some((x) => x.includes("rIdSign")) ? signed : undefined, back: l.back ? six(l.back) : undefined, text: text ? six(text) : undefined,
  });
}

/** The line at the foot: left, middle and right, with numbers Word counts itself. */
function footer(d: Doc, wide: number, text: string): string {
  const b = d.look.bottom ?? newBottom();
  const color = (b.color || text || "#525252").slice(1).toUpperCase();
  const size = Math.round((17 * b.size) / 100);
  const props = `<w:color w:val="${color}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`;
  const { run } = wordKit(size, 1, { color });
  const say = (x: FootPart): string => {
    if (x === "page") return field("PAGE", props);
    if (x === "pages") return field("PAGE", props) + run(" / ") + field("NUMPAGES", props);
    const words = { none: "", name: d.person.name, phone: d.person.phone, email: d.person.email, own: b.text }[x];
    return words.trim() ? run(words) : "";
  };
  const tab = "<w:r><w:tab/></w:r>";
  return `<w:p><w:pPr>${b.line ? `<w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="${color}"/></w:pBdr>` : ""}<w:tabs><w:tab w:val="center" w:pos="${Math.round(wide / 2)}"/><w:tab w:val="right" w:pos="${wide}"/></w:tabs></w:pPr>${say(b.left)}${tab}${say(b.middle)}${tab}${say(b.right)}</w:p>`;
}

export const docx = (d: Doc) => zip(docxFiles(d));
export const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
