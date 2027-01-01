import type { Challenge, WebCheck } from "../types";

/* HTML, SQL and Python challenges. An HTML page is checked by its tags (lib/ict/web-check.ts), SQL by the rows that come out. */

const page = (body: string, title = "আমার পেজ") => `<!DOCTYPE html>\n<html>\n<head>\n  <title>${title}</title>\n</head>\n<body>\n${body.trim().split("\n").map((l) => "  " + l).join("\n")}\n</body>\n</html>\n`;
type Web = { key: string; level: 1 | 2 | 3; title: string; md: string; body: string; pageTitle?: string; checks: WebCheck[]; hints: string[]; explain: string };
const w = ({ body, pageTitle, ...x }: Web): Challenge => ({ ...x, chapter: 4, lang: "web", starter: page("<!-- এখানে লেখো -->", pageTitle ? "" : undefined), solution: page(body, pageTitle), tests: [] });

export const WEB_CHALLENGES: Challenge[] = [
  w({
    key: "web-first-page", level: 1, title: "প্রথম ওয়েব পেজ",
    md: "পেজের শিরোনাম (title) দাও `আমার কলেজ`। ভেতরে `<h1>` দিয়ে একটি বড় শিরোনাম আর `<p>` দিয়ে একটি অনুচ্ছেদ লেখো।",
    pageTitle: "আমার কলেজ",
    body: "<h1>স্বাগতম</h1>\n<p>এটি আমাদের কলেজের ওয়েব পেজ।</p>",
    checks: [{ say: "title-এ “আমার কলেজ” আছে", sel: "head > title", text: "আমার কলেজ" }, { say: "একটি h1 আছে, ভেতরে লেখা আছে", sel: "h1", n: 1, text: "\\S" }, { say: "অন্তত একটি p আছে, ভেতরে লেখা আছে", sel: "p", text: "\\S" }],
    hints: ["title থাকে head-এর ভেতরে। এটি পেজে নয়, ব্রাউজারের ট্যাবে দেখায়।", "h1 আর p দুটিই body-র ভেতরে, শেষে বন্ধ করার ট্যাগসহ।"],
    explain: "head-এ থাকে পেজ সম্পর্কে তথ্য, body-তে যা পাঠক দেখে।",
  }),
  w({
    key: "web-headings", level: 1, title: "ছয় মাপের শিরোনাম",
    md: "h1 থেকে h6 পর্যন্ত ছয়টি শিরোনাম বড় থেকে ছোট ক্রমে লেখো, আর সব শেষে একটি আড়াআড়ি রেখা দাও।",
    body: "<h1>শিরোনাম ১</h1>\n<h2>শিরোনাম ২</h2>\n<h3>শিরোনাম ৩</h3>\n<h4>শিরোনাম ৪</h4>\n<h5>শিরোনাম ৫</h5>\n<h6>শিরোনাম ৬</h6>\n<hr>",
    checks: [{ say: "h1 থেকে h6 ঠিক ক্রমে আছে", sel: "h1 ~ h2 ~ h3 ~ h4 ~ h5 ~ h6", text: "\\S" }, { say: "শিরোনামের পরে hr আছে", sel: "h6 ~ hr" }],
    hints: ["h1 সবচেয়ে বড়, h6 সবচেয়ে ছোট। h7 নেই।", "রেখার ট্যাগ hr। এর বন্ধ করার ট্যাগ লাগে না।"],
    explain: "hr, br ও img খালি ট্যাগ: ভেতরে কিছু থাকে না, তাই বন্ধও করতে হয় না।",
  }),
  w({
    key: "web-format", level: 1, title: "মোটা, বাঁকা, নিচে দাগ",
    md: "একটি অনুচ্ছেদে তিনটি শব্দ লেখো: একটি মোটা (bold), একটি বাঁকা (italic), একটির নিচে দাগ (underline)।",
    body: "<p>আমি <b>মোটা</b>, <i>বাঁকা</i> আর <u>দাগ দেওয়া</u> লেখা পারি।</p>",
    checks: [{ say: "p-এর ভেতরে মোটা লেখা আছে", sel: "p b, p strong", text: "\\S" }, { say: "p-এর ভেতরে বাঁকা লেখা আছে", sel: "p i, p em", text: "\\S" }, { say: "p-এর ভেতরে নিচে দাগ দেওয়া লেখা আছে", sel: "p u", text: "\\S" }],
    hints: ["ট্যাগের নাম ইংরেজি শব্দের প্রথম অক্ষর: b, i, u।"],
    explain: "একটির ভেতরে আরেকটিও বসানো যায়। তখন যেটি পরে খোলা হয়, সেটি আগে বন্ধ করতে হয়।",
  }),
  w({
    key: "web-link", level: 1, title: "একটি লিংক",
    md: "`নির্দেশনা` লেখায় ক্লিক করলে `https://www.nirdeshona.com` খুলবে, নতুন ট্যাবে: এমন একটি লিংক বানাও।",
    body: '<a href="https://www.nirdeshona.com" target="_blank">নির্দেশনা</a>',
    checks: [{ say: "লিংকের লেখা “নির্দেশনা”", sel: "a", text: "নির্দেশনা" }, { say: "href-এ ঠিক ঠিকানা আছে", sel: "a", attr: { href: "^https://www\\.nirdeshona\\.com/?$" } }, { say: "নতুন ট্যাবে খোলে", sel: "a", attr: { target: "^_blank$" } }],
    hints: ["লিংকের ট্যাগ a, ঠিকানা বসে href-এ।", "নতুন ট্যাবের জন্য target=\"_blank\"।"],
    explain: "https:// বাদ দিলে ব্রাউজার ঠিকানাটিকে নিজের সাইটের একটি ফাইল ধরে নেয়, তখন লিংক কাজ করে না।",
  }),
  w({
    key: "web-image", level: 1, title: "ছবি বসানো",
    md: "`/apple-icon.png` ছবিটি 120 চওড়া ও 120 উঁচু করে বসাও। ছবি না এলে যেন `লোগো` লেখা দেখায়।",
    body: '<img src="/apple-icon.png" alt="লোগো" width="120" height="120">',
    checks: [{ say: "src-এ ছবির ঠিকানা আছে", sel: "img", attr: { src: "^/apple-icon\\.png$" } }, { say: "চওড়া ও উচ্চতা 120", sel: "img", attr: { width: "^120(px)?$", height: "^120(px)?$" } }, { say: "বিকল্প লেখা “লোগো”", sel: "img", attr: { alt: "^লোগো$" } }],
    hints: ["img একটি খালি ট্যাগ, সব তথ্য বসে অ্যাট্রিবিউটে।", "ছবি না এলে যা দেখায় তার অ্যাট্রিবিউট alt।"],
    explain: "alt শুধু ছবি না এলে নয়, স্ক্রিন রিডার ব্যবহারকারীর জন্যও দরকার।",
  }),
  w({
    key: "web-ordered", level: 1, title: "A, B, C দিয়ে তালিকা",
    md: "তিনটি বিষয়ের একটি ক্রমিক তালিকা বানাও, যার নম্বর হবে A, B, C।",
    body: '<ol type="A">\n  <li>বাংলা</li>\n  <li>ইংরেজি</li>\n  <li>আইসিটি</li>\n</ol>',
    checks: [{ say: "ol-এর type হলো A", sel: "ol", attr: { type: "^A$" } }, { say: "তালিকায় তিনটি li আছে", sel: "ol > li", n: 3, text: "\\S" }],
    hints: ["ক্রমিক তালিকা ol, প্রতিটি বিষয় li।", "নম্বরের ধরন ঠিক করে type: 1, A, a, I, i।"],
    explain: "type=\"a\" দিলে ছোট হাতের a, b, c আসত। এখানে বড়-ছোট হাতের অক্ষরে তফাত আছে।",
  }),
  w({
    key: "web-formula", level: 2, title: "সূত্র লেখা: H₂O ও x²",
    md: "একটি অনুচ্ছেদে `H₂O` আর অন্য একটি অনুচ্ছেদে `(a + b)²` লেখো, HTML ট্যাগ দিয়ে।",
    body: "<p>H<sub>2</sub>O</p>\n<p>(a + b)<sup>2</sup></p>",
    checks: [{ say: "H-এর পরে নিচে 2, তারপর O", sel: "p", html: "H<sub>2</sub>O" }, { say: "বন্ধনীর পরে ওপরে 2", sel: "p", html: "\\)<sup>2</sup>" }],
    hints: ["নিচে নামে sub (subscript), ওপরে ওঠে sup (superscript)।", "শুধু 2-কে ট্যাগের ভেতরে রাখো।"],
    explain: "sub ও sup ভুলে অদলবদল হয় বেশি। সাবমেরিন নিচে চলে, এভাবে মনে রাখা যায়।",
  }),
  w({
    key: "web-font", level: 2, title: "রঙিন ও মাঝখানে লেখা",
    md: "`font` ট্যাগ দিয়ে একটি লেখা লাল রঙের ও 5 মাপের করো। লেখাটি থাকবে মাঝখানে সাজানো একটি অনুচ্ছেদে।",
    body: '<p align="center"><font color="red" size="5">স্বাধীনতা দিবস</font></p>',
    checks: [{ say: "অনুচ্ছেদ মাঝখানে", sel: "p", attr: { align: "^center$" } }, { say: "ভেতরের লেখা লাল", sel: "p font", attr: { color: "^(red|#f00|#ff0000)$" }, text: "\\S" }, { say: "মাপ 5", sel: "p font", attr: { size: "^5$" } }],
    hints: ["অনুচ্ছেদ সাজায় align, লেখার রং ও মাপ দেয় font।", "font-এর size 1 থেকে 7 পর্যন্ত হয়।"],
    explain: "font পুরোনো ট্যাগ, এখনকার সাইটে এ কাজ অন্যভাবে হয়। তবে HSC-র প্রশ্নে এটি আসে।",
  }),
  w({
    key: "web-nested-list", level: 2, title: "তালিকার ভেতরে তালিকা",
    md: "একটি ক্রমিক তালিকায় দুটি বিষয় রাখো: `ফল` ও `ফুল`। দুটির ভেতরেই দুটি করে নাম রাখো বুলেট তালিকায়।",
    body: "<ol>\n  <li>ফল\n    <ul>\n      <li>আম</li>\n      <li>কাঁঠাল</li>\n    </ul>\n  </li>\n  <li>ফুল\n    <ul>\n      <li>শাপলা</li>\n      <li>জবা</li>\n    </ul>\n  </li>\n</ol>",
    checks: [{ say: "বাইরের ol-এ দুটি li", sel: "body > ol > li", n: 2 }, { say: "দুটি li-র ভেতরেই ul আছে", sel: "body > ol > li > ul", n: 2 }, { say: "ভেতরে মোট চারটি নাম", sel: "body > ol > li > ul > li", n: 4, text: "\\S" }],
    hints: ["ভেতরের ul বসবে li খোলার পরে আর li বন্ধ হওয়ার আগে।", "বাইরেরটি ol, ভেতরের দুটি ul।"],
    explain: "ভেতরের তালিকা li-র বাইরে রাখলে চোখে প্রায় একই দেখায়, কিন্তু গঠন ভুল হয়।",
  }),
  w({
    key: "web-table", level: 2, title: "ফলাফলের টেবিল",
    md: "সীমানাসহ একটি টেবিল বানাও। প্রথম সারিতে শিরোনাম `নাম` ও `নম্বর`, তারপর দুজনের তথ্যের দুটি সারি।",
    body: '<table border="1">\n  <tr><th>নাম</th><th>নম্বর</th></tr>\n  <tr><td>দিশা</td><td>90</td></tr>\n  <tr><td>মিতু</td><td>85</td></tr>\n</table>',
    checks: [{ say: "টেবিলে সীমানা আছে", sel: "table", attr: { border: "^[1-9]" } }, { say: "মোট তিনটি সারি", sel: "table tr", n: 3 }, { say: "শিরোনাম দুটি th দিয়ে", sel: "tr:first-child > th", n: 2, text: "নাম|নম্বর" }, { say: "তথ্যের চারটি ঘর", sel: "tr > td", n: 4, text: "\\S" }],
    hints: ["table-এর ভেতরে সারি tr, তার ভেতরে ঘর।", "শিরোনামের ঘর th, সাধারণ ঘর td।"],
    explain: "HTML টেবিল সারি ধরে লেখা হয়। কলাম আলাদা করে লিখতে হয় না, ঘরের সংখ্যা থেকেই হয়।",
  }),
  w({
    key: "web-anchor", level: 2, title: "পেজের ভেতরে লাফ",
    md: "ওপরে একটি লিংক রাখো। ক্লিক করলে একই পেজের `id=\"contact\"` দেওয়া শিরোনামে যাবে।",
    body: '<a href="#contact">যোগাযোগ অংশে যাও</a>\n<p>মাঝের অনেক লেখা…</p>\n<h2 id="contact">যোগাযোগ</h2>',
    checks: [{ say: "লিংকের href হলো #contact", sel: "a", attr: { href: "^#contact$" }, text: "\\S" }, { say: "শিরোনামের id হলো contact", sel: "h1#contact, h2#contact, h3#contact, h4#contact, h5#contact, h6#contact", text: "\\S" }],
    hints: ["একই পেজের লিংকে ঠিকানার শুরুতে # দিতে হয়।", "# শুধু href-এ বসে, id-তে নয়।"],
    explain: "একে অভ্যন্তরীণ হাইপারলিংক বলে। লম্বা পেজে সূচিপত্র এভাবেই বানায়।",
  }),
  w({
    key: "web-image-link", level: 2, title: "ছবিতে ক্লিক করলে লিংক",
    md: "`/apple-icon.png` ছবিতে ক্লিক করলে `https://www.nirdeshona.com` খুলবে: এমন ব্যবস্থা করো।",
    body: '<a href="https://www.nirdeshona.com"><img src="/apple-icon.png" alt="নির্দেশনা" width="100"></a>',
    checks: [{ say: "ছবিটি লিংকের ভেতরে", sel: "a > img", n: 1, attr: { src: "^/apple-icon\\.png$" } }, { say: "লিংকের ঠিকানা ঠিক", sel: "a", attr: { href: "^https://www\\.nirdeshona\\.com/?$" } }],
    hints: ["a ট্যাগের ভেতরে লেখার বদলে img বসাও।"],
    explain: "a-এর ভেতরে যা থাকে তার সবটাতেই ক্লিক করা যায়: লেখা, ছবি বা দুটোই।",
  }),
  w({
    key: "web-colspan", level: 3, title: "ঘর জোড়া: colspan",
    md: "সীমানাসহ একটি টেবিল বানাও। প্রথম সারিতে একটিই ঘর `ফলাফল`, যা তিন কলাম জুড়ে থাকবে। দ্বিতীয় সারিতে তিনটি ঘর।",
    body: '<table border="1">\n  <tr><th colspan="3">ফলাফল</th></tr>\n  <tr><td>বাংলা</td><td>ইংরেজি</td><td>আইসিটি</td></tr>\n</table>',
    checks: [{ say: "টেবিলে সীমানা আছে", sel: "table", attr: { border: "^[1-9]" } }, { say: "প্রথম সারিতে একটি ঘর, তিন কলাম জুড়ে", sel: "tr:first-child > *", n: 1, attr: { colspan: "^3$" }, text: "ফলাফল" }, { say: "দ্বিতীয় সারিতে তিনটি ঘর", sel: "tr:nth-child(2) > *", n: 3, text: "\\S" }],
    hints: ["পাশাপাশি কলাম জোড়া দেয় colspan।", "জোড়া দেওয়া ঘরের বদলে বাকি দুটি ঘর আর লিখতে হয় না।"],
    explain: "একটি ঘর তিন কলামের জায়গা নিয়েছে। ওই সারিতে আরও ঘর লিখলে টেবিল পাশে বেড়ে যেত।",
  }),
  w({
    key: "web-rowspan", level: 3, title: "সারি জোড়া: rowspan",
    md: "সীমানাসহ একটি টেবিল বানাও যার বাঁয়ের ঘর `বিজ্ঞান` দুই সারি জুড়ে। ডানে ওপরে `পদার্থবিজ্ঞান`, নিচে `রসায়ন`।",
    body: '<table border="1">\n  <tr><td rowspan="2">বিজ্ঞান</td><td>পদার্থবিজ্ঞান</td></tr>\n  <tr><td>রসায়ন</td></tr>\n</table>',
    checks: [{ say: "টেবিলে সীমানা আছে", sel: "table", attr: { border: "^[1-9]" } }, { say: "“বিজ্ঞান” ঘরটি দুই সারি জুড়ে", sel: "tr:first-child > :first-child", attr: { rowspan: "^2$" }, text: "^\\s*বিজ্ঞান\\s*$" }, { say: "প্রথম সারির ডানে “পদার্থবিজ্ঞান”", sel: "tr:first-child > :nth-child(2)", text: "পদার্থবিজ্ঞান" }, { say: "দ্বিতীয় সারিতে শুধু “রসায়ন”", sel: "tr:nth-child(2) > *", n: 1, text: "রসায়ন" }],
    hints: ["ওপর-নিচ জোড়া দেয় rowspan।", "দ্বিতীয় সারিতে বাঁয়ের ঘরটি আর লিখবে না, সেটি আগের সারি থেকেই এসেছে।"],
    explain: "rowspan-এর ঘর নিচের সারিরও একটি জায়গা নেয়। তাই নিচের সারিতে একটি ঘর কম।",
  }),
  w({
    key: "web-form", level: 3, title: "ভর্তি ফরম",
    md: "একটি ফরম বানাও: নামের জন্য লেখার ঘর, পাসওয়ার্ডের ঘর, বিভাগের জন্য একই নামের দুটি রেডিও বোতাম, আর জমা দেওয়ার বোতাম।",
    body: '<form action="#" method="post">\n  নাম: <input type="text" name="name"><br>\n  পাসওয়ার্ড: <input type="password" name="pass"><br>\n  <input type="radio" name="dept" value="science"> বিজ্ঞান\n  <input type="radio" name="dept" value="arts"> মানবিক<br>\n  <input type="submit" value="জমা দাও">\n</form>',
    checks: [{ say: "ফরমে নামের লেখার ঘর আছে", sel: "form input[type=text]" }, { say: "পাসওয়ার্ডের ঘর আছে", sel: "form input[type=password]" }, { say: "একই নামের দুটি রেডিও বোতাম", sel: "form input[type=radio][name]", n: 2, same: "name" }, { say: "জমা দেওয়ার বোতাম আছে", sel: "form input[type=submit], form button" }],
    hints: ["সব কটির ট্যাগ input, আলাদা করে type।", "রেডিও বোতামের name এক না হলে দুটোই একসঙ্গে বাছা যায়।"],
    explain: "name একই থাকলে ব্রাউজার জানে বোতামগুলো এক দলের, তখন একটিই বাছা যায়।",
  }),
  w({
    key: "web-select", level: 3, title: "বাছাইয়ের তালিকা ও মন্তব্য",
    md: "একটি ফরমে তিনটি জেলার নামসহ একটি ড্রপডাউন, চার সারির একটি মন্তব্যের ঘর আর মুছে দেওয়ার (reset) বোতাম রাখো।",
    body: '<form>\n  <select name="district">\n    <option>ঢাকা</option>\n    <option>খুলনা</option>\n    <option>সিলেট</option>\n  </select><br>\n  <textarea name="comment" rows="4" cols="30"></textarea><br>\n  <input type="reset" value="মুছে দাও">\n</form>',
    checks: [{ say: "ড্রপডাউনে তিনটি জেলা", sel: "form select option", n: 3, text: "\\S" }, { say: "মন্তব্যের ঘর চার সারির", sel: "form textarea", attr: { rows: "^4$" } }, { say: "মুছে দেওয়ার বোতাম আছে", sel: "form input[type=reset], form button[type=reset]" }],
    hints: ["ড্রপডাউন select, ভেতরে প্রতিটি পছন্দ option।", "একাধিক লাইনের লেখার ঘর textarea, মাপ দেয় rows ও cols।"],
    explain: "textarea-র বন্ধ করার ট্যাগ লাগে, input-এর লাগে না।",
  }),
];

