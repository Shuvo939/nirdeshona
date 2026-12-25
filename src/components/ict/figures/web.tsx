import { FigFrame } from "./frame";

/** Linear, hierarchical and networked website structures. */
export function SiteStructures() {
  const box = (x: number, y: number, label: string, dark = false) => (
    <g key={`${x}-${y}`}>
      <rect x={x - 22} y={y - 14} width={44} height={28} rx={7} className={dark ? "fill-foreground" : "fill-card stroke-foreground"} strokeWidth={1.6} />
      <text x={x} y={y + 4} textAnchor="middle" className={dark ? "fill-background text-[10px] font-bold" : "fill-foreground text-[10px] font-bold"}>{label}</text>
    </g>
  );
  const line = (a: [number, number], b: [number, number], k: string) => <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="stroke-muted-foreground" strokeWidth={1.6} />;
  const net: [number, number][] = [[530, 60], [470, 110], [590, 110], [500, 170], [570, 170]];
  return (
    <FigFrame caption="ওয়েবসাইটের কাঠামো — লিনিয়ার, হায়ারার্কিক্যাল ও ওয়েব লিংকড">
      <svg viewBox="0 0 640 210" className="h-auto w-full min-w-[600px]" role="img" aria-label="ওয়েবসাইটের কাঠামো">
        <text x={100} y={22} textAnchor="middle" className="fill-foreground text-[13px] font-bold">লিনিয়ার</text>
        {[50, 90, 130, 170].map((y, i) => (i ? line([100, y - 26], [100, y - 14], `l${i}`) : null))}
        {[50, 90, 130, 170].map((y, i) => box(100, y, i ? `পাতা ${i}` : "হোম", i === 0))}
        <text x={320} y={22} textAnchor="middle" className="fill-foreground text-[13px] font-bold">হায়ারার্কিক্যাল</text>
        {line([320, 64], [250, 110], "h1")}
        {line([320, 64], [390, 110], "h2")}
        {line([250, 124], [215, 166], "h3")}
        {line([250, 124], [285, 166], "h4")}
        {line([390, 124], [390, 166], "h5")}
        {box(320, 50, "হোম", true)}
        {box(250, 110, "বিভাগ")}
        {box(390, 110, "বিভাগ")}
        {box(215, 180, "পাতা")}
        {box(285, 180, "পাতা")}
        {box(390, 180, "পাতা")}
        <text x={530} y={22} textAnchor="middle" className="fill-foreground text-[13px] font-bold">ওয়েব লিংকড</text>
        {net.flatMap((a, i) => net.slice(i + 1).map((b, j) => line(a, b, `n${i}${j}`)))}
        {net.map(([x, y], i) => box(x, y, i ? `পাতা ${i}` : "হোম", i === 0))}
      </svg>
    </FigFrame>
  );
}

/** The CSS box model: content, padding, border, margin. */
export function BoxModel() {
  return (
    <FigFrame caption="CSS বক্স মডেল — প্রতিটি এলিমেন্ট একটি বাক্স">
      <svg viewBox="0 0 640 260" className="h-auto w-full min-w-[600px]" role="img" aria-label="CSS বক্স মডেল">
        <rect x={60} y={14} width={520} height={232} rx={14} className="fill-warning-soft stroke-warning" strokeDasharray="6 5" strokeWidth={1.5} />
        <rect x={110} y={48} width={420} height={164} rx={10} className="fill-foreground" />
        <rect x={124} y={62} width={392} height={136} rx={8} className="fill-success-soft" />
        <rect x={194} y={100} width={252} height={60} rx={8} className="fill-card stroke-foreground" strokeWidth={1.5} />
        <text x={320} y={136} textAnchor="middle" className="fill-foreground text-[15px] font-bold">content (লেখা/ছবি)</text>
        <text x={136} y={84} className="fill-success text-[12px] font-bold">padding — ভেতরের ফাঁকা</text>
        <text x={118} y={42} className="fill-foreground text-[12px] font-bold">border — সীমারেখা</text>
        <text x={74} y={34} className="fill-warning text-[12px] font-bold">margin — বাইরের ফাঁকা</text>
        <text x={320} y={238} textAnchor="middle" className="fill-muted-foreground font-mono text-[11px]">p {"{"} margin: 20px; border: 2px solid; padding: 10px; {"}"}</text>
      </svg>
    </FigFrame>
  );
}

