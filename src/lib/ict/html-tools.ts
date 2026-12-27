/* Reading a learner's HTML without running it: the tree of tags, and the mistakes in opening and closing them. */

const VOID = new Set("area base br col embed frame hr img input link meta param source track wbr".split(" "));

export type HtmlNode = { depth: number; tag: string; attrs: string; text: string; line: number };
export type HtmlFault = { line: number; text: string };

export function readHtml(html: string): { nodes: HtmlNode[]; faults: HtmlFault[] } {
  const nodes: HtmlNode[] = [];
  const faults: HtmlFault[] = [];
  const open: { tag: string; line: number; node: HtmlNode }[] = [];
  // Comments and the insides of style and script are not tags; blanked with the lines kept.
  const s = html.replace(/<!--[\s\S]*?-->|(?<=<(style|script)\b[^>]*>)[\s\S]*?(?=<\/\1)/gi, (m) => m.replace(/[^\n]/g, " "));
  const line = (i: number) => s.slice(0, i).split("\n").length;
  for (const m of s.matchAll(/<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|'[^']*'|[^<>"'])*)(>?)|([^<]+)/gi)) {
    if (m[5] !== undefined) {
      const t = m[5].replace(/\s+/g, " ").trim();
      const top = open[open.length - 1]?.node;
      if (t && top && !top.text) top.text = t.slice(0, 40);
      continue;
    }
    const tag = m[2].toLowerCase();
    const at = line(m.index);
    if (!m[4]) faults.push({ line: at, text: `<${m[1]}${tag} ট্যাগের শেষে > নেই` });
    if (((m[3].match(/"/g) ?? []).length + (m[3].match(/'/g) ?? []).length) % 2) faults.push({ line: at, text: `<${tag}> ট্যাগে উদ্ধৃতি চিহ্ন শুরু হয়ে শেষ হয়নি` });
    if (!m[1]) {
      const node = { depth: open.length, tag, attrs: m[3].replace(/\/$/, "").replace(/\s+/g, " ").trim(), text: "", line: at };
      nodes.push(node);
      if (!VOID.has(tag)) open.push({ tag, line: at, node });
      continue;
    }
    if (VOID.has(tag)) {
      faults.push({ line: at, text: `<${tag}> খালি ট্যাগ, এর শেষ ট্যাগ </${tag}> হয় না` });
      continue;
    }
    const k = open.map((o) => o.tag).lastIndexOf(tag);
    if (k < 0) {
      faults.push({ line: at, text: `</${tag}> আছে, কিন্তু তার আগে <${tag}> খোলা নেই` });
      continue;
    }
    for (const o of open.splice(k).slice(1)) faults.push({ line: o.line, text: `<${o.tag}> বন্ধ হওয়ার আগেই </${tag}> এসে গেছে। যেটি পরে খোলা, সেটি আগে বন্ধ হবে` });
  }
  for (const o of open) faults.push({ line: o.line, text: `<${o.tag}> খোলা হয়েছে, </${o.tag}> দিয়ে বন্ধ করা হয়নি` });
  return { nodes, faults: faults.sort((a, b) => a.line - b.line).slice(0, 12) };
}

/** Ready pieces for the "put a tag" menu. */
export const HTML_PIECES: { group: string; items: [label: string, code: string][] }[] = [
  { group: "লেখা", items: [["h1 শিরোনাম", "<h1>শিরোনাম</h1>"], ["p অনুচ্ছেদ", "<p>এখানে লেখো</p>"], ["b মোটা", "<b>মোটা</b>"], ["i বাঁকা", "<i>বাঁকা</i>"], ["u নিচে দাগ", "<u>নিচে দাগ</u>"], ["sup উপরে", "x<sup>2</sup>"], ["sub নিচে", "H<sub>2</sub>O"], ["br নতুন লাইন", "<br>"], ["hr রেখা", "<hr>"], ["font", '<font color="blue" size="5" face="Arial">রঙিন লেখা</font>']] },
  { group: "তালিকা", items: [["ol ক্রমিক", '<ol type="1" start="1">\n  <li>প্রথম</li>\n  <li>দ্বিতীয়</li>\n</ol>'], ["ul বুলেট", '<ul type="disc">\n  <li>চা</li>\n  <li>কফি</li>\n</ul>'], ["dl সংজ্ঞা", "<dl>\n  <dt>HTML</dt>\n  <dd>ওয়েবপেজের কাঠামোর ভাষা</dd>\n</dl>"]] },
  { group: "লিংক ও ছবি", items: [["a লিংক", '<a href="https://www.nirdeshona.com" target="_blank">নির্দেশনা</a>'], ["পাতার ভেতরে লিংক", '<a href="#niche">নিচে যাও</a>\n<p id="niche">এখানে আসবে</p>'], ["img ছবি", '<img src="/apple-icon.png" alt="লোগো" width="120" height="120">']] },
  { group: "টেবিল", items: [["table", '<table border="1" cellpadding="8">\n  <tr><th>নাম</th><th>রোল</th></tr>\n  <tr><td>মিতু</td><td>5</td></tr>\n</table>'], ["tr সারি", "<tr><td>নাম</td><td>রোল</td></tr>"], ["colspan", '<td colspan="2">দুই কলাম জুড়ে</td>'], ["rowspan", '<td rowspan="2">দুই সারি জুড়ে</td>']] },
  { group: "ফর্ম", items: [["form", '<form action="#" method="post">\n  নাম: <input type="text" name="name">\n  <input type="submit" value="পাঠাও">\n</form>'], ["radio", '<input type="radio" name="g" value="a"> ক\n<input type="radio" name="g" value="b"> খ'], ["checkbox", '<input type="checkbox" name="c"> রাজি'], ["select", "<select>\n  <option>ঢাকা</option>\n  <option>খুলনা</option>\n</select>"], ["textarea", '<textarea rows="4" cols="30">ঠিকানা</textarea>']] },
];

/** The page with a piece put at the end of its body (used until the learner has placed the cursor). */
export function addToBody(html: string, piece: string): string {
  const k = html.toLowerCase().lastIndexOf("</body>");
  return k < 0 ? `${html.trimEnd()}\n${piece}\n` : `${html.slice(0, k).trimEnd()}\n${piece}\n${html.slice(k)}`;
}

/**
 * A sample page names files that don't exist ("photo.jpg"). In a preview frame the browser would ask
 * this site for them, so they are pointed at nothing: a missing picture still shows its alt text.
 * Full addresses, data: and the site's own "/…" files are left alone.
 */
export function noLocalFiles(html: string): string {
  return html.replace(/(\s(?:src|poster|background)\s*=\s*)(["'])(?!\/|[a-z][a-z0-9+.-]*:)[^"']*\2/gi, "$1$2data:,$2");
}
