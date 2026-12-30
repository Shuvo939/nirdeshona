/* What a QR code holds and how it is drawn. Pure: no DOM, no network. The dots themselves come from `qrcode`. */
export const QR_KINDS = ["link", "text", "wifi", "contact", "phone", "whatsapp", "sms", "email", "place", "event"] as const;
export type QrKind = (typeof QR_KINDS)[number];
export type QrFields = Record<string, string>;
export const FIELDS: Record<QrKind, string[]> = {
  link: ["url"], text: ["text"], wifi: ["ssid", "pass", "sec", "hidden"], contact: ["name", "phone", "mail", "org", "job", "web", "address"],
  phone: ["phone"], whatsapp: ["phone", "text"], sms: ["phone", "text"], email: ["mail", "subject", "text"], place: ["place"], event: ["name", "from", "to", "place"],
};

/** A number as other phones can dial it: 01712-345678 becomes +8801712345678. */
export function dial(s: string): string {
  const d = s.replace(/[০-৯]/g, (x) => String(x.charCodeAt(0) - 0x9e6)).replace(/[^\d+]/g, "");
  if (/^01\d{9}$/.test(d)) return `+88${d}`;
  if (/^8801\d{9}$/.test(d)) return `+${d}`;
  return d;
}
const wifiEsc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
const cardEsc = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
const webUrl = (s: string) => (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[\w.-]+:\d/.test(s) ? s : `https://${s}`);
const stamp = (s: string) => s.replace(/[-:]/g, "").replace(/^(\d{8}T\d{4})$/, "$100");

/** What is written into the code; "" while something needed is missing. */
export function payload(kind: QrKind, f: QrFields): string {
  const v = (k: string) => (f[k] ?? "").trim();
  switch (kind) {
    case "link": return v("url") ? webUrl(v("url")) : "";
    case "text": return v("text");
    case "wifi": {
      if (!v("ssid")) return "";
      const open = f.sec === "nopass" || !f.pass;
      return `WIFI:T:${open ? "nopass" : f.sec || "WPA"};S:${wifiEsc(v("ssid"))};${open ? "" : `P:${wifiEsc(f.pass)};`}${f.hidden === "1" ? "H:true;" : ""};`;
    }
    case "contact": {
      if (!v("name")) return "";
      const row = (k: string, x: string) => (x ? [`${k}:${cardEsc(x)}`] : []);
      return ["BEGIN:VCARD", "VERSION:3.0", `N:;${cardEsc(v("name"))};;;`, `FN:${cardEsc(v("name"))}`, ...row("ORG", v("org")), ...row("TITLE", v("job")), ...(v("phone") ? [`TEL;TYPE=CELL:${dial(v("phone"))}`] : []), ...row("EMAIL", v("mail")), ...(v("web") ? [`URL:${webUrl(v("web"))}`] : []), ...(v("address") ? [`ADR:;;${cardEsc(v("address"))};;;;`] : []), "END:VCARD"].join("\r\n");
    }
    case "phone": return dial(v("phone")) ? `tel:${dial(v("phone"))}` : "";
    case "whatsapp": {
      const d = dial(v("phone")).replace("+", "");
      return d ? `https://wa.me/${d}${v("text") ? `?text=${encodeURIComponent(v("text"))}` : ""}` : "";
    }
    case "sms": return dial(v("phone")) ? `SMSTO:${dial(v("phone"))}:${v("text")}` : "";
    case "email": {
      if (!v("mail")) return "";
      const q = [["subject", v("subject")], ["body", v("text")]].filter(([, x]) => x).map(([k, x]) => `${k}=${encodeURIComponent(x)}`).join("&");
      return `mailto:${v("mail")}${q ? `?${q}` : ""}`;
    }
    case "place": return v("place") ? (/^https?:/i.test(v("place")) ? v("place") : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v("place"))}`) : "";
    case "event": return v("name") && v("from") ? ["BEGIN:VEVENT", `SUMMARY:${cardEsc(v("name"))}`, `DTSTART:${stamp(v("from"))}`, ...(v("to") ? [`DTEND:${stamp(v("to"))}`] : []), ...(v("place") ? [`LOCATION:${cardEsc(v("place"))}`] : []), "END:VEVENT"].join("\r\n") : "";
  }
}

export type Read = { kind: QrKind; fields: QrFields; /** What a tap may open; only addresses that can't run anything. */ open: string };
/** What a scanned code says. Nothing is opened by itself. */
export function readCode(raw: string): Read {
  const s = raw.trim();
  const un = (x: string) => x.replace(/\\n/gi, "\n").replace(/\\([\\;,:"])/g, "$1");
  let m: RegExpMatchArray | null;
  if (/^WIFI:/i.test(s)) {
    const get = (k: string) => un(s.match(new RegExp(`(?:^WIFI:|;)${k}:((?:\\\\.|[^;\\\\])*)`, "i"))?.[1] ?? "");
    return { kind: "wifi", fields: { ssid: get("S"), pass: get("P"), sec: get("T") }, open: "" };
  }
  if (/^BEGIN:VCARD/i.test(s)) {
    const get = (k: string) => un(s.match(new RegExp(`^${k}[^:\\r\\n]*:(.*)$`, "im"))?.[1]?.trim() ?? "");
    return { kind: "contact", fields: { name: get("FN") || get("N").replace(/;+/g, " ").trim(), phone: get("TEL"), mail: get("EMAIL"), org: get("ORG"), job: get("TITLE"), web: get("URL"), address: get("ADR").replace(/;+/g, " ").trim() }, open: get("TEL") ? `tel:${get("TEL")}` : "" };
  }
  if (/BEGIN:VEVENT/i.test(s)) {
    const get = (k: string) => un(s.match(new RegExp(`^${k}[^:\\r\\n]*:(.*)$`, "im"))?.[1]?.trim() ?? "");
    const t = (x: string) => x.replace(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d).*)?$/, (_, y, mo, d, h, mi) => `${d}/${mo}/${y}${h ? ` ${h}:${mi}` : ""}`);
    return { kind: "event", fields: { name: get("SUMMARY"), from: t(get("DTSTART")), to: t(get("DTEND")), place: get("LOCATION") }, open: "" };
  }
  if ((m = s.match(/^tel:(.+)$/i))) return { kind: "phone", fields: { phone: m[1] }, open: s };
  if ((m = s.match(/^sms(?:to)?:([^:?]*)(?::|\?body=)?([\s\S]*)$/i))) return { kind: "sms", fields: { phone: m[1], text: m[2] }, open: `sms:${m[1]}` };
  if ((m = s.match(/^mailto:([^?]*)(?:\?(.*))?$/i))) {
    const q = new URLSearchParams(m[2] ?? "");
    return { kind: "email", fields: { mail: m[1], subject: q.get("subject") ?? "", text: q.get("body") ?? "" }, open: s };
  }
  if (/^https?:\/\/\S+$/i.test(s)) return { kind: "link", fields: { url: s }, open: s };
  if (/^www\.\S+\.\S+$/i.test(s)) return { kind: "link", fields: { url: s }, open: `https://${s}` };
  if ((m = s.match(/^geo:([-\d.]+),([-\d.]+)/i))) return { kind: "place", fields: { place: `${m[1]}, ${m[2]}` }, open: `https://www.google.com/maps/search/?api=1&query=${m[1]},${m[2]}` };
  return { kind: "text", fields: { text: raw }, open: "" };
}