const STUDENT = "`student` টেবিলে আছে roll, name, section ও marks। ";
const PRODUCT = "`product` টেবিলে আছে id, name, category, price ও stock। ";
type Sql = { key: string; level: 1 | 2 | 3; title: string; md: string; ans: string; see?: string; setup?: string; hints: string[]; explain: string };
const s = ({ ans, see = "", ...x }: Sql): Challenge => ({ ...x, chapter: 6, lang: "sql", starter: "", solution: ans, tests: [{ input: see, out: ans }] });

export const SQL_CHALLENGES: Challenge[] = [
  s({
    key: "sql-all", level: 1, title: "পুরো টেবিল দেখা", md: `${STUDENT}সব রেকর্ডের সব ফিল্ড দেখাও।`, ans: "SELECT * FROM student;",
    hints: ["সব ফিল্ড বোঝাতে * লেখো।"], explain: "* মানে সব ফিল্ড, আর শর্ত না থাকায় সব রেকর্ড আসে।",
  }),
  s({
    key: "sql-two-fields", level: 1, title: "শুধু নাম আর নম্বর", md: `${STUDENT}সবার name ও marks দেখাও, এই ক্রমে।`, ans: "SELECT name, marks FROM student;",
    hints: ["ফিল্ডের নামগুলো কমা দিয়ে আলাদা করো।"], explain: "ফল আসে SELECT-এ যে ক্রমে ফিল্ড লেখা হয় সেই ক্রমে, টেবিলের ক্রমে নয়।",
  }),
  s({
    key: "sql-section-a", level: 1, title: "A শাখার শিক্ষার্থী", md: `${STUDENT}যাদের section A, তাদের সব ফিল্ড দেখাও।`, ans: "SELECT * FROM student WHERE section = 'A';",
    hints: ["শর্ত বসে WHERE-এর পরে।", "লেখা মান একক উদ্ধৃতিতে দিতে হয়: 'A'।"], explain: "উদ্ধৃতি না দিলে A-কে ফিল্ডের নাম ধরা হয়, তখন ভুল দেখায়।",
  }),
  s({
    key: "sql-sort-marks", level: 1, title: "নম্বর ধরে সাজানো", md: `${STUDENT}সবার name ও marks ছোট নম্বর থেকে বড় ক্রমে দেখাও।`, ans: "SELECT name, marks FROM student ORDER BY marks;",
    hints: ["সাজায় ORDER BY।"], explain: "কিছু না লিখলে ORDER BY ছোট থেকে বড় (ASC) সাজায়। উল্টো চাইলে DESC।",
  }),
  s({
    key: "sql-range", level: 2, title: "৬০ থেকে ৮০-র মধ্যে", md: `${STUDENT}যাদের marks 60 বা তার বেশি এবং 80 বা তার কম, তাদের roll ও name দেখাও।`, ans: "SELECT roll, name FROM student WHERE marks >= 60 AND marks <= 80;",
    hints: ["দুটি শর্তই সত্য হতে হবে: AND।", "দুই দিকেই marks লিখতে হবে।"], explain: "marks BETWEEN 60 AND 80 লিখলেও একই ফল। দুই প্রান্তের মানও এতে থাকে।",
  }),
  s({
    key: "sql-or", level: 2, title: "দুই শাখার যেকোনোটি", md: `${STUDENT}যারা A বা C শাখায়, তাদের name ও section দেখাও, নম্বর বড় থেকে ছোট ক্রমে।`, ans: "SELECT name, section FROM student WHERE section = 'A' OR section = 'C' ORDER BY marks DESC;",
    hints: ["একজন একসঙ্গে দুই শাখায় থাকে না, তাই AND নয়।", "যে ফিল্ড দেখাচ্ছ না, সেটি ধরেও সাজানো যায়।"], explain: "বাংলায় “A ও C শাখার” বললেও শর্তে লাগে OR। AND দিলে একটি রেকর্ডও আসত না।",
  }),
  s({
    key: "sql-shop-cheap", level: 2, title: "কম দামের স্টেশনারি", setup: "shop", md: `${PRODUCT}category \`স্টেশনারি\` এবং price 100-এর কম, এমন পণ্যের name ও price দেখাও।`, ans: "SELECT name, price FROM product WHERE category = 'স্টেশনারি' AND price < 100;",
    hints: ["দুটি আলাদা ফিল্ডে দুটি শর্ত, মাঝে AND।", "সংখ্যায় উদ্ধৃতি লাগে না।"], explain: "লেখা মানে উদ্ধৃতি, সংখ্যায় নয়। এই তফাতটিই এখানে দেখার বিষয়।",
  }),
  s({
    key: "sql-insert", level: 2, title: "নতুন রেকর্ড যোগ", md: `${STUDENT}roll 109, name \`দিশা\`, section \`C\`, marks 91: এই রেকর্ডটি যোগ করো।`, ans: "INSERT INTO student VALUES (109, 'দিশা', 'C', 91);", see: "SELECT * FROM student;",
    hints: ["রেকর্ড যোগ করে INSERT INTO … VALUES।", "মানগুলো টেবিলের ফিল্ডের ক্রমে দাও।"], explain: "roll প্রাইমারি কী, তাই আগে থাকা কোনো roll দিলে যোগ হতো না।",
  }),
  s({
    key: "sql-update", level: 2, title: "নম্বর সংশোধন", md: `${STUDENT}যার roll 105, তার marks বদলে 54 করো। আর কারও নম্বর যেন না বদলায়।`, ans: "UPDATE student SET marks = 54 WHERE roll = 105;", see: "SELECT * FROM student;",
    hints: ["UPDATE টেবিল SET ফিল্ড = মান।", "WHERE না দিলে সবার নম্বর 54 হয়ে যাবে।"], explain: "একজনকে নির্দিষ্ট করতে প্রাইমারি কী সবচেয়ে নিরাপদ। নাম একাধিকজনের হতে পারে।",
  }),
  s({
    key: "sql-delete", level: 2, title: "রেকর্ড মোছা", setup: "shop", md: `${PRODUCT}যেসব পণ্যের stock 0, সেগুলো মুছে দাও।`, ans: "DELETE FROM product WHERE stock = 0;", see: "SELECT * FROM product;",
    hints: ["DELETE FROM টেবিল WHERE শর্ত।", "DELETE-এর পরে ফিল্ডের নাম বসে না, পুরো রেকর্ড মোছে।"], explain: "একটি পণ্যের stock ফাঁকা (NULL)। ফাঁকা আর 0 এক নয়, তাই সেটি মোছে না।",
  }),
  s({
    key: "sql-create", level: 3, title: "নিজের টেবিল", setup: "empty", md: "`book` নামে একটি টেবিল তৈরি করো। ফিল্ড তিনটি, এই ক্রমে: `id` (পূর্ণসংখ্যা, প্রাইমারি কী), `title` (লেখা), `price` (পূর্ণসংখ্যা)। তারপর id 1, title `আইসিটি`, price 250 রেকর্ডটি যোগ করো।",
    ans: "CREATE TABLE book (id INTEGER PRIMARY KEY, title VARCHAR(50), price INTEGER);\nINSERT INTO book VALUES (1, 'আইসিটি', 250);", see: "SELECT p.name, p.pk, b.id, b.title, b.price FROM pragma_table_info('book') p, book b;",
    hints: ["CREATE TABLE নাম (ফিল্ড ধরন, …);", "প্রাইমারি কী বোঝাতে ধরনের পরে PRIMARY KEY লেখো। দুটি কমান্ডের মাঝে সেমিকোলন।"], explain: "প্রাইমারি কী থাকায় একই id দুবার বসানো যাবে না, খালিও রাখা যাবে না।",
  }),
  s({
    key: "sql-raise", level: 3, title: "দাম বাড়ানো", setup: "shop", md: `${PRODUCT}category \`পোশাক\`, এমন সব পণ্যের price 50 টাকা বাড়াও।`, ans: "UPDATE product SET price = price + 50 WHERE category = 'পোশাক';", see: "SELECT * FROM product;",
    hints: ["নতুন দাম আগের দামের ওপর নির্ভর করে: price = price + …", "শুধু এক ধরনের পণ্য বদলাবে, তাই WHERE লাগবে।"], explain: "ডান পাশের price আগের মান, বাঁ পাশেরটি নতুন। প্রতিটি রেকর্ডে আলাদা করে হিসাব হয়।",
  }),
  s({
    key: "sql-two-tables", level: 3, title: "দুই টেবিল মিলিয়ে", setup: "school", md: "`student` (roll, name, dept_id, marks) ও `department` (id, name) টেবিল থেকে শিক্ষার্থীর নাম ও তার বিভাগের নাম দেখাও, roll-এর ক্রমে।",
    ans: "SELECT student.name, department.name FROM student, department WHERE student.dept_id = department.id ORDER BY student.roll;",
    hints: ["দুই টেবিলেই name আছে, তাই লেখো student.name, department.name।", "মিলবে student.dept_id আর department.id দিয়ে।"], explain: "WHERE-এর শর্ত না দিলে প্রতিটি শিক্ষার্থীর সঙ্গে প্রতিটি বিভাগ জুড়ে ১৫টি রেকর্ড আসত।",
  }),
];

