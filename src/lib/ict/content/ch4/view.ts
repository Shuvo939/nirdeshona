import type { Block } from "../../types";

/** HTML beside what a browser draws for it (figures/html-view.tsx). */
export const view = (caption: string, html: string, height?: number): Block => ({ t: "figure", fig: "html-view", props: { html: html.trim(), caption, height } });
