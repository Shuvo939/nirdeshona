/* The real loaders, used in browser builds (see libs.ts and next.config.ts). */
export const loadJsPdf = () => import("jspdf");
export const loadHtmlToImage = () => import("html-to-image");
