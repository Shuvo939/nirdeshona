import { FigFrame } from "./frame";

/** A table's parts: field (column), record (row), the value in a cell. */
export function TableAnatomy() {
  const cols = ["roll", "name", "group", "gpa"];
  const rows = [
    ["101", "রিয়া", "বিজ্ঞান", "5.00"],
    ["102", "সাকিব", "ব্যবসায়", "4.50"],
    ["103", "তানিয়া", "মানবিক", "4.75"],
  ];
  return (
    <FigFrame caption="টেবিলের অংশ — কলাম = ফিল্ড, সারি = রেকর্ড" legend={[["bg-success-soft", "একটি ফিল্ড (name)"], ["bg-warning-soft", "একটি রেকর্ড (102)"]]}>
      <div className="nd-scroll-thin overflow-x-auto">
        <table className="w-full min-w-[420px] border-separate border-spacing-1 text-sm">
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c} className={`rounded-lg px-3 py-2 text-left font-mono ${c === "name" ? "bg-success text-white" : "bg-foreground text-background"}`}>
                  {c}
                  {c === "roll" && <span className="ml-1 text-[10px] opacity-80">PK</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                {r.map((v, i) => (
                  <td key={i} className={`rounded-lg px-3 py-2 font-mono ${r[0] === "102" ? "bg-warning-soft font-bold" : cols[i] === "name" ? "bg-success-soft" : "bg-muted"}`}>
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </FigFrame>
  );
}

/** An index: a small sorted list of keys pointing into the unsorted table. */
export function IndexPointer() {
  const table = ["তানিয়া", "রিয়া", "আরিফ", "সাকিব"];
  const idx = table.map((n, i) => ({ n, i })).sort((a, b) => a.n.localeCompare(b.n, "bn"));
  return (
    <FigFrame caption="ইনডেক্স — মূল টেবিল না সরিয়ে আলাদা সাজানো সূচি, প্রতিটি সারির দিকে নির্দেশ করে">
      <svg viewBox="0 0 640 230" className="h-auto w-full min-w-[600px]" role="img" aria-label="ইনডেক্সিং">
        <text x={40} y={24} className="fill-foreground text-[13px] font-bold">ইনডেক্স (নাম অনুযায়ী সাজানো)</text>
        <text x={400} y={24} className="fill-foreground text-[13px] font-bold">মূল টেবিল (যেমন আছে)</text>
        {idx.map((x, k) => (
          <g key={x.n}>
            <rect x={40} y={40 + k * 46} width={160} height={36} rx={9} className="fill-foreground" />
            <text x={56} y={63 + k * 46} className="fill-background text-[13px] font-bold">{x.n}</text>
            <text x={186} y={63 + k * 46} textAnchor="end" className="fill-background/70 font-mono text-[11px]">→ সারি {x.i + 1}</text>
            <path d={`M 202 ${58 + k * 46} C 300 ${58 + k * 46}, 300 ${58 + x.i * 46}, 398 ${58 + x.i * 46}`} fill="none" className="stroke-muted-foreground" strokeWidth={1.5} />
          </g>
        ))}
        {table.map((n, i) => (
          <g key={n}>
            <rect x={400} y={40 + i * 46} width={200} height={36} rx={9} className="fill-card stroke-border" strokeWidth={1.5} />
            <text x={414} y={63 + i * 46} className="fill-muted-foreground font-mono text-[11px]">{i + 1}</text>
            <text x={440} y={63 + i * 46} className="fill-foreground text-[13px] font-bold">{n}</text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** SELECT … WHERE … ORDER BY: which rows pass the filter, then the order. */
export function QueryFilter() {
  const rows = [
    ["রিয়া", 92],
    ["সাকিব", 68],
    ["তানিয়া", 85],
    ["আরিফ", 74],
    ["নাবিলা", 88],
  ] as const;
  const pass = rows.filter((r) => r[1] >= 80).sort((a, b) => b[1] - a[1]);
  return (
    <FigFrame caption="SELECT name, marks FROM student WHERE marks >= 80 ORDER BY marks DESC;">
      <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        <ul className="flex flex-col gap-1.5">
          {rows.map(([n, m]) => (
            <li key={n} className={`flex justify-between rounded-xl px-3 py-2 font-mono text-sm ${m >= 80 ? "bg-success-soft font-bold" : "bg-muted text-muted-foreground line-through"}`}>
              <span>{n}</span>
              <span>{m}</span>
            </li>
          ))}
        </ul>
        <p className="text-center text-xs font-bold text-muted-foreground">
          WHERE marks ≥ 80
          <br />→ ORDER BY DESC →
        </p>
        <ol className="flex flex-col gap-1.5">
          {pass.map(([n, m], i) => (
            <li key={n} className="flex items-center gap-2 rounded-xl bg-foreground px-3 py-2 font-mono text-sm text-background">
              <span className="text-xs opacity-60">{i + 1}</span>
              <span className="flex-1">{n}</span>
              <b>{m}</b>
            </li>
          ))}
        </ol>
      </div>
    </FigFrame>
  );
}