const py = (x: Omit<Challenge, "chapter" | "lang" | "tests"> & { tests: [string, string][] }): Challenge => ({ ...x, chapter: 5, lang: "python", tests: x.tests.map(([input, out]) => ({ input, out })) });
export const PY_CHALLENGES: Challenge[] = [
  py({
    key: "py-sum-n", level: 1, title: "Python: ১ থেকে n-এর যোগফল", md: "n ইনপুট নিয়ে 1 থেকে n পর্যন্ত যোগফল ছাপাও।",
    starter: "n = int(input())\n# এখানে লেখো\n", solution: "n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    total += i\nprint(total)\n",
    tests: [["5", "15"], ["1", "1"], ["100", "5050"]],
    hints: ["range(1, n + 1) দিলে 1 থেকে n পর্যন্ত আসে।", "লুপের ভেতরের লাইন চার ঘর ডানে সরিয়ে লেখো।"], explain: "range-এর শেষ সংখ্যাটি আসে না, তাই n + 1 লিখতে হয়।",
  }),
  py({
    key: "py-largest", level: 2, title: "Python: তালিকার বড় সংখ্যা", md: "এক লাইনে ফাঁকা দিয়ে লেখা কয়েকটি পূর্ণসংখ্যা ইনপুট নিয়ে সবচেয়ে বড়টি ছাপাও, `max()` ছাড়া।",
    starter: "numbers = [int(x) for x in input().split()]\n# এখানে লেখো\n", solution: "numbers = [int(x) for x in input().split()]\nbig = numbers[0]\nfor x in numbers:\n    if x > big:\n        big = x\nprint(big)\n",
    tests: [["3 9 2", "9"], ["-4 -1 -7", "-1"], ["5", "5"]],
    hints: ["প্রথম সংখ্যাকে বড় ধরে শুরু করো।", "for x in numbers: দিয়ে একে একে সব দেখা যায়।"], explain: "C-র অ্যারের মতোই যুক্তি, শুধু সূচক লাগে না।",
  }),
  py({
    key: "py-reverse", level: 2, title: "Python: শব্দ উল্টানো", md: "একটি শব্দ ইনপুট নিয়ে উল্টো করে ছাপাও।",
    starter: "word = input()\n# এখানে লেখো\n", solution: "word = input()\nback = \"\"\nfor ch in word:\n    back = ch + back\nprint(back)\n",
    tests: [["abc", "cba"], ["level", "level"], ["ICT", "TCI"]],
    hints: ["খালি একটি লেখা দিয়ে শুরু করো।", "প্রতিটি নতুন অক্ষর সামনে বসাও, পেছনে নয়।"], explain: "ch + back আর back + ch এক নয়। সামনে বসানোয় ক্রম উল্টে যায়।",
  }),
];
