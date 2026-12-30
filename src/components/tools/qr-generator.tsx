"use client";

import { Download, QrCode } from "@/components/icons";
import { useEffect, useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { DeskSide } from "./base/desk";
import { cn } from "@/lib/utils";

import { field, Label, panel, Segmented } from "./ui";

type Kind = "url" | "text" | "phone" | "wifi" | "email";
type Level = "L" | "M" | "Q" | "H";

const esc = (s: string) => s.replace(/([\;,:"])/g, "\\$1");

/** What the QR code holds, from the form. */
export function qrPayload(kind: Kind, v: { text: string; ssid: string; pass: string; sec: "WPA" | "WEP" | "nopass" }): string {
  const x = v.text.trim();
  if (kind === "wifi") return v.ssid.trim() ? `WIFI:T:${v.sec};S:${esc(v.ssid.trim())};${v.sec === "nopass" ? "" : `P:${esc(v.pass)};`};` : "";
  if (!x) return "";
  if (kind === "phone") return `tel:${x.replace(/[^\d+]/g, "")}`;
  if (kind === "email") return `mailto:${x}`;
  if (kind === "url") return /^[a-z]+:\/\//i.test(x) ? x : `https://${x}`;
  return x;
}

/** QR codes for links, text, phone, e-mail and Wi-Fi; PNG and SVG downloads. Made in the browser. */
export function QrGenerator({ t }: { locale: Locale; t: Dict["tools"] }) {
  const Q = t.qr;
  const [kind, setKind] = useState<Kind>("url");
  const [text, setText] = useState("");
  const [ssid, setSsid] = useState("");
  const [pass, setPass] = useState("");
  const [sec, setSec] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [size, setSize] = useState(512);
  const [dark, setDark] = useState("#0a0a0a");
  const [light, setLight] = useState("#ffffff");
  const [margin, setMargin] = useState(2);
  const [level, setLevel] = useState<Level>("M");
  const [png, setPng] = useState<string | null>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const payload = qrPayload(kind, { text, ssid, pass, sec });

  useEffect(() => {
    let live = true;
    if (!payload) {
      queueMicrotask(() => {
        setPng(null);
        setSvg(null);
      });
      return;
    }
    void import("qrcode").then(async (QR) => {
      const opts = { margin, errorCorrectionLevel: level, color: { dark, light } };
      const [p, s] = await Promise.all([QR.toDataURL(payload, { ...opts, width: size }), QR.toString(payload, { ...opts, type: "svg" })]);
      if (live) {
        setPng(p);
        setSvg(s);
      }
    }).catch(() => {});
    return () => {
      live = false;
    };
  }, [payload, size, dark, light, margin, level]);

  const ph = { url: Q.urlPh, text: Q.textPh, phone: Q.phonePh, email: Q.emailPh, wifi: "" }[kind];
  const dl = (href: string, ext: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = `qr-code.${ext}`;
    a.click();
  };

  return (
    <div className="grid gap-6">
      <section className={cn(panel, "flex flex-col gap-4")}>
        <Segmented label={Q.content} value={kind} onChange={setKind} options={(Object.keys(Q.kinds) as Kind[]).map((k) => ({ id: k, label: Q.kinds[k] }))} />
        {kind === "wifi" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="qr-ssid">{Q.ssid}</Label>
              <input id="qr-ssid" value={ssid} onChange={(e) => setSsid(e.target.value)} className={field} autoComplete="off" />
            </div>
            <div>
              <Label htmlFor="qr-pass">{Q.password}</Label>
              <input id="qr-pass" value={pass} disabled={sec === "nopass"} onChange={(e) => setPass(e.target.value)} className={field} autoComplete="off" />
            </div>
            <div className="sm:col-span-2">
              <Segmented label={Q.security} value={sec} onChange={setSec} options={[{ id: "WPA", label: "WPA/WPA2" }, { id: "WEP", label: "WEP" }, { id: "nopass", label: Q.open }]} />
            </div>
          </div>
        ) : kind === "text" ? (
          <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 1200))} rows={5} placeholder={ph} aria-label={Q.content} className={cn(field, "h-auto py-2.5")} />
        ) : (
          <input value={text} onChange={(e) => setText(e.target.value.slice(0, 600))} placeholder={ph} aria-label={Q.content} inputMode={kind === "phone" ? "tel" : kind === "email" ? "email" : "url"} className={cn(field, "h-12 text-base")} />
        )}
        <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            {Q.size}: <span className="tabular-nums text-muted-foreground">{size}px</span>
            <input type="range" min={128} max={1024} step={64} value={size} onChange={(e) => setSize(Number(e.target.value))} className="mt-2 w-full accent-foreground" />
          </label>
          <label className="text-sm font-semibold">
            {Q.margin}: <span className="tabular-nums text-muted-foreground">{margin}</span>
            <input type="range" min={0} max={8} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="mt-2 w-full accent-foreground" />
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="color" value={dark} onChange={(e) => setDark(e.target.value)} className="size-9 cursor-pointer rounded-lg border border-border" /> {Q.color}
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="color" value={light} onChange={(e) => setLight(e.target.value)} className="size-9 cursor-pointer rounded-lg border border-border" /> {Q.bg}
            </label>
          </div>
          <Segmented label={Q.level} value={level} onChange={setLevel} options={(["L", "M", "Q", "H"] as Level[]).map((l) => ({ id: l, label: l }))} />
        </div>
      </section>
      <DeskSide at="right" label="QR" body={cn("flex flex-col items-center gap-4 max-lg:rounded-3xl max-lg:bg-card max-lg:p-4 max-lg:shadow-soft lg:p-4")}>
        <div className="grid aspect-square w-full max-w-72 place-items-center overflow-hidden rounded-2xl border border-border bg-muted/40">
          {png ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={png} alt="QR" className="size-full object-contain" />
          ) : (
            <span className="flex flex-col items-center gap-2 p-6 text-center text-sm text-muted-foreground">
              <QrCode className="size-10 opacity-40" /> {Q.empty}
            </span>
          )}
        </div>
        <div className="flex w-full gap-2">
          <button type="button" disabled={!png} onClick={() => png && dl(png, "png")} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40">
            <Download className="size-4" /> {Q.png}
          </button>
          <button type="button" disabled={!svg} onClick={() => svg && dl(URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })), "svg")} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-border text-sm font-semibold disabled:opacity-40">
            <Download className="size-4" /> {Q.svg}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">{Q.tip}</p>
      </DeskSide>
    </div>
  );
}
