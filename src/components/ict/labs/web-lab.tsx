"use client";

import { Code2, Eye, Monitor, MousePointerClick, RotateCcw, Smartphone, Tablet, Terminal } from "@/components/icons";
import { useEffect, useMemo, useRef, useState } from "react";

import { useConfirm } from "@/components/ui/confirm";
import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { CodeEditor } from "../code-editor";
import { chip, LabFrame, useLabUse } from "./shared";

export const WEB_TEMPLATES: Record<string, { label: string; html: string; css: string; js: string }> = {
  start: {
    label: "শুরু",
    html: '<!DOCTYPE html>\n<html>\n<head>\n  <title>আমার পেজ</title>\n</head>\n<body>\n  <h1>হ্যালো!</h1>\n  <p>এখানে লেখো, পাশে সঙ্গে সঙ্গে দেখো।</p>\n  <button id="btn">চাপো</button>\n</body>\n</html>\n',
    css: "body { font-family: sans-serif; padding: 16px; }\nh1 { color: #2563eb; }\n",
    js: 'document.getElementById("btn").onclick = () => {\n  console.log("বোতাম চাপা হয়েছে");\n  alert("ধন্যবাদ!");\n};\n',
  },
  profile: {
    label: "পরিচিতি পাতা",
    html: '<div class="card">\n  <img src="/apple-icon.png" alt="ছবি" width="72">\n  <h2>রাফি আহমেদ</h2>\n  <p>একাদশ শ্রেণি · বিজ্ঞান</p>\n  <ul>\n    <li>প্রিয় বিষয়: ICT</li>\n    <li>শখ: প্রোগ্রামিং</li>\n  </ul>\n  <a href="https://www.nirdeshona.com" target="_blank">নির্দেশনা</a>\n</div>\n',
    css: "body { font-family: sans-serif; background: #f4f4f5; display: grid; place-items: center; min-height: 90vh; }\n.card { background: white; padding: 24px; border-radius: 20px; box-shadow: 0 4px 20px #0001; max-width: 320px; text-align: center; }\nul { text-align: left; }\n",
    js: "",
  },
  table: {
    label: "টেবিল",
    html: '<table border="1" cellpadding="8">\n  <tr><th>নাম</th><th>নম্বর</th></tr>\n  <tr><td>মিতু</td><td>92</td></tr>\n  <tr><td>রাফি</td><td>85</td></tr>\n</table>\n',
    css: "table { border-collapse: collapse; }\nth { background: #111; color: white; }\n",
    js: "",
  },
};

const VIEWPORTS = { phone: 375, tablet: 768, desktop: 0 } as const;

/** Console and the element inspector, injected into the sandboxed preview. */
const BRIDGE = `<script>(function(){var send=function(t,a){try{parent.postMessage({ndWeb:1,t:t,a:a},"*")}catch(e){}};["log","info","warn","error"].forEach(function(k){var o=console[k];console[k]=function(){send(k,[].map.call(arguments,function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" "));o&&o.apply(console,arguments)}});window.onerror=function(m,s,l){send("error",m+" (লাইন "+l+")")};window.alert=function(m){send("alert",String(m))};document.addEventListener("click",function(e){if(!window.__ndInspect)return;e.preventDefault();e.stopPropagation();var el=e.target,p=[];while(el&&el.tagName&&p.length<5){p.unshift(el.tagName.toLowerCase()+(el.id?"#"+el.id:"")+(el.className&&typeof el.className==="string"?"."+el.className.trim().split(/\\s+/).join("."):""));el=el.parentElement}send("inspect",p.join(" > "))},true);window.addEventListener("message",function(e){if(e.data&&e.data.ndInspect!==undefined)window.__ndInspect=e.data.ndInspect})})();</script>`;

function compose(html: string, css: string, js: string) {
  const style = css.trim() ? `<style>${css}</style>` : "";
  const script = js.trim() ? `<script>${js.replace(/<\/script/gi, "<\\/script")}</script>` : "";
  const doc = /<html[\s>]/i.test(html) ? html : `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${html}</body></html>`;
  const withHead = /<head[^>]*>/i.test(doc) ? doc.replace(/<head[^>]*>/i, (m) => `${m}<meta charset="utf-8">${BRIDGE}${style}`) : `${BRIDGE}${style}${doc}`;
  return /<\/body>/i.test(withHead) ? withHead.replace(/<\/body>/i, `${script}</body>`) : withHead + script;
}

/**
 * HTML & Web Design Lab: HTML, CSS and JavaScript side by side with a live preview. The preview is
 * a sandboxed iframe without same-origin access, so the student's page can't read the site's
 * cookies or call its APIs. Phone, tablet and desktop widths; console; element inspector.
 */
