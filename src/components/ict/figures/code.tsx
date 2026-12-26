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

