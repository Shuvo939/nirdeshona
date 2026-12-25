import { FigFrame } from "./frame";

/** The flowchart of "the larger of two numbers", every symbol labelled. */
export function FlowLarger() {
  const S = "fill-card stroke-foreground";
  return (
    <FigFrame caption="ফ্লোচার্ট: দুটি সংখ্যার বড়টি বের করা">
      <svg viewBox="0 0 520 470" className="mx-auto h-auto w-full min-w-[440px] max-w-lg" role="img" aria-label="দুটি সংখ্যার বড়টি বের করার ফ্লোচার্ট">
        <defs>
          <marker id="fa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" className="fill-foreground" />
          </marker>
        </defs>
        <rect x={190} y={10} width={140} height={44} rx={22} className="fill-foreground" />
        <text x={260} y={38} textAnchor="middle" className="fill-background text-[14px] font-bold">শুরু</text>
        <path d="M 210 90 L 350 90 L 330 134 L 190 134 Z" className={S} strokeWidth={2} />
        <text x={270} y={117} textAnchor="middle" className="fill-foreground text-[13px] font-bold">A, B ইনপুট নাও</text>
        <path d="M 260 170 L 340 214 L 260 258 L 180 214 Z" className={S} strokeWidth={2} />
        <text x={260} y={219} textAnchor="middle" className="fill-foreground text-[14px] font-bold">A &gt; B ?</text>
        <path d="M 30 300 L 170 300 L 150 344 L 10 344 Z" className={S} strokeWidth={2} />
        <text x={90} y={327} textAnchor="middle" className="fill-foreground text-[13px] font-bold">A দেখাও</text>
        <path d="M 370 300 L 510 300 L 490 344 L 350 344 Z" className={S} strokeWidth={2} />
        <text x={430} y={327} textAnchor="middle" className="fill-foreground text-[13px] font-bold">B দেখাও</text>
        <rect x={190} y={410} width={140} height={44} rx={22} className="fill-foreground" />
        <text x={260} y={438} textAnchor="middle" className="fill-background text-[14px] font-bold">শেষ</text>
        <g className="stroke-foreground" strokeWidth={2} fill="none" markerEnd="url(#fa)">
          <path d="M 260 54 L 260 88" />
          <path d="M 260 134 L 260 168" />
          <path d="M 180 214 L 90 214 L 90 298" />
          <path d="M 340 214 L 430 214 L 430 298" />
          <path d="M 90 344 L 90 380 L 250 380 L 250 408" />
          <path d="M 430 344 L 430 380 L 270 380 L 270 408" />
        </g>
        <text x={130} y={206} className="fill-success text-[13px] font-bold">হ্যাঁ</text>
        <text x={360} y={206} className="fill-danger text-[13px] font-bold">না</text>
        <circle r={6} className="fill-accent">
          <animateMotion dur="5s" repeatCount="indefinite" path="M 260 32 L 260 112 L 260 214 L 90 214 L 90 322 L 90 380 L 250 380 L 250 432" />
        </circle>
      </svg>
    </FigFrame>
  );
}

/** Variables in memory: a name, a type, a size and an address for each. */
export function MemoryCells() {
  const vars = [
    { name: "age", type: "int", v: "17", size: 4, addr: "0x1000" },
    { name: "gpa", type: "float", v: "4.75", size: 4, addr: "0x1004" },
    { name: "grade", type: "char", v: "'A'", size: 1, addr: "0x1008" },
    { name: "pi", type: "double", v: "3.14159", size: 8, addr: "0x1009" },
  ];
  return (
    <FigFrame caption="ভেরিয়েবল মেমোরিতে — প্রতিটির নাম, টাইপ, জায়গা (বাইট) আর ঠিকানা">
      <div className="nd-scroll-thin overflow-x-auto">
        <svg viewBox="0 0 700 170" className="h-auto w-full min-w-[560px]" role="img" aria-label="মেমোরিতে ভেরিয়েবল">
          {(() => {
            let x = 10;
            return vars.map((v) => {
              const w = v.size * 40 + (v.size === 1 ? 30 : 0);
              const g = (
                <g key={v.name}>
                  <text x={x} y={20} className="fill-muted-foreground font-mono text-[11px]">{v.addr}</text>
                  <rect x={x} y={28} width={w - 4} height={58} rx={10} className="fill-foreground" />
                  {Array.from({ length: v.size - 1 }, (_, k) => (
                    <line key={k} x1={x + (k + 1) * ((w - 4) / v.size)} y1={30} x2={x + (k + 1) * ((w - 4) / v.size)} y2={84} className="stroke-background/20" />
                  ))}
                  <text x={x + (w - 4) / 2} y={64} textAnchor="middle" className="fill-background font-mono text-[16px] font-bold">{v.v}</text>
                  <text x={x + (w - 4) / 2} y={108} textAnchor="middle" className="fill-foreground font-mono text-[13px] font-bold">{v.name}</text>
                  <text x={x + (w - 4) / 2} y={126} textAnchor="middle" className="fill-muted-foreground text-[11px]">{v.type} · {v.size} বাইট</text>
                </g>
              );
              x += w + 8;
              return g;
            });
          })()}
          <text x={10} y={158} className="fill-muted-foreground text-[11px]">scanf(&quot;%d&quot;, &amp;age) — &amp; দিয়ে ঠিকানা দেওয়া হয়, যাতে scanf ঠিক ঘরে মান রাখতে পারে</text>
        </svg>
      </div>
    </FigFrame>
  );
}

