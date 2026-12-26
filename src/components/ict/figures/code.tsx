import { FigFrame } from "./frame";

/** The HTML document as a tree: html → head (title, meta) and body (h1, p, img, a). */
export function HtmlTree() {
  const nodes: { id: string; x: number; y: number; dark?: boolean }[] = [
    { id: "<html>", x: 180, y: 24, dark: true },
    { id: "<head>", x: 76, y: 92 },
    { id: "<body>", x: 256, y: 92 },
    { id: "<title>", x: 40, y: 160 },
    { id: "<meta>", x: 112, y: 160 },
    { id: "<h1>", x: 184, y: 160 },
    { id: "<p>", x: 256, y: 160 },
    { id: "<img>", x: 324, y: 160 },
  ];
  const edges = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [2, 7]];
  return (
    <FigFrame caption="HTML ডকুমেন্টের গাছ: head-এ পাতার তথ্য, body-তে যা দেখা যায়">
      <svg viewBox="0 0 360 216" className="mx-auto h-auto w-full max-w-lg" role="img" aria-label="HTML ডকুমেন্টের কাঠামো">
        <rect x={2} y={132} width={148} height={80} rx={14} className="fill-muted" />
        <rect x={154} y={132} width={204} height={80} rx={14} className="fill-success-soft" />
        {edges.map(([a, b]) => (
          <path key={`${a}-${b}`} d={`M ${nodes[a].x} ${nodes[a].y + 16} C ${nodes[a].x} ${nodes[a].y + 40}, ${nodes[b].x} ${nodes[b].y - 34}, ${nodes[b].x} ${nodes[b].y - 16}`} fill="none" className="stroke-muted-foreground" strokeWidth={1.6} />
        ))}
        {nodes.map((n) => (
          <g key={n.id}>
            <rect x={n.x - 32} y={n.y - 16} width={64} height={32} rx={9} className={n.dark ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.6} />
            <text x={n.x} y={n.y + 5} textAnchor="middle" className={n.dark ? "fill-background font-mono text-[13px] font-bold" : "fill-foreground font-mono text-[13px] font-bold"}>
              {n.id}
            </text>
          </g>
        ))}
        <text x={76} y={201} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">পর্দায় দেখা যায় না</text>
        <text x={256} y={201} textAnchor="middle" className="fill-success text-[12px] font-bold">পর্দায় দেখা যায়</text>
      </svg>
    </FigFrame>
  );
}

/** Source code → compiler → object code → linker → executable (and the interpreter's line-by-line path). */
export function CompileFlow() {
  const boxes = [
    { t: "সোর্স কোড", s: "hello.c" },
    { t: "কম্পাইলার", s: "পুরোটা একবারে", dark: true },
    { t: "অবজেক্ট কোড", s: "hello.o" },
    { t: "লিংকার", s: "লাইব্রেরি জোড়ে", dark: true },
    { t: "এক্সিকিউটেবল", s: "hello.exe" },
  ];
  return (
    <FigFrame caption="কম্পাইলার বনাম ইন্টারপ্রেটার">
      <div className="nd-scroll-thin overflow-x-auto">
        <svg viewBox="0 0 680 220" className="h-auto w-full min-w-[560px]" role="img" aria-label="কম্পাইলার ও ইন্টারপ্রেটারের কাজের ধাপ">
          <text x={8} y={20} className="fill-foreground text-[13px] font-bold">কম্পাইলার (C)</text>
          {boxes.map((b, i) => (
            <g key={b.t}>
              <rect x={8 + i * 136} y={32} width={112} height={58} rx={12} className={b.dark ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.5} />
              <text x={64 + i * 136} y={57} textAnchor="middle" className={b.dark ? "fill-background text-[13px] font-bold" : "fill-foreground text-[13px] font-bold"}>{b.t}</text>
              <text x={64 + i * 136} y={76} textAnchor="middle" className={b.dark ? "fill-background/70 font-mono text-[11px]" : "fill-muted-foreground font-mono text-[11px]"}>{b.s}</text>
              {i < boxes.length - 1 && <path d={`M ${122 + i * 136} 61 l 18 0 m -6 -6 l 6 6 l -6 6`} fill="none" className="stroke-foreground" strokeWidth={2} />}
            </g>
          ))}
          <text x={8} y={130} className="fill-foreground text-[13px] font-bold">ইন্টারপ্রেটার (Python)</text>
          <rect x={8} y={142} width={112} height={58} rx={12} className="fill-card stroke-border" strokeWidth={1.5} />
          <text x={64} y={176} textAnchor="middle" className="fill-foreground text-[13px] font-bold">সোর্স কোড</text>
          <rect x={144} y={142} width={248} height={58} rx={12} className="fill-foreground" />
          <text x={268} y={167} textAnchor="middle" className="fill-background text-[13px] font-bold">ইন্টারপ্রেটার</text>
          <text x={268} y={186} textAnchor="middle" className="fill-background/70 text-[11px]">এক লাইন অনুবাদ → সঙ্গে সঙ্গে চালায়</text>
          <path d="M 122 171 l 18 0 m -6 -6 l 6 6 l -6 6" fill="none" className="stroke-foreground" strokeWidth={2} />
          <path d="M 394 171 l 18 0 m -6 -6 l 6 6 l -6 6" fill="none" className="stroke-foreground" strokeWidth={2} />
          <rect x={416} y={142} width={112} height={58} rx={12} className="fill-success" />
          <text x={472} y={176} textAnchor="middle" className="fill-background text-[13px] font-bold">ফলাফল</text>
          <text x={540} y={160} className="fill-muted-foreground text-[11px]">ভুল পেলে</text>
          <text x={540} y={176} className="fill-muted-foreground text-[11px]">সেখানেই থামে</text>
        </svg>
      </div>
    </FigFrame>
  );
}

