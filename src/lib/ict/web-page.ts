/*
 * A learner's web page as one document for the preview frame. The frame is a sandbox without an origin: the page cannot see the
 * site's cookies, storage or addresses. What the page says to its console, and a tap on a link to another page of the project, come back as messages.
 */
import { noLocalFiles } from "./html-tools";

export type WebFile = { name: string; code: string };

/** Console, element inspector and links between the project's own pages. */
const BRIDGE = `<script>(function(){var send=function(t,a){try{parent.postMessage({ndWeb:1,t:t,a:a},"*")}catch(e){}};["log","info","warn","error"].forEach(function(k){var o=console[k];console[k]=function(){send(k,[].map.call(arguments,function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" "));o&&o.apply(console,arguments)}});window.onerror=function(m,s,l){send("error",m+" (লাইন "+l+")")};window.alert=function(m){send("alert",String(m))};window.confirm=function(m){send("alert",String(m));return true};window.prompt=function(m,d){send("alert",String(m||""));return d===undefined?null:d};document.addEventListener("click",function(e){var l=e.target&&e.target.closest&&e.target.closest("a[href]");if(!window.__ndInspect){if(!l)return;var h=l.getAttribute("href");if(h.charAt(0)==="#"){e.preventDefault();var y=h.length>1&&(document.getElementById(decodeURIComponent(h.slice(1)))||document.getElementsByName(decodeURIComponent(h.slice(1)))[0]);if(y)y.scrollIntoView();else if(h==="#")scrollTo(0,0);return}e.preventDefault();send("go",h);return}e.preventDefault();e.stopPropagation();var el=e.target,p=[];while(el&&el.tagName&&p.length<5){p.unshift(el.tagName.toLowerCase()+(el.id?"#"+el.id:"")+(el.className&&typeof el.className==="string"?"."+el.className.trim().split(/\\s+/).join("."):""));el=el.parentElement}send("inspect",p.join(" > "))},true);document.addEventListener("submit",function(e){if(e.defaultPrevented)return;e.preventDefault();var q=[];try{new FormData(e.target).forEach(function(v,k){q.push(k+" = "+(typeof v==="string"?v:v.name))})}catch(x){}send("form",q.join(", "))});window.addEventListener("message",function(e){if(e.data&&e.data.ndInspect!==undefined)window.__ndInspect=e.data.ndInspect})})();</script>`;

const safe = (js: string) => js.replace(/<\/script/gi, "<\\/script");
const clean = (u: string) => decodeURIComponent(u.trim().replace(/^\.\//, "").replace(/[?#].*$/, ""));
const find = (files: WebFile[], u: string) => {
  let n = "";
  try {
    n = clean(u);
  } catch {}
  return files.find((f) => f.name === n);
};

const LINK = /<link\b[^>]*>/gi;
const SCRIPT = /<script\b([^>]*)>\s*<\/script>/gi;
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"))?.slice(1).find((x) => x !== undefined);

/** The page names one of the project's own style or script files itself. */
const names = (html: string, files: WebFile[]) => ({
  css: [...html.matchAll(LINK)].some((m) => find(files, attr(m[0], "href") ?? "")),
  js: [...html.matchAll(SCRIPT)].some((m) => find(files, attr(`<s ${m[1]}>`, "src") ?? "")),
});

/** A bare piece of HTML gets a page around it. */
const whole = (html: string) => (/<html[\s>]/i.test(html) ? html : `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${html}</body></html>`);
const inHead = (doc: string, add: string) => (/<head[^>]*>/i.test(doc) ? doc.replace(/<head[^>]*>/i, (m) => m + add) : add + doc);
const inBody = (doc: string, add: string) => {
  const k = doc.toLowerCase().lastIndexOf("</body>");
  return k < 0 ? doc + add : doc.slice(0, k) + add + doc.slice(k);
};

/**
 * One page of the project with its own CSS and JavaScript put in place of their links. A page that names none of them gets
 * style.css and script.js by itself, as the older projects do.
 */
export function composePage(files: WebFile[], page = "index.html", bridge = true): string {
  const html = files.find((f) => f.name === page)?.code ?? "";
  const has = names(html, files);
  let doc = whole(html)
    .replace(LINK, (m) => {
      const f = find(files, attr(m, "href") ?? "");
      return f ? `<style>${f.code}</style>` : m;
    })
    .replace(SCRIPT, (m, a: string) => {
      const f = find(files, attr(`<s ${a}>`, "src") ?? "");
      return f ? `<script>${safe(f.code)}</script>` : m;
    });
  const css = has.css ? "" : (files.find((f) => f.name === "style.css")?.code ?? "");
  const js = has.js ? "" : (files.find((f) => f.name === "script.js")?.code ?? "");
  doc = inHead(doc, `<meta charset="utf-8">${bridge ? BRIDGE : ""}${css.trim() ? `<style>${css}</style>` : ""}`);
  return noLocalFiles(js.trim() ? inBody(doc, `<script>${safe(js)}</script>`) : doc);
}

/**
 * For a page somebody else made: it may run its own code and show pictures of this site or its own, and reach nothing else.
 * The rule stands before the page's first letter, so nothing in the page can come ahead of it.
 */
export const guarded = (doc: string, origin: string) =>
  `<!DOCTYPE html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: ${origin}; font-src data:; media-src data:; form-action 'none'; base-uri 'none'">${doc}`;

/** The project's files as they must be outside the studio: pages name style.css and script.js themselves. */
export function linkedFiles(files: WebFile[]): WebFile[] {
  const full = (n: string) => !!files.find((f) => f.name === n)?.code.trim();
  return files.map((f) => {
    if (!/\.html?$/i.test(f.name)) return f;
    const has = names(f.code, files);
    const css = !has.css && full("style.css");
    const js = !has.js && full("script.js");
    if (!css && !js) return f;
    let doc = whole(f.code);
    if (css) doc = inHead(doc, '\n  <link rel="stylesheet" href="style.css">');
    if (js) doc = inBody(doc, '<script src="script.js"></script>\n');
    return { ...f, code: doc };
  });
}

/** Another page of the project a link leads to. */
export const pageOf = (files: WebFile[], href: string) => {
  const f = find(files, href);
  return f && /\.html?$/i.test(f.name) ? f.name : null;
};