/* ---------- Look ---------- */
export const DOTS = ["square", "soft", "flow", "dots", "bars"] as const;
export const EYES = ["square", "round", "circle", "leaf"] as const;
export const FRAMES = ["none", "below", "above", "box"] as const;
export type Look = {
  dots: (typeof DOTS)[number]; eyes: (typeof EYES)[number]; frame: (typeof FRAMES)[number]; label: string;
  ink: string; /** A second colour the dots run into; "" for one colour. */ ink2: string; eye: string; /** "" for a clear background. */ paper: string;
  /** Empty dots around the code. */ gap: number; /** The picture in the middle, as a data address. */ logo: string; /** Its part of the code's width, 0.14–0.26. */ logoSize: number; /** A clean place behind the picture. */ plate: boolean;
};
export const PLAIN: Look = { dots: "square", eyes: "square", frame: "none", label: "", ink: "#111111", ink2: "", eye: "", paper: "#ffffff", gap: 3, logo: "", logoSize: 0.22, plate: true };
export const PRESETS: { id: string; look: Partial<Look> }[] = [
  { id: "plain", look: {} },
  { id: "soft", look: { dots: "flow", eyes: "round" } },
  { id: "dots", look: { dots: "dots", eyes: "circle" } },
  { id: "sky", look: { dots: "flow", eyes: "round", ink: "#1d4ed8", ink2: "#0e7490", eye: "#1e3a8a" } },
  { id: "leaf", look: { dots: "soft", eyes: "leaf", ink: "#166534", eye: "#14532d", paper: "#f7fee7" } },
  { id: "sunset", look: { dots: "dots", eyes: "round", ink: "#be123c", ink2: "#7e22ce", eye: "#9f1239" } },
  { id: "bars", look: { dots: "bars", eyes: "round", ink: "#312e81", eye: "#1e1b4b", paper: "#eef2ff" } },
  { id: "tea", look: { dots: "soft", eyes: "square", ink: "#5b3410", eye: "#7c2d12", paper: "#fff7ed" } },
];