/** for (i = 1; i <= 5; i++): initialise → test → body → update → test… */
export function LoopCycle() {
  return (
    <FigFrame caption="for লুপের চার অংশ ও তাদের ক্রম">
      <svg viewBox="0 0 640 260" className="h-auto w-full min-w-[600px]" role="img" aria-label="for লুপের চক্র">
        <text x={320} y={24} textAnchor="middle" className="fill-foreground font-mono text-[16px] font-bold">for ( i = 1 ; i &lt;= 5 ; i++ ) {"{ … }"}</text>
        {[
          { x: 40, y: 100, t: "১. শুরু", s: "i = 1 (একবারই)" },
          { x: 250, y: 60, t: "২. শর্ত", s: "i <= 5 ?", dark: true },
          { x: 460, y: 100, t: "৩. দেহ", s: "কাজটি করো" },
          { x: 250, y: 170, t: "৪. হালনাগাদ", s: "i++" },
        ].map((b) => (
          <g key={b.t}>
            <rect x={b.x} y={b.y} width={140} height={56} rx={12} className={b.dark ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.5} />
            <text x={b.x + 70} y={b.y + 25} textAnchor="middle" className={b.dark ? "fill-background text-[14px] font-bold" : "fill-foreground text-[14px] font-bold"}>{b.t}</text>
            <text x={b.x + 70} y={b.y + 44} textAnchor="middle" className={b.dark ? "fill-background/70 font-mono text-[11px]" : "fill-muted-foreground font-mono text-[11px]"}>{b.s}</text>
          </g>
        ))}
        <defs>
          <marker id="lca" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" className="fill-foreground" />
          </marker>
        </defs>
        <g fill="none" className="stroke-foreground" strokeWidth={2} markerEnd="url(#lca)">
          <path d="M 180 128 L 246 94" />
          <path d="M 390 88 L 456 120" />
          <path d="M 530 156 L 530 198 L 394 198" />
          <path d="M 320 170 L 320 120" />
        </g>
        <circle r={6} className="fill-accent">
          <animateMotion dur="4s" repeatCount="indefinite" path="M 180 128 L 248 92 L 390 88 L 458 122 L 530 156 L 530 198 L 390 198 L 320 198 L 320 118" />
        </circle>
        <text x={320} y={52} textAnchor="middle" className="fill-success text-[11px] font-bold">সত্য → দেহ</text>
        <text x={560} y={60} className="fill-danger text-[11px] font-bold">মিথ্যা →</text>
        <text x={560} y={76} className="fill-danger text-[11px] font-bold">লুপ শেষ</text>
        <text x={320} y={250} textAnchor="middle" className="fill-muted-foreground text-[11px]">শর্ত মিথ্যা না হওয়া পর্যন্ত ২ → ৩ → ৪ → ২ চলতে থাকে</text>
      </svg>
    </FigFrame>
  );
}

/** An array: consecutive cells, index from 0, and a string ending in '\0'. */
export function ArrayCells() {
  const a = [4, 8, 15, 16, 23];
  const s = ["I", "C", "T", "\\0"];
  return (
    <FigFrame caption="অ্যারে — পাশাপাশি ঘর, সূচক ০ থেকে; স্ট্রিংয়ের শেষে '\0'">
      <svg viewBox="0 0 640 200" className="h-auto w-full min-w-[600px]" role="img" aria-label="অ্যারে ও স্ট্রিং">
        <text x={10} y={26} className="fill-foreground font-mono text-[13px] font-bold">int a[5] = {"{4, 8, 15, 16, 23}"};</text>
        {a.map((v, i) => (
          <g key={i}>
            <rect x={10 + i * 70} y={40} width={64} height={48} rx={8} className="fill-foreground" />
            <text x={42 + i * 70} y={71} textAnchor="middle" className="fill-background font-mono text-[18px] font-bold">{v}</text>
            <text x={42 + i * 70} y={106} textAnchor="middle" className="fill-muted-foreground font-mono text-[12px]">a[{i}]</text>
          </g>
        ))}
        <text x={372} y={70} className="fill-danger font-mono text-[12px] font-bold">a[5] ✗ সীমার বাইরে</text>
        <text x={10} y={140} className="fill-foreground font-mono text-[13px] font-bold">char s[] = &quot;ICT&quot;;</text>
        {s.map((v, i) => (
          <g key={i}>
            <rect x={10 + i * 70} y={152} width={64} height={40} rx={8} className={i === 3 ? "fill-accent" : "fill-muted"} />
            <text x={42 + i * 70} y={178} textAnchor="middle" className={i === 3 ? "fill-on-accent font-mono text-[16px] font-bold" : "fill-foreground font-mono text-[16px] font-bold"}>{v}</text>
          </g>
        ))}
        <text x={300} y={178} className="fill-muted-foreground text-[11px]">৩টি অক্ষর + শেষ চিহ্ন = ৪ বাইট</text>
      </svg>
    </FigFrame>
  );
}

