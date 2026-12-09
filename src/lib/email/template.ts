import type { EmailMessage } from "./types";

// Brand colours (kept in sync with globals.css — emails can't read CSS variables).
const INK = "#0a0a0a";
const MUTED = "#666666";
const LINE = "#e5e5e5";
const PAGE = "#f4f4f5";
const RED = "#b8453f"; // keep in sync with --accent in globals.css

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const FONT = "'Hind Siliguri','Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/**
 * One layout for every e-mail: the নির্দেশনা logo on top, a white card with the heading, text,
 * an optional one-time code and button, then a small footer with the hand mark and links.
 * Table-based with inline styles so Gmail, Outlook and phone mail apps all render it the same.
 */
export function renderEmail(m: EmailMessage, siteUrl = "https://nirdeshona.com"): { html: string; text: string } {
  const site = siteUrl.replace(/\/$/, "");
  const logo = `${site}/brand/logo.png`;
  const mark = `${site}/apple-icon.png`;

  const paragraphs = m.body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#262626">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const code = m.code
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td align="center" style="background:#fafafa;border:1px dashed #d4d4d4;border-radius:16px;padding:18px 12px">
<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${MUTED};margin-bottom:6px">Code · কোড</div>
<div style="font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:34px;letter-spacing:10px;font-weight:700;color:${INK}">${esc(m.code)}</div>
</td></tr></table>`
    : "";
  const cta = m.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 8px"><tr><td style="border-radius:999px;background:${INK}">
<a href="${esc(m.cta.url)}" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px">${esc(m.cta.label)} &rarr;</a>
</td></tr></table>
<p style="margin:10px 0 0;font-size:12px;line-height:1.6;color:${MUTED};word-break:break-all">${esc(m.cta.url)}</p>`
    : "";
  const foot = m.footnote ? `<p style="margin:22px 0 0;padding-top:16px;border-top:1px solid ${LINE};font-size:13px;line-height:1.6;color:${MUTED}">${esc(m.footnote)}</p>` : "";

  const unsub = m.unsubscribeUrl
    ? `<br><a href="${esc(m.unsubscribeUrl)}" style="color:#a3a3a3;text-decoration:underline">এ ধরনের ই-মেইল বন্ধ করুন / Unsubscribe</a>`
    : "";

  const html = `<!doctype html>
<html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(m.subject)}</title></head>
<body style="margin:0;padding:0;background:${PAGE};font-family:${FONT};color:${INK};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(m.heading)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE}"><tr><td align="center" style="padding:28px 14px 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td align="center" style="padding:6px 0 22px"><a href="${site}" style="text-decoration:none"><img src="${logo}" width="120" height="65" alt="নির্দেশনা" style="display:block;border:0;height:auto;width:120px"></a></td></tr>
<tr><td style="background:#ffffff;border:1px solid ${LINE};border-radius:24px;overflow:hidden">
<div style="height:4px;font-size:0;line-height:0;background:${INK};background-image:linear-gradient(90deg,${RED} 0,${RED} 72px,${INK} 72px)">&nbsp;</div>
<div style="padding:32px 28px 30px">
<h1 style="margin:0 0 16px;font-size:23px;line-height:1.35;font-weight:700;color:${INK}">${esc(m.heading)}</h1>
${paragraphs}${code}${cta}${foot}
</div></td></tr>
<tr><td align="center" style="padding:24px 10px 0">
<img src="${mark}" width="28" height="28" alt="" style="display:block;border:0;border-radius:8px;margin:0 auto 10px">
<p style="margin:0;font-size:12px;line-height:1.7;color:${MUTED}">নির্দেশনা — জীবনের দরকারি নির্দেশনা<br>
<a href="${site}" style="color:${MUTED};text-decoration:underline">nirdeshona.com</a> · <a href="${site}/bn/contact" style="color:${MUTED};text-decoration:underline">যোগাযোগ / Contact</a> · <a href="${site}/bn/privacy" style="color:${MUTED};text-decoration:underline">গোপনীয়তা / Privacy</a></p>
<p style="margin:10px 0 0;font-size:11px;color:#a3a3a3">এই ই-মেইলটি আপনার নির্দেশনা অ্যাকাউন্ট থেকে স্বয়ংক্রিয়ভাবে পাঠানো হয়েছে।${unsub}</p>
</td></tr>
</table></td></tr></table></body></html>`;

  const text = [m.heading, "", m.body, m.code ? `\n${m.code}\n` : "", m.cta ? `${m.cta.label}: ${m.cta.url}` : "", m.footnote ?? "", "", "— নির্দেশনা · nirdeshona.com", m.unsubscribeUrl ? `Unsubscribe: ${m.unsubscribeUrl}` : ""]
    .filter((l) => l !== undefined)
    .join("\n");
  return { html, text };
}
