"use client";

import type { RunResult } from "./runner";

/*
 * JavaScript alone, with a console. The program runs in a worker inside a hidden frame that has no origin of its own and a
 * policy without any network: it cannot see the page, the site's cookies or its addresses. Removing the frame ends it.
 */
const PRELUDE = `"use strict";(()=>{const post=self.postMessage.bind(self);const show=(v,d=0)=>{if(typeof v==="string")return d?JSON.stringify(v):v;if(typeof v==="function")return"[Function"+(v.name?": "+v.name:"")+"]";if(typeof v==="bigint")return v+"n";if(v===null||typeof v!=="object")return String(v);if(v instanceof Error)return v.name+": "+v.message;if(v instanceof Date)return v.toISOString();if(d>3)return Array.isArray(v)?"[Array]":"[Object]";if(Array.isArray(v))return v.length?"[ "+v.slice(0,100).map(x=>show(x,d+1)).join(", ")+(v.length>100?", …":"")+" ]":"[]";if(v instanceof Map)return"Map("+v.size+") { "+[...v].map(([a,b])=>show(a,d+1)+" => "+show(b,d+1)).join(", ")+" }";if(v instanceof Set)return"Set("+v.size+") { "+[...v].map(x=>show(x,d+1)).join(", ")+" }";const k=Object.keys(v);return k.length?"{ "+k.slice(0,50).map(x=>x+": "+show(v[x],d+1)).join(", ")+" }":"{}"};let size=0;const say=(...a)=>{const s=a.map(x=>show(x)).join(" ")+"\\n";size+=s.length;if(size>200000){post({long:1});for(;;);}post({chunk:s})};const c=self.console;for(const k of["log","info","warn","error","debug"])c[k]=say;c.table=v=>say(v);c.clear=()=>{};self.alert=say;let lines=[],at=0,ask=false;self.prompt=(t="")=>{if(t)post({chunk:String(t)+" "});if(at<lines.length)return lines[at++];if(ask){post({wants:1});for(;;);}return null};let open=0;const end=()=>Promise.resolve().then(()=>setT(()=>{if(!open)post({end:1})},0));const setT=self.setTimeout.bind(self),clrT=self.clearTimeout.bind(self),setI=self.setInterval.bind(self),clrI=self.clearInterval.bind(self);const live=new Set();self.setTimeout=(f,ms,...a)=>{open++;const t=setT(()=>{live.delete(t);try{f(...a)}finally{open--;end()}},ms);live.add(t);return t};self.clearTimeout=t=>{if(live.delete(t)){open--;clrT(t);end()}};self.setInterval=(f,ms,...a)=>{open++;const t=setI(()=>f(...a),ms);live.add(t);return t};self.clearInterval=t=>{if(live.delete(t)){open--;clrI(t);end()}};self.addEventListener("unhandledrejection",e=>{post({error:show(e.reason),line:0})});self.__nd=(l,a)=>{lines=l;ask=a};self.__ndEnd=end})();`;

const FRAME = `<!DOCTYPE html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:"><script>addEventListener("message",e=>{if(!e.data||!e.data.src)return;const up=m=>parent.postMessage({ndJs:e.data.id,...m},"*");const w=new Worker(URL.createObjectURL(new Blob([e.data.src],{type:"text/javascript"})));w.onmessage=m=>up(m.data);w.onerror=m=>{m.preventDefault();up({error:m.message||"error",line:m.lineno||0,col:m.colno||0})}},{once:true});parent.postMessage({ndJsReady:1},"*")</script>`;

const LIMIT = 10_000;
let stopNow: (() => void) | null = null;
let seq = 0;

export const stopJs = () => stopNow?.();