export function WebLab({ locale, L, html, css, js, template, onChange, compact }: { locale: Locale; L: IctLabels; html?: string; css?: string; js?: string; template?: string; onChange?: (v: { html: string; css: string; js: string }) => void; compact?: boolean }) {
  const start = useMemo(() => {
    const t = WEB_TEMPLATES[template ?? ""];
    return { html: html ?? t?.html ?? WEB_TEMPLATES.start.html, css: css ?? t?.css ?? "", js: js ?? t?.js ?? "" };
  }, [html, css, js, template]);
  const [code, setCode] = useState(start);
  const [tab, setTab] = useState<"html" | "css" | "javascript">("html");
  const [view, setView] = useState<"code" | "preview">("code");
  const [vp, setVp] = useState<keyof typeof VIEWPORTS>("desktop");
  const [doc, setDoc] = useState(() => compose(start.html, start.css, start.js));
  const [logs, setLogs] = useState<{ t: string; a: string }[]>([]);
  const [inspect, setInspect] = useState(false);
  const [picked, setPicked] = useState("");
  const frame = useRef<HTMLIFrameElement>(null);
  const [confirm, dialog] = useConfirm(locale);
  const mark = useLabUse();

  useEffect(() => {
    const id = setTimeout(() => {
      setLogs([]);
      setDoc(compose(code.html, code.css, code.js));
    }, 400);
    return () => clearTimeout(id);
  }, [code]);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || !e.data?.ndWeb) return;
      if (e.data.t === "inspect") setPicked(String(e.data.a));
      else setLogs((l) => [...l.slice(-49), { t: String(e.data.t), a: String(e.data.a) }]);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ ndInspect: inspect }, "*");
  }, [inspect, doc]);

  const edit = (k: "html" | "css" | "js", v: string) => {
    mark();
    setCode((c) => {
      const next = { ...c, [k]: v };
      onChange?.(next);
      return next;
    });
  };
  const reset = async () => {
    if (!(await confirm({ title: L.resetConfirm, text: L.resetText, mode: "forever", confirmLabel: L.reset, icon: <RotateCcw /> }))) return;
    setCode(start);
    onChange?.(start);
  };
  const key = tab === "javascript" ? "js" : tab;

  return (
    <LabFrame className={compact ? "p-3 sm:p-4" : undefined}>
      {dialog}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex rounded-full bg-muted p-0.5 lg:hidden">
          <button type="button" onClick={() => setView("code")} className={chip(view === "code")}>
            <Code2 className="mr-1 inline size-3.5" />
            {L.code}
          </button>
          <button type="button" onClick={() => setView("preview")} className={chip(view === "preview")}>
            <Eye className="mr-1 inline size-3.5" />
            {L.preview}
          </button>
        </span>
        {!template && !html && (
          <span className="flex flex-wrap gap-1">
            {Object.entries(WEB_TEMPLATES).map(([k, t]) => (
              <button key={k} type="button" onClick={() => (setCode(t), onChange?.(t))} className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
                {t.label}
              </button>
            ))}
          </span>
        )}
        <button type="button" onClick={reset} aria-label={L.reset} title={L.reset} className="ml-auto grid size-9 place-items-center rounded-full hover:bg-muted">
          <RotateCcw className="size-4" />
        </button>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className={cn("min-w-0", view === "preview" && "max-lg:hidden")}>
          <div className="mb-2 flex gap-1">
            {(["html", "css", "javascript"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} className={cn("rounded-t-xl px-3 py-1.5 font-mono text-xs font-bold", tab === t ? "bg-foreground text-background" : "bg-muted")}>
                {t === "javascript" ? "JS" : t.toUpperCase()}
              </button>
            ))}
          </div>
          <CodeEditor key={tab} value={code[key]} onChange={(v) => edit(key, v)} lang={tab} label={tab} minHeight={compact ? 200 : 300} />
        </div>
        <div className={cn("flex min-w-0 flex-col gap-2", view === "code" && "max-lg:hidden")}>
          <div className="flex items-center gap-1">
            {(
              [
                ["phone", Smartphone],
                ["tablet", Tablet],
                ["desktop", Monitor],
              ] as const
            ).map(([k, I]) => (
              <button key={k} type="button" onClick={() => setVp(k)} aria-label={L.device[k]} title={L.device[k]} className={cn("grid size-9 place-items-center rounded-full", vp === k ? "bg-foreground text-background" : "hover:bg-muted")}>
                <I className="size-4" />
              </button>
            ))}
            <button type="button" onClick={() => setInspect((x) => !x)} className={cn("ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold", inspect ? "bg-primary text-primary-foreground" : "bg-muted")}>
              <MousePointerClick className="size-3.5" /> {L.inspector}
            </button>
          </div>
          <div className="nd-scroll-thin overflow-x-auto rounded-2xl border border-border bg-white">
            <iframe
              ref={frame}
              title={L.preview}
              srcDoc={doc}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              className="mx-auto block h-[340px] bg-white lg:h-[380px]"
              style={{ width: VIEWPORTS[vp] ? `${VIEWPORTS[vp]}px` : "100%" }}
            />
          </div>
          {inspect && <p className="rounded-xl bg-muted/60 px-3 py-2 font-mono text-xs">{picked || L.inspectorHint}</p>}
          <div className="rounded-2xl bg-[#0f1115] text-[#e6e6e6]">
            <p className="flex items-center gap-1.5 border-b border-white/10 px-3 py-1.5 text-xs font-semibold text-white/70">
              <Terminal className="size-3.5" /> {L.console}
            </p>
            <pre className="nd-scroll-thin max-h-32 min-h-10 overflow-auto whitespace-pre-wrap px-3 py-2 font-mono text-xs">
              {logs.length === 0 ? <span className="text-white/40">console.log(...) এখানে দেখাবে</span> : logs.map((l, i) => <span key={i} className={cn("block", l.t === "error" ? "text-rose-300" : l.t === "warn" ? "text-amber-300" : l.t === "alert" ? "text-sky-300" : "")}>{l.t === "alert" ? `⚑ alert: ${l.a}` : l.a}</span>)}
            </pre>
          </div>
        </div>
      </div>
    </LabFrame>
  );
}
