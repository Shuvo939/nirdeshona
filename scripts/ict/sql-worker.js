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
  if (!db) db = new SQL.Database();
  return db;
}
const LIMIT = 500;
self.onmessage = async (e) => {
  const { id, sql, reset, setup } = e.data;
  const started = performance.now();
  try {
    const d = await ready();
    if (reset) {
      d.close();
      db = new SQL.Database();
    }
    const target = db;
    if (setup) target.exec(setup);
    const results = [];
    if (sql && sql.trim()) {
      for (const stmt of splitStatements(sql)) {
        const r = target.exec(stmt);
        const changes = target.getRowsModified();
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
    self.postMessage({ id, ok: false, error: String(err && err.message ? err.message : err), ms: performance.now() - started });
  }
};
/** Splits on semicolons outside quotes. */
function splitStatements(sql) {
  const out = [];
  let cur = "";
  let q = null;
  for (const ch of sql) {
    if (q) {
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
  return out.filter((s) => !/^--/.test(s) || s.includes("\n"));
}