export function runJs(code: string, input: string, onChunk?: (s: string) => void, ask = false): Promise<RunResult> {
  stopNow?.();
  return new Promise((resolve) => {
    const id = ++seq;
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.style.display = "none";
    frame.title = "JavaScript";
    const started = performance.now();
    let out = "";
    let timed = 0;
    const done = (r: Partial<RunResult>) => {
      clearTimeout(timed);
      window.removeEventListener("message", on);
      frame.remove();
      if (stopNow === stop) stopNow = null;
      resolve({ ok: true, out, ms: performance.now() - started, ...r });
    };
    const stop = () => done({ ok: false, stopped: true });
    const on = (e: MessageEvent) => {
      if (e.source !== frame.contentWindow) return;
      const m = e.data as { ndJsReady?: 1; ndJs?: number; chunk?: string; wants?: 1; end?: 1; long?: 1; error?: string; line?: number; col?: number };
      if (m.ndJsReady) {
        const lines = input ? input.replace(/\n$/, "").split("\n") : [];
        // All our own code stands on the first line, so the learner's line n is line n + 1.
        frame.contentWindow?.postMessage({ id, src: `${PRELUDE}__nd(${JSON.stringify(lines)},${ask});\n${code}\n;__ndEnd();` }, "*");
        timed = window.setTimeout(() => done({ ok: false, timedOut: true, error: `সময়সীমা (${LIMIT / 1000} সেকেন্ড) পেরিয়ে গেছে। অসীম লুপ বা না থামা setInterval আছে কি না দেখো।` }), LIMIT);
        return;
      }
      if (m.ndJs !== id) return;
      if (m.chunk !== undefined) {
        out += m.chunk;
        onChunk?.(m.chunk);
      } else if (m.wants) done({ wants: true });
      else if (m.long) done({ ok: false, error: "আউটপুট ২ লাখ অক্ষর ছাড়িয়ে গেছে, তাই থামানো হলো। লুপটা কি থামে?" });
      else if (m.error !== undefined) {
        const last = code.split("\n").length;
        const line = m.line ? Math.min(Math.max(1, m.line - 1), last) : 0;
        const text = sayJs(m.error);
        done({ ok: false, error: `${line ? `লাইন ${line}: ` : ""}${text}`, errors: line ? [{ line, col: m.col || 1, len: 0, text: text.split("\n")[0] }] : [] });
      } else if (m.end) done({});
    };
    window.addEventListener("message", on);
    stopNow = stop;
    frame.srcdoc = FRAME;
    document.body.append(frame);
  });
}

const JS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/ReferenceError: (?:Can't find variable: )?(\S+)(?: is not defined)?/, (m) => `'${m[1]}' নামে কিছু নেই। বানান দেখো, বা আগে let দিয়ে ঘোষণা করো।`],
  [/Assignment to constant variable/, () => "const দিয়ে ঘোষণা করা মান বদলানো যায় না। বদলাতে হলে let লেখো।"],
  [/Cannot read propert(?:y|ies) of (undefined|null)/, (m) => `${m[1]}-এর ভেতর থেকে কিছু নেওয়া যায় না। মানটি আগে তৈরি হয়েছে কি না দেখো।`],
  [/(\S+) is not a function/, (m) => `${m[1]} কোনো ফাংশন নয়। নামের বানান দেখো।`],
  [/Identifier '([^']+)' has already been declared/, (m) => `'${m[1]}' নামটি আগেই একবার ঘোষণা করা হয়েছে।`],
  [/missing \) after argument list/, () => "বন্ধ করার ) বা একটি কমা বাদ পড়েছে।"],
  [/Unexpected end of input/, () => "শেষে একটি } বা ) বাদ পড়েছে।"],
  [/Invalid or unexpected token|unterminated string/i, () => "উদ্ধৃতি চিহ্ন বন্ধ হয়নি, বা এমন চিহ্ন আছে যা JavaScript বোঝে না।"],
  [/Maximum call stack|too much recursion/i, () => "ফাংশন নিজেকে থামা ছাড়া ডেকেই চলেছে। থামার শর্ত দেখো।"],
  [/SyntaxError/, () => "ব্যাকরণে ভুল: এই লাইনে বা ঠিক আগের লাইনে বন্ধনী ও চিহ্ন দেখো।"],
];
function sayJs(msg: string): string {
  const m = msg.replace(/^Uncaught /, "");
  const hit = JS.map(([re, f]) => [m.match(re), f] as const).find(([x]) => x);
  return hit ? `${hit[1](hit[0]!)}\n${m}` : m;
}
