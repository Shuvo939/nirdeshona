/*
 * The SQL lab's database: SQLite (sql.js) in a Web Worker, in memory, one per open lab. It never
 * touches Nirdeshona's database. Statements run one by one; each result is a table.
 */
let SQL = null;
let db = null;
async function ready() {
  if (!SQL) {
    importScripts("/vendor/sqljs/sql-wasm.js");
    // eslint-disable-next-line no-undef
    SQL = await initSqlJs({ locateFile: (f) => "/vendor/sqljs/" + f });
  }
  if (!db) db = open();
  return db;
}
/** SQLite only checks foreign keys when asked to; the course teaches that they are checked. */
function open() {
  const d = new SQL.Database();
  d.run("PRAGMA foreign_keys = ON");
  return d;
}
/** What went wrong, in the student's language, with SQLite's own message under it. */
function explain(message, sql) {
  const m = String(message);
  const s = sql.trim();
  const hit = (re) => re.exec(m)?.[1] ?? "";
  let bn = "";
  if (/^(grant|revoke)\b/i.test(s)) bn = "GRANT ও REVOKE অনেক ব্যবহারকারীর ডেটাবেজ সার্ভারে লাগে। এই ল্যাবের ডেটাবেজে ব্যবহারকারী একজনই, তাই এটি এখানে চলে না।";
  else if (/^(create|drop|use|show)\s+(database|databases|schema)\b/i.test(s) || /^use\b/i.test(s)) bn = "ল্যাবে একটি ডেটাবেজ আগে থেকেই খোলা আছে। সরাসরি CREATE TABLE দিয়ে শুরু করো।";
  else if (/^(show|desc|describe)\b/i.test(s)) bn = "এই নির্দেশ MySQL-এর। এখানে টেবিলের তালিকা ও কলাম পাশের “টেবিল” অংশেই দেখা যায়।";
  else if (/^alter\b/i.test(s) && /\b(modify|alter\s+column|change)\b/i.test(s)) bn = "কলামের টাইপ বদলানো এই ল্যাবে চলে না। ADD, DROP COLUMN ও RENAME চলে।";
  else if (/^delete\s+\*/i.test(s)) bn = "DELETE-এর পর * লাগে না: DELETE FROM টেবিল WHERE শর্ত;";
  else if (/^select\s+top\b/i.test(s)) bn = "TOP লেখা হয় Access ও SQL Server-এ। এখানে শেষে LIMIT 3 লেখো।";
  else if (/no such table/.test(m)) bn = `“${hit(/no such table: (.+)/)}” নামে কোনো টেবিল নেই। বানান দেখো, না থাকলে আগে CREATE TABLE চালাও।`;
  else if (/no such column/.test(m)) bn = `“${hit(/no such column: "?([^"\s]+)/)}” নামে কোনো কলাম নেই। বানান দেখো; লেখার মান হলে উদ্ধৃতি চিহ্নে দাও: 'মান'`;
  else if (/already exists/.test(m)) bn = "এই নামে টেবিল বা ইনডেক্স আগে থেকেই আছে। “ডেটাবেজ নতুন করে” চেপে আবার চালাও।";
  else if (/UNIQUE constraint failed/.test(m)) bn = `${hit(/failed: (.+)/)}-এ এই মান আগেই আছে। প্রাইমারি কী বা UNIQUE ফিল্ডে একই মান দুবার রাখা যায় না।`;
  else if (/FOREIGN KEY constraint failed/.test(m)) bn = "ফরেন কী মেলেনি: মূল টেবিলে এই মান নেই, অথবা যে সারি মুছছ সেটি অন্য টেবিলে ব্যবহার হচ্ছে।";
  else if (/NOT NULL constraint failed/.test(m)) bn = `${hit(/failed: (.+)/)} খালি রাখা যাবে না (NOT NULL)।`;
  else if (/values? for \d+ columns|has \d+ columns but/.test(m)) bn = "কলামের সংখ্যা আর মানের সংখ্যা মেলেনি। VALUES-এর মান একটি একটি করে গোনো।";
  else if (/near "(.+)": syntax error/.test(m)) bn = `লেখার নিয়মে ভুল, “${hit(/near "(.+)": syntax/)}”-এর কাছে। ঠিক আগের শব্দ, কমা, বন্ধনী ও উদ্ধৃতি চিহ্ন দেখো।`;
  else if (/incomplete input/.test(m)) bn = "নির্দেশটি অসম্পূর্ণ। কোনো বন্ধনী বা উদ্ধৃতি চিহ্ন বন্ধ করা বাকি আছে কি না দেখো।";
  return bn ? `${bn}\n\n(${m})` : m;
}
const LIMIT = 500;
self.onmessage = async (e) => {
  const { id, sql, reset, setup } = e.data;
  const started = performance.now();
  let at = "";
  try {
    const d = await ready();
    if (reset) {
      d.close();
      db = open();
    }
    const target = db;
    if (setup) target.exec(setup);
    const results = [];
    if (sql && sql.trim()) {
      for (const stmt of splitStatements(sql)) {
        at = stmt;
        const r = target.exec(stmt);
        const changes = /^(insert|update|delete|replace)\b/i.test(stmt) ? target.getRowsModified() : 0;
        if (r.length) for (const t of r) results.push({ sql: stmt, columns: t.columns, rows: t.values.slice(0, LIMIT), more: Math.max(0, t.values.length - LIMIT) });
        else results.push({ sql: stmt, columns: [], rows: [], changes });
      }
    }
    const tables = target.exec("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
    const schema = (tables[0]?.values ?? []).map(([name, ddl]) => {
      const cols = target.exec(`PRAGMA table_info("${String(name).replace(/"/g, '""')}")`)[0]?.values ?? [];
      const fks = target.exec(`PRAGMA foreign_key_list("${String(name).replace(/"/g, '""')}")`)[0]?.values ?? [];
      const count = target.exec(`SELECT COUNT(*) FROM "${String(name).replace(/"/g, '""')}"`)[0]?.values?.[0]?.[0] ?? 0;
      return { name, ddl, count, columns: cols.map((c) => ({ name: c[1], type: c[2], pk: c[5] > 0, notnull: !!c[3] })), fks: fks.map((f) => ({ from: f[3], table: f[2], to: f[4] })) };
    });
    self.postMessage({ id, ok: true, results, schema, ms: performance.now() - started });
  } catch (err) {
    self.postMessage({ id, ok: false, error: explain(err && err.message ? err.message : err, at), ms: performance.now() - started });
  }
};
/** Splits on semicolons outside quotes; comments (-- to the line's end) are dropped. */
function splitStatements(sql) {
  const out = [];
  let cur = "";
  let q = null;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (!q && ch === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
      cur += "\n";
    } else if (q) {
      cur += ch;
      if (ch === q) q = null;
    } else if (ch === "'" || ch === '"') {
      q = ch;
      cur += ch;
    } else if (ch === ";") {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
