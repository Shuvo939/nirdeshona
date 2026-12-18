import { Mark, mergeAttributes, Node, type AnyExtension } from "@tiptap/core";
import { Image } from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import { StarterKit } from "@tiptap/starter-kit";

import { colorClass, HIGHLIGHTS, TEXT_COLORS } from "@/lib/content/colors";
import { publicUrl } from "@/lib/storage/url";

/*
 * Editor schema shared by the rich editor and its tests. Everything here round-trips to the
 * Markdown the site already stores and renders (GFM + `::exercise[slug]`), so the database,
 * the public renderer and older content stay exactly as they are. Colours are stored as
 * `[text](color:name)` / `[text](mark:name)` (see lib/content/colors.ts); underline is left out.
 */

/** `::exercise[slug]` on its own line: an interactive exercise, shown as a chip while editing. */
export const ExerciseEmbed = Node.create({
  name: "exerciseEmbed",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { slug: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "div[data-exercise]", getAttrs: (el) => ({ slug: (el as HTMLElement).dataset.exercise ?? "" }) }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-exercise": node.attrs.slug, class: "nd-embed", contenteditable: "false" }), `🧩 Exercise · ${node.attrs.slug}`];
  },
  markdownTokenName: "exerciseEmbed",
  markdownTokenizer: {
    name: "exerciseEmbed",
    level: "block",
    start: (src: string) => src.search(/^::exercise\[/m),
    tokenize(src: string) {
      const m = src.match(/^::exercise\[([A-Za-z0-9_-]{1,80})\][ \t]*(?:\n|$)/);
      return m ? { type: "exerciseEmbed", raw: m[0], slug: m[1] } : undefined;
    },
  },
  parseMarkdown: (token) => ({ type: "exerciseEmbed", attrs: { slug: (token as { slug?: string }).slug ?? "" } }),
  renderMarkdown: (node) => `::exercise[${node.attrs?.slug ?? ""}]`,
});

/** `::quiz[exam-slug]` on its own line: a quiz from a practice exam (lib/quiz), shown as a chip while editing. */
export const QuizEmbed = Node.create({
  name: "quizEmbed",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { slug: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "div[data-quiz]", getAttrs: (el) => ({ slug: (el as HTMLElement).dataset.quiz ?? "" }) }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-quiz": node.attrs.slug, class: "nd-embed", contenteditable: "false" }), `❓ Quiz · ${node.attrs.slug}`];
  },
  markdownTokenName: "quizEmbed",
  markdownTokenizer: {
    name: "quizEmbed",
    level: "block",
    start: (src: string) => src.search(/^::quiz\[/m),
    tokenize(src: string) {
      const m = src.match(/^::quiz\[([\p{L}\p{M}\p{N}-]{1,80})\][ \t]*(?:\n|$)/u);
      return m ? { type: "quizEmbed", raw: m[0], slug: m[1] } : undefined;
    },
  },
  parseMarkdown: (token) => ({ type: "quizEmbed", attrs: { slug: (token as { slug?: string }).slug ?? "" } }),
  renderMarkdown: (node) => `::quiz[${node.attrs?.slug ?? ""}]`,
});

/**
 * Maths: `$$x^2$$` inside a line (inline) and a `$$ … $$` block on its own lines (display). Both are
 * what the public renderer already typesets (remark-math), so posts and questions share one syntax.
 * The editor shows them typeset (node view in rich-editor.tsx) and edits them in the equation editor.
 */
export const MathInline = Node.create({
  name: "mathInline",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return { tex: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "span[data-math]", getAttrs: (el) => ({ tex: (el as HTMLElement).dataset.math ?? "" }) }];
  },
  renderHTML({ node }) {
    return ["span", { "data-math": node.attrs.tex, class: "nd-math" }, `$${node.attrs.tex}$`];
  },
  markdownTokenName: "mathInline",
  markdownTokenizer: {
    name: "mathInline",
    level: "inline",
    start: (src: string) => src.indexOf("$$"),
    tokenize(src: string) {
      const m = src.match(/^\$\$([^\n$]+?)\$\$/);
      return m ? { type: "mathInline", raw: m[0], tex: m[1].trim() } : undefined;
    },
  },
  parseMarkdown: (token) => ({ type: "mathInline", attrs: { tex: (token as { tex?: string }).tex ?? "" } }),
  renderMarkdown: (node) => `$$${node.attrs?.tex ?? ""}$$`,
});

export const MathBlock = Node.create({
  name: "mathBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { tex: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "div[data-math]", getAttrs: (el) => ({ tex: (el as HTMLElement).dataset.math ?? "" }) }];
  },
  renderHTML({ node }) {
    return ["div", { "data-math": node.attrs.tex, class: "nd-math nd-math-block" }, `$$${node.attrs.tex}$$`];
  },
  markdownTokenName: "mathBlock",
  markdownTokenizer: {
    name: "mathBlock",
    level: "block",
    start: (src: string) => src.search(/^\$\$/m),
    tokenize(src: string) {
      const m = src.match(/^\$\$[ \t]*\n([\s\S]+?)\n\$\$[ \t]*(?:\n|$)/) ?? src.match(/^\$\$([^\n$]+?)\$\$[ \t]*(?:\n|$)/);
      return m ? { type: "mathBlock", raw: m[0], tex: m[1].trim() } : undefined;
    },
  },
  parseMarkdown: (token) => ({ type: "mathBlock", attrs: { tex: (token as { tex?: string }).tex ?? "" } }),
  renderMarkdown: (node) => `$$\n${node.attrs?.tex ?? ""}\n$$`,
});

