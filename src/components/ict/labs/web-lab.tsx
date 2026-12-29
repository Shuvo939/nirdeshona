"use client";

import { Code2, Download, Eye, Monitor, MousePointerClick, Play, Smartphone, Tablet, Terminal } from "@/components/icons";
import { useEffect, useMemo, useRef, useState } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import { addToBody, HTML_PIECES, noLocalFiles, readHtml } from "@/lib/ict/html-tools";
import { WEB_EXPERIMENTS } from "@/lib/ict/playground";
import { findPageKnobs, turn } from "@/lib/ict/tune";
import { cn } from "@/lib/utils";

import { CodeEditor } from "../code-editor";
import { KnobPanel } from "../knobs";
import { Bench, Slider, useBench } from "@/components/course-kit/bench";
import { chip, chipRow } from "./shared";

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
  list: {
    label: "তালিকা",
    html: '<h2>আজকের কাজ</h2>\n<ol type="1">\n  <li>ICT পড়া\n    <ul type="disc">\n      <li>HTML</li>\n      <li>C প্রোগ্রামিং</li>\n    </ul>\n  </li>\n  <li>মাঠে খেলা</li>\n</ol>\n',
    css: "",
    js: "",
  },
  form: {
    label: "ফর্ম",
    html: '<h2>ভর্তি ফর্ম</h2>\n<form action="#" method="post">\n  <p>নাম: <input type="text" name="name" size="20"></p>\n  <p>পাসওয়ার্ড: <input type="password" name="pass"></p>\n  <p>\n    বিভাগ:\n    <input type="radio" name="dept" value="sci"> বিজ্ঞান\n    <input type="radio" name="dept" value="hum"> মানবিক\n  </p>\n  <p>জেলা:\n    <select name="district">\n      <option>ঢাকা</option>\n      <option>খুলনা</option>\n    </select>\n  </p>\n  <input type="submit" value="পাঠাও">\n  <input type="reset" value="মুছো">\n</form>\n',
    css: "",
    js: "",
  },
};

const VIEWPORTS = { phone: 375, tablet: 768, desktop: 0 } as const;
type Page = { html: string; css: string; js: string };
const EXPERIMENTS = WEB_EXPERIMENTS.map((e) => ({ title: e.title, ask: e.ask, see: e.see, set: { html: e.html, css: e.css ?? "", js: "" } }));

/** Console and the element inspector, injected into the sandboxed preview. */
const BRIDGE = `<script>(function(){var send=function(t,a){try{parent.postMessage({ndWeb:1,t:t,a:a},"*")}catch(e){}};["log","info","warn","error"].forEach(function(k){var o=console[k];console[k]=function(){send(k,[].map.call(arguments,function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" "));o&&o.apply(console,arguments)}});window.onerror=function(m,s,l){send("error",m+" (লাইন "+l+")")};window.alert=function(m){send("alert",String(m))};document.addEventListener("click",function(e){if(!window.__ndInspect)return;e.preventDefault();e.stopPropagation();var el=e.target,p=[];while(el&&el.tagName&&p.length<5){p.unshift(el.tagName.toLowerCase()+(el.id?"#"+el.id:"")+(el.className&&typeof el.className==="string"?"."+el.className.trim().split(/\\s+/).join("."):""));el=el.parentElement}send("inspect",p.join(" > "))},true);window.addEventListener("message",function(e){if(e.data&&e.data.ndInspect!==undefined)window.__ndInspect=e.data.ndInspect})})();</script>`;

function compose({ html, css, js }: Page, bridge = BRIDGE) {
  const style = css.trim() ? `<style>${css}</style>` : "";
  const script = js.trim() ? `<script>${js.replace(/<\/script/gi, "<\\/script")}</script>` : "";
  const doc = /<html[\s>]/i.test(html) ? html : `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${html}</body></html>`;
  const withHead = /<head[^>]*>/i.test(doc) ? doc.replace(/<head[^>]*>/i, (m) => `${m}<meta charset="utf-8">${bridge}${style}`) : `${bridge}${style}${doc}`;
  return /<\/body>/i.test(withHead) ? withHead.replace(/<\/body>/i, `${script}</body>`) : withHead + script;
}

/**
 * HTML & Web Design Lab: HTML, CSS and JavaScript side by side with a live preview. The preview is
 * a sandboxed iframe without same-origin access, so the student's page can't read the site's
 * cookies or call its APIs. Tags to put in with a tap, sliders for the values in the code, the page's
 * tree with its mistakes, any width, console and element inspector.
 */