/** main calls sum(3, 4): the arguments go in, the result comes back. */
export function FunctionCall() {
  return (
    <FigFrame caption="ফাংশন কল — আর্গুমেন্ট যায়, return দিয়ে মান ফিরে আসে">
      <svg viewBox="0 0 640 220" className="h-auto w-full min-w-[600px]" role="img" aria-label="ফাংশন কল">
        <rect x={20} y={30} width={250} height={150} rx={14} className="fill-card stroke-border" strokeWidth={1.5} />
        <text x={36} y={56} className="fill-muted-foreground text-[12px] font-bold">main()</text>
        <text x={36} y={96} className="fill-foreground font-mono text-[14px]">int r = <tspan className="font-bold">sum(3, 4)</tspan>;</text>
        <text x={36} y={130} className="fill-foreground font-mono text-[14px]">printf(&quot;%d&quot;, r);</text>
        <text x={36} y={164} className="fill-success font-mono text-[13px] font-bold">→ 7</text>
        <rect x={370} y={30} width={250} height={150} rx={14} className="fill-foreground" />
        <text x={386} y={56} className="fill-background/70 text-[12px] font-bold">sum(int a, int b)</text>
        <text x={386} y={96} className="fill-background font-mono text-[14px]">a = 3, b = 4</text>
        <text x={386} y={130} className="fill-background font-mono text-[14px] font-bold">return a + b;</text>
        <path d="M 270 90 C 320 60, 330 60, 370 90" fill="none" className="stroke-foreground" strokeWidth={2} />
        <text x={320} y={58} textAnchor="middle" className="fill-foreground text-[11px] font-bold">3, 4 পাঠাও</text>
        <path d="M 370 135 C 330 170, 320 170, 270 135" fill="none" className="stroke-success" strokeWidth={2} />
        <text x={320} y={182} textAnchor="middle" className="fill-success text-[11px] font-bold">7 ফেরত</text>
        <circle r={5} className="fill-accent">
          <animateMotion dur="3s" repeatCount="indefinite" path="M 270 90 C 320 60, 330 60, 370 90 L 370 135 C 330 170, 320 170, 270 135" />
        </circle>
      </svg>
    </FigFrame>
  );
}

/** 2 + 3 * 4 as a tree: * is worked first, then +. */
export function ExprTree() {
  return (
    <FigFrame caption="অগ্রাধিকার: 2 + 3 * 4 = 14 (আগে গুণ, পরে যোগ)">
      <svg viewBox="0 0 640 220" className="h-auto w-full min-w-[600px]" role="img" aria-label="এক্সপ্রেশন গাছ">
        <line x1={200} y1={60} x2={120} y2={140} className="stroke-foreground" strokeWidth={2} />
        <line x1={200} y1={60} x2={280} y2={140} className="stroke-foreground" strokeWidth={2} />
        <line x1={280} y1={140} x2={230} y2={196} className="stroke-foreground" strokeWidth={2} />
        <line x1={280} y1={140} x2={330} y2={196} className="stroke-foreground" strokeWidth={2} />
        {[
          [200, 50, "+", true],
          [120, 140, "2", false],
          [280, 140, "*", true],
          [230, 196, "3", false],
          [330, 196, "4", false],
        ].map(([x, y, t, op]) => (
          <g key={`${x}${y}`}>
            <circle cx={x as number} cy={y as number} r={20} className={op ? "fill-foreground" : "fill-card stroke-foreground"} strokeWidth={2} />
            <text x={x as number} y={(y as number) + 6} textAnchor="middle" className={op ? "fill-background font-mono text-[18px] font-bold" : "fill-foreground font-mono text-[18px] font-bold"}>{t}</text>
          </g>
        ))}
        <rect x={400} y={40} width={220} height={150} rx={14} className="fill-card stroke-border" />
        <text x={416} y={72} className="fill-muted-foreground text-[12px] font-bold">ধাপ</text>
        <text x={416} y={104} className="fill-foreground font-mono text-[15px]">১. 3 * 4 = 12</text>
        <text x={416} y={136} className="fill-foreground font-mono text-[15px]">২. 2 + 12 = 14</text>
        <text x={416} y={170} className="fill-muted-foreground text-[11px]">(2 + 3) * 4 লিখলে = 20</text>
      </svg>
    </FigFrame>
  );
}
