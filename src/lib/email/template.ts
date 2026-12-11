import type { EmailMessage } from "./types";

// Brand colours (kept in sync with globals.css — emails can't read CSS variables).
const INK = "#0a0a0a";
const TEXT = "#27272a";
const MUTED = "#71717a";
const FAINT = "#a1a1aa";
const LINE = "#e4e4e7";
const CANVAS = "#f0f2f5"; // --canvas
const PANEL = "#f4f4f5"; // inner cards (details, code, list)
const RED = "#b8453f"; // --accent: used once, as the thin line on top of the card

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const MONO = "'SFMono-Regular',Menlo,Consolas,'Liberation Mono',monospace";
// The website's card: white, rounded, no border, a hairline shadow (Outlook ignores the shadow; the canvas still sets it apart).
const CARD = "background:#ffffff;border-radius:24px;box-shadow:0 1px 2px rgba(0,0,0,0.10),0 0 0 1px rgba(0,0,0,0.03)";

/** A grey rounded panel inside the card (like the site's muted info boxes). */
const panel = (inner: string, pad = "6px 18px") =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 4px"><tr><td style="background:${PANEL};border-radius:16px;padding:${pad}">${inner}</td></tr></table>`;

/**
 * One layout for every e-mail (English only): a slim brand bar, a white card like the website's cards
 * (eyebrow, heading, text, then optional code, detail rows, list and button), and a footer with
 * links and, for non-essential mail, the unsubscribe link.
 * Table-based with inline styles so Gmail, Outlook and phone mail apps render it the same.
 */
export function renderEmail(m: EmailMessage, siteUrl = "https://nirdeshona.com"): { html: string; text: string } {
  const site = siteUrl.replace(/\/$/, "");
  const logo = `${site}/brand/logo.png`;

  const eyebrow = m.eyebrow
    ? `<p style="margin:0 0 10px;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${MUTED}">${esc(m.eyebrow)}</p>`
    : "";
  const paragraphs = m.body
    .split(/\n{2,}/)
    .filter((p) => p.trim())
    .map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:${TEXT}">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

  const code = m.code
    ? panel(
        `<div style="font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${MUTED};margin-bottom:8px">Your code</div>
<div style="font-family:${MONO};font-size:34px;line-height:1.1;letter-spacing:10px;font-weight:700;color:${INK}">${esc(m.code)}</div>`,
        "20px 18px",
      ).replace("<td style=", '<td align="center" style=')
    : "";

  const details = m.details?.length
    ? panel(
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${m.details
          .map(
            (d, i) =>
              `<tr><td style="padding:11px 0;${i ? `border-top:1px solid ${LINE};` : ""}font-size:13px;color:${MUTED};width:36%;vertical-align:top">${esc(d.label)}</td><td style="padding:11px 0 11px 12px;${i ? `border-top:1px solid ${LINE};` : ""}font-size:14px;font-weight:600;color:${INK};vertical-align:top;word-break:break-word">${esc(d.value)}</td></tr>`,
          )
          .join("")}</table>`,
      )
    : "";

  const items = m.items?.length
    ? panel(
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${m.items
          .map(
            (it, i) =>
              `<tr><td style="padding:12px 0;${i ? `border-top:1px solid ${LINE};` : ""}width:18px;vertical-align:top;font-size:14px;color:${FAINT}">&#9679;</td><td style="padding:12px 0;${i ? `border-top:1px solid ${LINE};` : ""}font-size:14px;line-height:1.5;color:${INK}">${esc(it)}</td></tr>`,
          )
          .join("")}</table>`,
      )
    : "";

  const cta = m.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 0"><tr><td style="border-radius:12px;background:${INK}">
<a href="${esc(m.cta.url)}" style="display:inline-block;padding:13px 24px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:12px">${esc(m.cta.label)}</a>
</td></tr></table>
<p style="margin:14px 0 0;font-size:12px;line-height:1.6;color:${FAINT}">Button not working? Paste this link into your browser:<br><a href="${esc(m.cta.url)}" style="color:${MUTED};word-break:break-all">${esc(m.cta.url)}</a></p>`
    : "";
  const foot = m.footnote ? `<p style="margin:24px 0 0;padding-top:18px;border-top:1px solid ${LINE};font-size:13px;line-height:1.6;color:${MUTED}">${esc(m.footnote)}</p>` : "";

  const link = (href: string, label: string) => `<a href="${href}" style="color:${MUTED};text-decoration:none">${label}</a>`;
  const unsub = m.unsubscribeUrl
    ? `<br>${link(esc(m.unsubscribeUrl), '<span style="text-decoration:underline">Unsubscribe from these e-mails</span>')}`
    : "";

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(m.subject)}</title></head>
<body style="margin:0;padding:0;background:${CANVAS};font-family:${FONT};color:${INK};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(m.eyebrow ? `${m.eyebrow}: ${m.heading}` : m.heading)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CANVAS}"><tr><td align="center" style="padding:28px 12px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px">
<tr><td style="padding:0 6px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td><a href="${site}/en" style="text-decoration:none"><img src="${logo}" width="104" height="56" alt="Nirdeshona" style="display:block;border:0;height:auto;width:104px"></a></td>
<td align="right" style="font-size:12px;color:${MUTED}">${link(`${site}/en`, "nirdeshona.com")}</td>
</tr></table></td></tr>
<tr><td style="${CARD};overflow:hidden">
<div style="height:3px;font-size:0;line-height:0;border-radius:24px 24px 0 0;background:${INK};background-image:linear-gradient(90deg,${RED} 0,${RED} 64px,${INK} 64px)">&nbsp;</div>
<div style="padding:32px 30px 32px">
${eyebrow}<h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;font-weight:700;letter-spacing:-0.01em;color:${INK}">${esc(m.heading)}</h1>
${paragraphs}${code}${details}${items}${cta}${foot}
</div></td></tr>
<tr><td align="center" style="padding:26px 16px 0">
<p style="margin:0 0 8px;font-size:13px;font-weight:600;color:${TEXT}">Nirdeshona</p>
<p style="margin:0 0 12px;font-size:12px;line-height:1.6;color:${MUTED}">Simple, reliable guidance for the things that matter.</p>
<p style="margin:0 0 14px;font-size:12px;line-height:1.6">${[link(`${site}/en/help`, "Help centre"), link(`${site}/en/contact`, "Contact"), link(`${site}/en/privacy`, "Privacy"), link(`${site}/en/terms`, "Terms")].join(` <span style="color:${LINE}">&nbsp;|&nbsp;</span> `)}</p>
<p style="margin:0;font-size:11px;line-height:1.6;color:${FAINT}">You are receiving this e-mail because of your Nirdeshona account.${unsub}</p>
</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    m.eyebrow ? m.eyebrow.toUpperCase() : "",
    m.heading,
    "",
    m.body,
    m.code ? `\nYour code: ${m.code}\n` : "",
    ...(m.details ?? []).map((d) => `${d.label}: ${d.value}`),
    ...(m.items ?? []).map((i) => `- ${i}`),
    m.cta ? `\n${m.cta.label}: ${m.cta.url}` : "",
    m.footnote ? `\n${m.footnote}` : "",
    "",
    "— Nirdeshona · https://nirdeshona.com",
    m.unsubscribeUrl ? `Unsubscribe: ${m.unsubscribeUrl}` : "",
  ]
    .filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== ""))
    .join("\n");
  return { html, text };
}