export type Matrix = { size: number; on: (x: number, y: number) => boolean };
const r2 = (n: number) => Math.round(n * 1000) / 1000;
/** A box with its own radius at each corner: top left, top right, bottom right, bottom left. */
function box(x: number, y: number, w: number, h: number, [a, b, c, d]: number[]): string {
  const f = r2;
  const arc = (r: number, dx: number, dy: number) => (r ? `a${r} ${r} 0 0 1 ${f(dx)} ${f(dy)}` : "");
  return `M${f(x + a)} ${f(y)}h${f(w - a - b)}${arc(b, b, b)}v${f(h - b - c)}${arc(c, -c, c)}h${f(-(w - c - d))}${arc(d, -d, -d)}v${f(-(h - d - a))}${arc(a, a, -a)}z`;
}
const four = (r: number) => [r, r, r, r];
/** The three corner marks take 7 by 7 each. */
const inEye = (n: number, x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);

/** How many dots across are left empty for the picture: odd, so that it stands in the very middle. */
export const hole = (n: number, look: Look) => {
  if (!look.logo) return 0;
  const k = Math.max(3, Math.round(n * look.logoSize) + 1);
  return k % 2 ? k : k - 1;
};

function dotsPath(m: Matrix, look: Look): string {
  const n = m.size;
  const h = hole(n, look);
  const lo = (n - h) / 2;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && !inEye(n, x, y) && !(h && x >= lo && x < lo + h && y >= lo && y < lo + h) && m.on(x, y);
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!on(x, y)) continue;
      if (look.dots === "square") {
        // One box for a run of dots: no hairlines between them.
        if (on(x - 1, y)) continue;
        let w = 1;
        while (on(x + w, y)) w++;
        d += `M${x} ${y}h${w}v1h-${w}z`;
      } else if (look.dots === "bars") {
        if (on(x, y - 1)) continue;
        let k = 1;
        while (on(x, y + k)) k++;
        d += box(x + 0.09, y + 0.04, 0.82, k - 0.08, four(0.41));
      } else if (look.dots === "dots") d += box(x + 0.05, y + 0.05, 0.9, 0.9, four(0.45));
      else if (look.dots === "soft") d += box(x + 0.03, y + 0.03, 0.94, 0.94, four(0.26));
      else {
        const [u, r, b, l] = [on(x, y - 1), on(x + 1, y), on(x, y + 1), on(x - 1, y)];
        d += box(x, y, 1, 1, [u || l ? 0 : 0.5, u || r ? 0 : 0.5, b || r ? 0 : 0.5, b || l ? 0 : 0.5]);
      }
    }
  }
  return d;
}
/** Outer ring and inner ball of the corner marks. `leaf` keeps the corner that points outwards sharp. */
function eyesPath(n: number, kind: Look["eyes"]): string {
  const at = [[0, 0, 0], [n - 7, 0, 1], [0, n - 7, 3]];
  return at.map(([x, y, corner]) => {
    const radii = (r: number) => (kind === "leaf" ? [0, 1, 2, 3].map((i) => (i === corner ? 0 : r)) : four(kind === "square" ? 0 : r));
    const [a, b, c] = kind === "circle" ? [3.5, 2.5, 1.5] : [2.1, 1.3, 0.9];
    return `${box(x, y, 7, 7, radii(a))}${box(x + 1, y + 1, 5, 5, radii(b))}${box(x + 2, y + 2, 3, 3, radii(c))}`;
  }).join("");
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const hex = (s: string, or: string) => (/^#[0-9a-f]{6}$/i.test(s) ? s : or);
export type Drawing = { svg: string; width: number; height: number; /** Where the words of the frame stand: drawn apart on a canvas, which has the page's letters. */ words: { text: string; x: number; y: number; size: number; color: string } | null };
export const LABEL_MAX = 28;
/** The code as an SVG, one dot being one unit. */
export function draw(m: Matrix, look: Look, opts: { /** Leaves the frame's words out. */ wordless?: boolean; font?: string; /** Needed when several stand on one page. */ id?: string } = {}): Drawing {
  const n = m.size;
  const gap = Math.min(8, Math.max(0, look.gap));
  const framed = look.frame !== "none";
  const label = look.label.trim().slice(0, LABEL_MAX);
  const ink = hex(look.ink, "#111111");
  const ink2 = hex(look.ink2, "");
  const eye = hex(look.eye, ink);
  const paper = hex(look.paper, "");
  const side = n + gap * 2;
  const pad = framed ? 1 : 0;
  const band = framed && label ? Math.max(5, side * 0.17) : 0;
  const width = side + pad * 2;
  const height = side + pad * 2 + band;
  const top = pad + (look.frame === "above" ? band : 0);
  const [ox, oy] = [pad + gap, top + gap];
  const id = `qr${opts.id ?? ""}`;
  const fill = ink2 ? `url(#${id})` : ink;
  const chars = Array.from(label).length;
  const text = band ? { text: label, x: width / 2, y: look.frame === "above" ? pad * 0.5 + band / 2 : height - pad * 0.5 - band / 2, size: Math.min(band * 0.52, (width - 4) / Math.max(1, chars * 0.56)), color: paper || "#ffffff" } : null;
  const parts: string[] = [];
  if (ink2) parts.push(`<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${n}" y2="${n}"><stop offset="0" stop-color="${ink}"/><stop offset="1" stop-color="${ink2}"/></linearGradient></defs>`);
  if (framed) {
    const r = look.frame === "box" ? 0 : 2.4;
    parts.push(`<path fill="${eye}" d="${box(0, 0, width, height, four(r))}"/><path fill="${paper || "#ffffff"}" d="${box(pad, top, side, side, four(look.frame === "box" ? 0 : 1.6))}"/>`);
  } else if (paper) parts.push(`<path fill="${paper}" d="M0 0h${width}v${height}h-${width}z"/>`);
  parts.push(`<g transform="translate(${ox} ${oy})"><path fill="${fill}" d="${dotsPath(m, look)}"/><path fill="${eye}" fill-rule="evenodd" d="${eyesPath(n, look.eyes)}"/>`);
  const h = hole(n, look);
  if (h) {
    const lo = (n - h) / 2;
    if (look.plate) parts.push(`<path fill="${paper || "#ffffff"}" d="${box(lo, lo, h, h, four(h * 0.18))}"/>`);
    const inset = look.plate ? 0.5 : 0.25;
    parts.push(`<image href="${esc(look.logo)}" x="${r2(lo + inset)}" y="${r2(lo + inset)}" width="${r2(h - inset * 2)}" height="${r2(h - inset * 2)}" preserveAspectRatio="xMidYMid meet"/>`);
  }
  parts.push("</g>");
  if (text && !opts.wordless) parts.push(`<text x="${r2(text.x)}" y="${r2(text.y)}" font-family="${esc(opts.font ?? "'Hind Siliguri', 'Noto Sans Bengali', sans-serif")}" font-size="${r2(text.size)}" font-weight="700" fill="${text.color}" text-anchor="middle" dominant-baseline="central">${esc(label)}</text>`);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r2(width)} ${r2(height)}" width="${r2(width * 10)}" height="${r2(height * 10)}">${parts.join("")}</svg>`, width, height, words: text };
}

/** How well the colours stand apart: 1 to 21 (WCAG). Scanners want dark dots on light paper. */
export function contrast(a: string, b: string): number {
  const lum = (c: string) => {
    const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const [x, y] = [lum(hex(a, "#000000")), lum(hex(b, "#ffffff"))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/* ---------- Many at once ---------- */
export const MANY = 300;
export type Item = { name: string; text: string };
/** One line a code: only what it holds, or a name first (a comma, a tab, or a sheet pasted from Excel). */
export function readList(s: string): Item[] {
  const cells = (line: string) => {
    const out = [""];
    let q = false;
    const by = line.includes("\t") ? "\t" : ",";
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"' && (q || !out[out.length - 1].trim())) {
        if (q && line[i + 1] === '"') {
          out[out.length - 1] += '"';
          i++;
        } else q = !q;
      } else if (c === by && !q) out.push("");
      else out[out.length - 1] += c;
    }
    return out.map((x) => x.trim());
  };
  return s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, MANY).map((line, i) => {
    const c = cells(line);
    // An address with a comma in it is one thing, not a name and an address.
    if (c.length === 1 || /^https?:/i.test(c[0])) return { name: String(i + 1), text: c.length === 1 ? c[0] : line };
    return { name: c[0] || String(i + 1), text: c.slice(1).join(line.includes("\t") ? " " : ", ") };
  }).filter((x) => x.text);
}
/** A file name any computer takes, never the same twice. */
export function fileNames(items: Item[]): string[] {
  const seen = new Map<string, number>();
  return items.map((x) => {
    const base = x.name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "qr";
    const n = (seen.get(base.toLowerCase()) ?? 0) + 1;
    seen.set(base.toLowerCase(), n);
    return n > 1 ? `${base} (${n})` : base;
  });
}
