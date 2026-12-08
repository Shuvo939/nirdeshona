import { mergeAttributes, Node, type AnyExtension } from "@tiptap/core";
import { Image } from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import { StarterKit } from "@tiptap/starter-kit";

import { publicUrl } from "@/lib/storage/url";

/*
 * Editor schema shared by the rich editor and its tests. Everything here round-trips to the
 * Markdown the site already stores and renders (GFM + `::exercise[slug]`), so the database,
 * the public renderer and older content stay exactly as they are. Marks that Markdown can't hold
 * (underline, colours) are left out on purpose.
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

/** Images keep their R2 key in Markdown; the editor shows them through the public URL. */
export const R2Image = Image.extend({
  renderHTML({ node, HTMLAttributes }) {
    return ["img", mergeAttributes(HTMLAttributes, { src: publicUrl(node.attrs.src) ?? node.attrs.src, class: "rounded-2xl" })];
  },
}).configure({ allowBase64: false });

export function editorExtensions(): AnyExtension[] {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      underline: false,
      link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noreferrer nofollow" } },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { resizable: false } }),
    R2Image,
    ExerciseEmbed,
  ];
}