/** A table with colspan and rowspan marked. */
export function TableSpan() {
  return (
    <FigFrame caption="colspan আর rowspan — ঘর জোড়া লাগানো">
      <div className="grid gap-3 md:grid-cols-2">
        <table className="w-full border-collapse text-center text-sm">
          <tbody>
            <tr>
              <td colSpan={3} className="border-2 border-foreground bg-foreground py-2 font-bold text-background">ফলাফল (colspan=&quot;3&quot;)</td>
            </tr>
            <tr>
              <td rowSpan={2} className="border-2 border-foreground bg-success-soft py-2 font-bold">রিয়া<br /><span className="text-[11px] font-normal">rowspan=&quot;2&quot;</span></td>
              <td className="border border-border py-2">বাংলা</td>
              <td className="border border-border py-2">৮৫</td>
            </tr>
            <tr>
              <td className="border border-border py-2">ICT</td>
              <td className="border border-border py-2">৯২</td>
            </tr>
          </tbody>
        </table>
        <pre className="nd-scroll-thin overflow-x-auto rounded-2xl bg-muted p-3 font-mono text-[12px] leading-relaxed">{`<table border="1">
  <tr><th colspan="3">ফলাফল</th></tr>
  <tr>
    <td rowspan="2">রিয়া</td>
    <td>বাংলা</td><td>৮৫</td>
  </tr>
  <tr><td>ICT</td><td>৯২</td></tr>
</table>`}</pre>
      </div>
    </FigFrame>
  );
}

/** Typing an address: browser → DNS → IP → server → page. */
export function DnsFlow() {
  const path = "M 90 80 L 250 80 L 250 150 L 410 150 L 410 80 L 560 80";
  return (
    <FigFrame caption="ঠিকানা লিখলে যা ঘটে — DNS নাম থেকে IP খুঁজে দেয়, তারপর সার্ভার পাতা পাঠায়">
      <svg viewBox="0 0 640 210" className="h-auto w-full min-w-[600px]" role="img" aria-label="DNS কীভাবে কাজ করে">
        {[
          { x: 30, y: 50, t: "ব্রাউজার", s: "example.com" },
          { x: 190, y: 120, t: "DNS সার্ভার", s: "নাম → IP", dark: true },
          { x: 350, y: 120, t: "IP পাওয়া গেল", s: "93.184.216.34" },
          { x: 500, y: 50, t: "ওয়েব সার্ভার", s: "পাতা পাঠায়", dark: true },
        ].map((b) => (
          <g key={b.t}>
            <rect x={b.x} y={b.y} width={120} height={60} rx={12} className={b.dark ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.5} />
            <text x={b.x + 60} y={b.y + 27} textAnchor="middle" className={b.dark ? "fill-background text-[13px] font-bold" : "fill-foreground text-[13px] font-bold"}>{b.t}</text>
            <text x={b.x + 60} y={b.y + 45} textAnchor="middle" className={b.dark ? "fill-background/70 font-mono text-[10px]" : "fill-muted-foreground font-mono text-[10px]"}>{b.s}</text>
          </g>
        ))}
        <path d={path} fill="none" className="stroke-muted-foreground" strokeWidth={1.5} strokeDasharray="5 5" />
        <circle r={6} className="fill-accent">
          <animateMotion dur="4s" repeatCount="indefinite" path={path} />
        </circle>
        <text x={320} y={200} textAnchor="middle" className="fill-muted-foreground text-[11px]">ডোমেইন নাম মনে রাখা সহজ, কিন্তু কম্পিউটার চেনে IP ঠিকানা</text>
      </svg>
    </FigFrame>
  );
}
