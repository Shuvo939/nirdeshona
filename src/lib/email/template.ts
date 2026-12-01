import type { EmailMessage } from "./types";

// Brand colours (kept in sync with globals.css — emails can't read CSS variables).
const PRIMARY = "#0f5e59";
const CREAM = "#faf7f0";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function renderEmail(m: EmailMessage): { html: string; text: string } {
  const paragraphs = m.body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;line-height:1.6">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const code = m.code
    ? `<p style="margin:20px 0;font-size:30px;letter-spacing:8px;font-weight:700;color:${PRIMARY};text-align:center">${esc(m.code)}</p>`
    : "";
  const cta = m.cta
    ? `<p style="margin:24px 0;text-align:center"><a href="${esc(m.cta.url)}" style="background:${PRIMARY};color:#fff;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:600;display:inline-block">${esc(m.cta.label)}</a></p>`
    : "";
  const foot = m.footnote ? `<p style="margin:20px 0 0;color:#6b7280;font-size:13px">${esc(m.footnote)}</p>` : "";

  const html = `<!doctype html><html><body style="margin:0;background:${CREAM};font-family:'Hind Siliguri',Segoe UI,Arial,sans-serif;color:#1f2937">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:560px;background:#fff;border-radius:20px;padding:32px;border:1px solid #ece7dc">
<tr><td>
<p style="margin:0 0 20px;font-size:20px;font-weight:700;color:${PRIMARY}">নির্দেশনা · Nirdeshona</p>
<h1 style="margin:0 0 16px;font-size:22px">${esc(m.heading)}</h1>
${paragraphs}${code}${cta}${foot}
</td></tr></table>
<p style="color:#9ca3af;font-size:12px;margin-top:16px">nirdeshona.com</p>
</td></tr></table></body></html>`;

  const text = [m.heading, "", m.body, m.code ? `\n${m.code}\n` : "", m.cta ? `${m.cta.label}: ${m.cta.url}` : "", m.footnote ?? ""]
    .filter((l) => l !== undefined)
    .join("\n");
  return { html, text };
}