export function WebLab({ L, html, css, js, template, onChange, compact }: { locale: Locale; L: IctLabels; html?: string; css?: string; js?: string; template?: string; onChange?: (v: Page) => void; compact?: boolean }) {
  const t0 = WEB_TEMPLATES[template ?? ""];
  const bench = useBench<Page>({ html: html ?? t0?.html ?? WEB_TEMPLATES.start.html, css: css ?? t0?.css ?? (html === undefined ? WEB_TEMPLATES.start.css : ""), js: js ?? t0?.js ?? (html === undefined ? WEB_TEMPLATES.start.js : "") });
  const code = bench.s;
  const [tab, setTab] = useState<"html" | "css" | "javascript">("html");
  const [view, setView] = useState<"code" | "preview">("code");
  const [tool, setTool] = useState<null | "tags" | "knobs" | "tree">(null);
  const [group, setGroup] = useState(0);
  const [width, setWidth] = useState(0);
  const [auto, setAuto] = useState(true);
  const [doc, setDoc] = useState(() => noLocalFiles(compose(code)));
  const [logs, setLogs] = useState<{ t: string; a: string }[]>([]);
  const [inspect, setInspect] = useState(false);
  const [picked, setPicked] = useState("");
  const [placed, setPlaced] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const insert = useRef<((text: string) => void) | null>(null);
  const tell = useRef(onChange);
  const told = useRef(code);
  const tree = useMemo(() => readHtml(code.html), [code.html]);
  const knobs = useMemo(() => (tab === "javascript" ? [] : findPageKnobs(code[tab], tab)), [code, tab]);

  useEffect(() => {
    tell.current = onChange;
  });
  // Typing, undo, experiments and saved pages all arrive here.
  useEffect(() => {
    if (told.current === code) return;
    told.current = code;
    tell.current?.(code);
  }, [code]);
  const show = () => {
    setLogs([]);
    setDoc(noLocalFiles(compose(code)));
  };
  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(() => {
      setLogs([]);
      setDoc(noLocalFiles(compose(code)));
    }, 300);
    return () => clearTimeout(id);
  }, [code, auto]);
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

  const key = tab === "javascript" ? "js" : tab;
  const put = (piece: string) => {
    if (tab === "html" && placed && insert.current) return insert.current(piece);
    setTab("html");
    bench.set({ html: addToBody(code.html, piece) });
  };
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([compose(code, "")], { type: "text/html" }));
    a.download = "index.html";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Bench lab="web" bench={bench} experiments={EXPERIMENTS}>
      <div className={chipRow}>
        <span className="inline-flex shrink-0 rounded-full bg-muted p-0.5 lg:hidden">
          <button type="button" onClick={() => setView("code")} className={chip(view === "code")}>
            <Code2 className="mr-1 inline size-3.5" />
            {L.code}
          </button>
          <button type="button" onClick={() => setView("preview")} className={chip(view === "preview")}>
            <Eye className="mr-1 inline size-3.5" />
            {L.preview}
          </button>
        </span>
        {!template &&
          html === undefined &&
          Object.entries(WEB_TEMPLATES).map(([k, t]) => (
            <button key={k} type="button" onClick={() => bench.set({ html: t.html, css: t.css, js: t.js })} className={chip(code.html === t.html)}>
              {t.label}
            </button>
          ))}
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className={cn("min-w-0", view === "preview" && "max-lg:hidden")}>
          <div className="mb-2 flex gap-1">
            {(["html", "css", "javascript"] as const).map((t) => (
              <button key={t} type="button" onClick={() => (setTab(t), setPlaced(false))} className={cn("rounded-t-xl px-3 py-1.5 font-mono text-xs font-bold", tab === t ? "bg-foreground text-background" : "bg-muted")}>
                {t === "javascript" ? "JS" : t.toUpperCase()}
              </button>
            ))}
          </div>
          <CodeEditor key={tab} value={code[key]} onChange={(v) => v !== code[key] && bench.set({ [key]: v })} lang={tab} label={tab} minHeight={compact ? 200 : 300} maxHeight={560} onCursor={(p) => setPlaced(p.line > 1 || p.col > 1)} onRun={show} apiRef={insert} />
          <div className={cn(chipRow, "mt-2")}>
            {(
              [
                ["tags", "ট্যাগ বসাও"],
                ["knobs", "মান বদলাও"],
                ["tree", `গঠন ও ভুল${tree.faults.length ? ` (${tree.faults.length.toLocaleString("bn-BD")})` : ""}`],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" aria-expanded={tool === k} onClick={() => setTool(tool === k ? null : k)} className={cn(chip(tool === k), k === "tree" && tree.faults.length > 0 && tool !== k && "bg-danger-soft")}>
                {l}
              </button>
            ))}
          </div>
          {tool === "tags" && (
            <div className="mt-2 rounded-2xl bg-muted/50 p-3">
              <div className={chipRow}>
                {HTML_PIECES.map((g, i) => (
                  <button key={g.group} type="button" onClick={() => setGroup(i)} className={cn(chip(group === i), group !== i && "bg-card")}>
                    {g.group}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {HTML_PIECES[group].items.map(([l, piece]) => (
                  <button key={l} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => put(piece)} className="h-9 rounded-xl bg-card px-3 text-sm font-semibold shadow-soft active:scale-95">
                    {l}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">কার্সর যেখানে আছে সেখানে বসবে। কোথাও না রাখলে পেজের শেষে।</p>
            </div>
          )}
          {tool === "knobs" && (
            <div className="mt-2 rounded-2xl bg-muted/50 p-3">
              {knobs.length ? <KnobPanel knobs={knobs} onTurn={(k, v) => bench.set({ [key]: turn(code[key], k, v) })} /> : <p className="text-sm text-muted-foreground">এখানে বদলানোর মতো মান নেই। {tab === "html" ? 'border="1" বা bgcolor="yellow"-এর মতো অ্যাট্রিবিউট' : "padding: 16px বা color: #ff0000-এর মতো মান"} থাকলে এখানে আসবে।</p>}
            </div>
          )}
          {tool === "tree" && (
            <div className="mt-2 rounded-2xl bg-muted/50 p-3 text-sm">
              {tree.faults.length > 0 ? (
                <ul className="mb-2 flex flex-col gap-1">
                  {tree.faults.map((f, i) => (
                    <li key={i} className="rounded-xl bg-danger-soft px-3 py-1.5">
                      <b>লাইন {f.line}:</b> {f.text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mb-2 font-semibold text-success">সব ট্যাগ ঠিকমতো খোলা ও বন্ধ আছে।</p>
              )}
              <ul className="nd-scroll-thin max-h-64 overflow-auto font-mono text-[13px]">
                {tree.nodes.map((n, i) => (
                  <li key={i} className="whitespace-nowrap py-0.5" style={{ paddingLeft: Math.min(n.depth, 10) * 14 }}>
                    <b>{n.tag}</b> <span className="text-muted-foreground">{n.attrs}</span> <span className="font-sans text-muted-foreground">{n.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className={cn("flex min-w-0 flex-col gap-2", view === "code" && tool !== "knobs" && tool !== "tags" && "max-lg:hidden")}>
          <div className="flex items-center gap-1">
            {(
              [
                ["phone", Smartphone],
                ["tablet", Tablet],
                ["desktop", Monitor],
              ] as const
            ).map(([k, I]) => (
              <button key={k} type="button" onClick={() => setWidth(VIEWPORTS[k])} aria-label={L.device[k]} title={L.device[k]} className={cn("grid size-9 place-items-center rounded-full", width === VIEWPORTS[k] ? "bg-foreground text-background" : "hover:bg-muted")}>
                <I className="size-4" />
              </button>
            ))}
            <span className="flex-1" />
            {!auto && (
              <button type="button" onClick={show} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground">
                <Play className="size-3.5" /> {L.run}
              </button>
            )}
            <button type="button" onClick={() => setAuto((x) => !x)} aria-pressed={auto} title="লেখার সঙ্গে সঙ্গে দেখাও" className={cn("h-9 rounded-full px-3 text-xs font-semibold", auto ? "bg-foreground text-background" : "bg-muted")}>
              লাইভ
            </button>
            <button type="button" onClick={() => setInspect((x) => !x)} aria-pressed={inspect} aria-label={L.inspector} title={L.inspector} className={cn("grid size-9 place-items-center rounded-full", inspect ? "bg-foreground text-background" : "hover:bg-muted")}>
              <MousePointerClick className="size-4" />
            </button>
            <button type="button" onClick={download} aria-label={L.download} title={L.download} className="grid size-9 place-items-center rounded-full hover:bg-muted">
              <Download className="size-4" />
            </button>
          </div>
          {width > 0 && <Slider title="পেজের চওড়া" value={width} min={240} max={1280} step={10} show={`${width}px`} onChange={setWidth} />}
          <div className="nd-scroll-thin overflow-x-auto rounded-2xl border border-border bg-white">
            <iframe ref={frame} title={L.preview} srcDoc={doc} sandbox="allow-scripts" referrerPolicy="no-referrer" className="mx-auto block h-[340px] bg-white lg:h-[380px]" style={{ width: width ? `${width}px` : "100%" }} />
          </div>
          {inspect && <p className="rounded-xl bg-muted/60 px-3 py-2 font-mono text-xs">{picked || L.inspectorHint}</p>}
          <div className="rounded-2xl bg-ide text-ide-text">
            <p className="flex items-center gap-1.5 border-b border-white/10 px-3 py-1.5 text-xs font-semibold text-white/70">
              <Terminal className="size-3.5" /> {L.console}
            </p>
            <pre className="nd-scroll-thin max-h-32 min-h-10 overflow-auto whitespace-pre-wrap px-3 py-2 font-mono text-xs">
              {logs.length === 0 ? <span className="text-white/40">console.log(...) এখানে দেখাবে</span> : logs.map((l, i) => <span key={i} className={cn("block", l.t === "error" ? "text-rose-300" : l.t === "warn" ? "text-amber-300" : l.t === "alert" ? "text-sky-300" : "")}>{l.t === "alert" ? `⚑ alert: ${l.a}` : l.a}</span>)}
            </pre>
          </div>
        </div>
      </div>
    </Bench>
  );
}
