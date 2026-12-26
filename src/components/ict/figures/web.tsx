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
    <FigFrame caption="CSS বক্স মডেল: প্রতিটি এলিমেন্ট একটি বাক্স">
      <svg viewBox="0 0 360 244" className="mx-auto h-auto w-full max-w-lg" role="img" aria-label="CSS বক্স মডেল">
        <rect x={6} y={6} width={348} height={204} rx={14} className="fill-warning-soft stroke-warning" strokeDasharray="6 5" strokeWidth={1.6} />
        <text x={180} y={26} textAnchor="middle" className="fill-warning text-[13px] font-bold">margin: বাইরের ফাঁক</text>
        <rect x={36} y={36} width={288} height={144} rx={10} className="fill-foreground" />
        <text x={180} y={53} textAnchor="middle" className="fill-background text-[13px] font-bold">border: সীমারেখা</text>
        <rect x={48} y={60} width={264} height={108} rx={7} className="fill-success-soft" />
        <text x={180} y={80} textAnchor="middle" className="fill-success text-[13px] font-bold">padding: ভেতরের ফাঁক</text>
        <rect x={84} y={90} width={192} height={54} rx={8} className="fill-card stroke-foreground" strokeWidth={1.6} />
        <text x={180} y={122} textAnchor="middle" className="fill-foreground text-[14px] font-bold">content: লেখা বা ছবি</text>
        <text x={180} y={232} textAnchor="middle" className="fill-muted-foreground font-mono text-[11px]">margin:20px; border:2px solid; padding:10px;</text>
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

/** Typing an address: browser asks DNS for the IP, then asks that server for the page. */
export function DnsFlow() {
  const box = (x: number, y: number, t: string, sub: string, dark = false) => (
    <g>
      <rect x={x} y={y} width={112} height={54} rx={12} className={dark ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.8} />
      <text x={x + 56} y={y + 24} textAnchor="middle" className={dark ? "fill-background text-[13px] font-bold" : "fill-foreground text-[13px] font-bold"}>{t}</text>
      <text x={x + 56} y={y + 42} textAnchor="middle" className={dark ? "fill-background/80 font-mono text-[11px]" : "fill-muted-foreground font-mono text-[11px]"}>{sub}</text>
    </g>
  );
  const legs = [
    { d: "M 52 148 V 66", c: "fill-warning" },
    { d: "M 84 66 V 148", c: "fill-warning" },
    { d: "M 124 166 H 236", c: "fill-success" },
    { d: "M 236 188 H 124", c: "fill-success" },
  ];
  return (
    <FigFrame caption="ঠিকানা লিখলে যা ঘটে: DNS নাম থেকে IP খুঁজে দেয়, তারপর ব্রাউজার সেই IP-র সার্ভার থেকে পাতা আনে">
      <svg viewBox="0 0 360 216" className="mx-auto h-auto w-full max-w-lg" role="img" aria-label="DNS কীভাবে কাজ করে">
        {legs.map((l, i) => (
          <g key={l.d}>
            <path d={l.d} fill="none" className="stroke-muted-foreground/60" strokeWidth={1.8} strokeDasharray="5 5" />
            <circle r={6} className={l.c} opacity={0}>
              <animateMotion dur="6s" begin="0s" repeatCount="indefinite" path={l.d} keyPoints="0;0;1;1" keyTimes={`0;${i * 0.25};${(i + 1) * 0.25};1`} calcMode="linear" />
              <animate attributeName="opacity" dur="6s" begin="0s" repeatCount="indefinite" calcMode="discrete" values="0;1;0" keyTimes={`0;${i * 0.25 || 0.001};${Math.min(0.999, (i + 1) * 0.25)}`} />
            </circle>
          </g>
        ))}
        {box(12, 10, "DNS সার্ভার", "নাম → IP", true)}
        {box(12, 150, "ব্রাউজার", "example.com")}
        {box(236, 150, "ওয়েব সার্ভার", "203.0.113.25", true)}
        <text x={140} y={88} className="fill-foreground text-[12px] font-bold">১. এই নামের IP কত?</text>
        <text x={140} y={112} className="fill-foreground text-[12px] font-bold">২. 203.0.113.25</text>
        <text x={180} y={154} textAnchor="middle" className="fill-foreground text-[12px] font-bold">৩. পাতা দাও</text>
        <text x={180} y={208} textAnchor="middle" className="fill-foreground text-[12px] font-bold">৪. এই নাও HTML</text>
      </svg>
    </FigFrame>
  );
}