/** Text colour or highlight from the fixed palette, stored as `[text](color:x)` / `[text](mark:x)`. */
function paletteMark(name: "ndColor" | "ndHighlight", scheme: "color" | "mark", palette: readonly string[]) {
  const fallback = palette[0];
  const valid = (v: unknown) => (typeof v === "string" && palette.includes(v) ? v : fallback);
  // The text may hold one nested `[..](..)`: a link, or the other palette mark (colour + highlight).
  const re = new RegExp(String.raw`^\[((?:\\.|\[[^[\]\n]*\]\([^()\s]*\)|[^[\]\n])+)\]\(${scheme}:([a-z]+)\)`);
  return Mark.create({
    name,
    // Colour sits outside bold/italic in Markdown (`[**x**](color:red)`), never inside a link.
    priority: 900,
    // One per piece of text: CommonMark (the public page) cannot nest these link-shaped marks.
    excludes: "ndColor ndHighlight link",
    addAttributes() {
      return { color: { default: fallback } };
    },
    parseHTML() {
      return [{ tag: `span[data-${scheme}]`, getAttrs: (el) => ({ color: valid((el as HTMLElement).getAttribute(`data-${scheme}`)) }) }];
    },
    renderHTML({ mark }) {
      const c = valid(mark.attrs.color);
      return ["span", { [`data-${scheme}`]: c, class: colorClass(scheme, c) }, 0];
    },
    markdownTokenName: name,
    markdownTokenizer: {
      name,
      level: "inline",
      start: (src: string) => src.search(new RegExp(String.raw`\[(?=[^\n]*\]\(${scheme}:)`)),
      tokenize(src, _tokens, lexer) {
        const m = re.exec(src);
        if (!m || !palette.includes(m[2])) return undefined;
        return { type: name, raw: m[0], color: m[2], tokens: lexer.inlineTokens(m[1]) };
      },
    },
    parseMarkdown: (token, h) => h.applyMark(name, h.parseInline(token.tokens ?? []), { color: valid(token.color) }),
    renderMarkdown: (node, h) => `[${h.renderChildren(node)}](${scheme}:${valid(node.attrs?.color)})`,
  });
}
export const TextColorMark = paletteMark("ndColor", "color", TEXT_COLORS);
export const HighlightMark = paletteMark("ndHighlight", "mark", HIGHLIGHTS);

/** Images keep their R2 key in Markdown; the editor shows them through the public URL. */
export const R2Image = Image.extend({
  renderHTML({ node, HTMLAttributes }) {
    return ["img", mergeAttributes(HTMLAttributes, { src: publicUrl(node.attrs.src) ?? node.attrs.src, class: "rounded-2xl" })];
  },
}).configure({ allowBase64: false });

export function editorExtensions(): AnyExtension[] {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3, 4, 5, 6] },
      underline: false,
      link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noreferrer nofollow" } },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { resizable: false } }),
    R2Image,
    ExerciseEmbed,
    QuizEmbed,
    TextColorMark,
    HighlightMark,
    MathInline,
    MathBlock,
  ];
}

/*
 * Questions: maths is `$…$` (what the bank has always stored; `$$…$$` inside a line is read too)
 * and `[[1]]` is a blank. Same nodes as posts otherwise, so a question looks while writing exactly
 * as it will in the exam.
 */
export const QuestionMathInline = MathInline.extend({
  markdownTokenizer: {
    name: "mathInline",
    level: "inline",
    start: (src: string) => src.indexOf("$"),
    tokenize(src: string) {
      const m = src.match(/^\$\$([^\n$]+?)\$\$/) ?? src.match(/^\$([^\n$]+?)\$/);
      return m ? { type: "mathInline", raw: m[0], tex: m[1].trim() } : undefined;
    },
  },
  renderMarkdown: (node) => `$${node.attrs?.tex ?? ""}$`,
});

/** `[[n]]`: an answer blank, shown as a numbered chip while editing. */
export const GapNode = Node.create({
  name: "gapSlot",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addOptions() {
    return { label: (n: number) => String(n) };
  },
  addAttributes() {
    return { n: { default: 1 } };
  },
  parseHTML() {
    return [{ tag: "span[data-gap]", getAttrs: (el) => ({ n: Number((el as HTMLElement).dataset.gap) || 1 }) }];
  },
  renderHTML({ node }) {
    return ["span", { "data-gap": String(node.attrs.n), class: "nd-gap-chip", contenteditable: "false" }, `(${this.options.label(Number(node.attrs.n))})`];
  },
  markdownTokenName: "gapSlot",
  markdownTokenizer: {
    name: "gapSlot",
    level: "inline",
    start: (src: string) => src.indexOf("[["),
    tokenize(src: string) {
      const m = src.match(/^\[\[(\d{1,3})\]\]/);
      return m ? { type: "gapSlot", raw: m[0], n: Number(m[1]) } : undefined;
    },
  },
  parseMarkdown: (token) => ({ type: "gapSlot", attrs: { n: (token as { n?: number }).n ?? 1 } }),
  renderMarkdown: (node) => `[[${node.attrs?.n ?? 1}]]`,
});

/** The question editor's schema: the post schema without embeds, with `$…$` maths and blanks. */
export function questionExtensions(): AnyExtension[] {
  return [
    ...editorExtensions().filter((x) => !["exerciseEmbed", "quizEmbed", "mathInline"].includes(x.name)),
    QuestionMathInline,
    GapNode,
  ];
}