/** Two tables joined by a key: student.dept_id → department.id. */
export function TableRelation() {
  const t = (x: number, title: string, cols: string[], rows: string[][], pk: number, fk?: number) => (
    <g transform={`translate(${x} 0)`}>
      <rect x={0} y={10} width={250} height={34} rx={10} className="fill-foreground" />
      <text x={14} y={32} className="fill-background font-mono text-[13px] font-bold">{title}</text>
      {cols.map((c, i) => (
        <g key={c}>
          <rect x={0 + i * (250 / cols.length)} y={48} width={250 / cols.length - 2} height={26} rx={6} className={i === pk ? "fill-warning-soft" : i === fk ? "fill-success-soft" : "fill-muted"} />
          <text x={8 + i * (250 / cols.length)} y={65} className="fill-foreground font-mono text-[11px] font-bold">
            {i === pk ? "PK · " : i === fk ? "FK · " : ""}
            {c}
          </text>
        </g>
      ))}
      {rows.map((r, ri) =>
        r.map((v, i) => (
          <text key={`${ri}-${i}`} x={8 + i * (250 / cols.length)} y={96 + ri * 22} className="fill-foreground font-mono text-[11px]">{v}</text>
        )),
      )}
    </g>
  );
  return (
    <FigFrame caption="প্রাইমারি কী আর ফরেন কী দিয়ে দুই টেবিলের সম্পর্ক (one-to-many)" legend={[["bg-warning-soft", "প্রাইমারি কী"], ["bg-success-soft", "ফরেন কী"]]}>
      <svg viewBox="0 0 640 180" className="h-auto w-full min-w-[600px]" role="img" aria-label="প্রাইমারি কী ও ফরেন কী">
        {t(10, "student", ["roll", "name", "dept_id"], [["101", "রিয়া", "1"], ["102", "সাকিব", "2"], ["103", "তানিয়া", "1"]], 0, 2)}
        {t(380, "department", ["id", "name"], [["1", "বিজ্ঞান"], ["2", "ব্যবসায়"]], 0)}
        <path d="M 252 61 C 320 61, 320 61, 378 61" fill="none" className="stroke-foreground" strokeWidth={2} strokeDasharray="6 4">
          <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1s" repeatCount="indefinite" />
        </path>
        <text x={315} y={52} textAnchor="middle" className="fill-muted-foreground text-[10px]">অনেক → এক</text>
      </svg>
    </FigFrame>
  );
}
