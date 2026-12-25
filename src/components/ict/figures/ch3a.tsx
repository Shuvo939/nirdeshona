import { FigFrame } from "./frame";

/* Chapter 3 figures, part A: number systems, conversion, complements and codes. Narrow 360-wide canvas. */
const svg = "mx-auto h-auto w-full max-w-lg";
const box = "fill-card stroke-border";
const t13 = "fill-foreground text-[13px] font-bold";
const t11 = "fill-muted-foreground text-[11px]";
const mono = "font-mono";

/** A bit cell: 1 dark, 0 light. */
function Bit({ x, y, v, w = 30, h = 34, hl }: { x: number; y: number; v: string; w?: number; h?: number; hl?: boolean }) {
  const on = v === "1";
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} className={hl ? "fill-accent" : on ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.5} />
      <text x={x + w / 2} y={y + h / 2 + 5} textAnchor="middle" className={`${mono} text-[15px] font-bold ${hl || on ? "fill-background" : "fill-foreground"}`}>
        {v}
      </text>
    </g>
  );
}

/** How people wrote the same number through history: tally, Egyptian, Roman, Hindu–Arabic, binary. */
export function NumberHistory() {
  const rows = [
    { t: "দাগ কেটে (ট্যালি)", v: "|||| |||| ||" },
    { t: "রোমান", v: "XII" },
    { t: "বাংলা (হিন্দু-আরবি)", v: "১২" },
    { t: "দশমিক", v: "12" },
    { t: "বাইনারি", v: "1100" },
  ];
  return (
    <FigFrame caption="একই সংখ্যা 'বারো' — যুগে যুগে বিভিন্নভাবে লেখা; শূন্য ও স্থানীয় মানের ধারণায় লেখা ছোট ও হিসাব সহজ হয়েছে">
      <svg viewBox="0 0 360 290" className={svg} role="img" aria-label="সংখ্যা লেখার ইতিহাস">
        {rows.map((r, k) => {
          const y = 14 + k * 54;
          return (
            <g key={r.t} opacity={0}>
              <animate attributeName="opacity" from="0" to="1" begin={`${k * 0.5}s`} dur="0.5s" fill="freeze" />
              <rect x={14} y={y} width={332} height={44} rx={12} className={k === 4 ? "fill-foreground" : box} strokeWidth={1.5} />
              <text x={30} y={y + 27} className={k === 4 ? "fill-background text-[13px] font-bold" : t13}>
                {r.t}
              </text>
              <text x={330} y={y + 29} textAnchor="end" className={`${mono} text-[20px] font-bold ${k === 4 ? "fill-background" : "fill-foreground"}`}>
                {r.v}
              </text>
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** Switches on and off stand for 1 and 0, making a byte. */
export function BinarySwitch() {
  const bits = "01000001";
  return (
    <FigFrame caption="কম্পিউটারের ভেতরে প্রতিটি সুইচ (ট্রানজিস্টর) হয় চালু (1) নয় বন্ধ (0) — আটটি মিলে একটি বাইট; এখানে 01000001 = 65 = 'A'">
      <svg viewBox="0 0 360 200" className={svg} role="img" aria-label="সুইচ ও বাইনারি">
        {bits.split("").map((b, k) => {
          const x = 14 + k * 42;
          const on = b === "1";
          return (
            <g key={k}>
              <circle cx={x + 18} cy={44} r={14} className={on ? "fill-warning" : "fill-muted"}>
                {on && <animate attributeName="opacity" values="1;0.55;1" dur="1.6s" repeatCount="indefinite" />}
              </circle>
              <rect x={x + 4} y={72} width={28} height={52} rx={14} className={on ? "fill-success" : "fill-muted-foreground/40"} />
              <circle cx={x + 18} cy={on ? 86 : 110} r={10} className="fill-card" />
              <text x={x + 18} y={150} textAnchor="middle" className={`${mono} text-[18px] font-bold fill-foreground`}>
                {b}
              </text>
              <text x={x + 18} y={170} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                {2 ** (7 - k)}
              </text>
            </g>
          );
        })}
        <text x={180} y={192} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
          64 + 1 = 65
        </text>
      </svg>
    </FigFrame>
  );
}

/** One counter, four odometers: decimal, binary, octal and hexadecimal counting together. */
export function BaseCounter() {
  const steps = 16;
  const rows = [
    { t: "দশমিক", b: 10, w: 2 },
    { t: "বাইনারি", b: 2, w: 4 },
    { t: "অক্টাল", b: 8, w: 2 },
    { t: "হেক্সা", b: 16, w: 1 },
  ];
  const dur = `${steps}s`;
  const keyTimes = Array.from({ length: steps + 1 }, (_, k) => (k / steps).toFixed(4)).join(";");
  return (
    <FigFrame caption="গুনতে থাকো — একই সংখ্যা চার পদ্ধতিতে একসঙ্গে বদলায়; ভিত্তি যত ছোট, তত তাড়াতাড়ি ঘর ভরে পরের ঘরে যায়">
      <svg viewBox="0 0 360 250" className={svg} role="img" aria-label="চার পদ্ধতিতে গণনা">
        {rows.map((r, ri) => {
          const y = 16 + ri * 58;
          return (
            <g key={r.t}>
              <text x={16} y={y + 30} className={t13}>
                {r.t}
              </text>
              <rect x={120} y={y} width={224} height={46} rx={12} className={box} strokeWidth={1.5} />
              {Array.from({ length: steps }).map((_, n) => {
                const s = n.toString(r.b).toUpperCase().padStart(r.w, "0");
                const vals = Array.from({ length: steps + 1 }, (_, k) => (k === n ? 1 : 0)).join(";");
                return (
                  <text key={n} x={232} y={y + 31} textAnchor="middle" opacity={0} className={`${mono} text-[22px] font-bold fill-foreground`}>
                    <animate attributeName="opacity" values={vals} keyTimes={keyTimes} dur={dur} calcMode="discrete" repeatCount="indefinite" />
                    {s}
                  </text>
                );
              })}
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** Converting a decimal fraction: multiply by the base, take the whole part, keep going. */
export function FractionLadder({ frac = 0.625, base = 2 }: { frac?: number; base?: number }) {
  const rows: { f: number; p: number; d: string }[] = [];
  let f = frac;
  for (let k = 0; k < 6 && f > 1e-9; k++) {
    const p = f * base;
    const d = Math.floor(p + 1e-9);
    rows.push({ f, p, d: d.toString(base).toUpperCase() });
    f = p - d;
  }
  const ans = rows.map((r) => r.d).join("");
  return (
    <FigFrame caption={`ভগ্নাংশ ${frac} কে ভিত্তি ${base} দিয়ে বারবার গুণ — পূর্ণ অংশগুলো ওপর থেকে নিচে পড়লে উত্তর (.${ans})`}>
      <svg viewBox={`0 0 360 ${60 + rows.length * 46}`} className={svg} role="img" aria-label="ভগ্নাংশের রূপান্তর">
        {rows.map((r, k) => {
          const y = 14 + k * 46;
          return (
            <g key={k} opacity={0}>
              <animate attributeName="opacity" from="0" to="1" begin={`${k * 0.7}s`} dur="0.4s" fill="freeze" />
              <rect x={14} y={y} width={240} height={38} rx={10} className={box} strokeWidth={1.5} />
              <text x={30} y={y + 25} className={`${mono} text-[14px] fill-foreground`}>
                {`${+r.f.toFixed(6)} × ${base} = ${+r.p.toFixed(6)}`}
              </text>
              <rect x={276} y={y + 2} width={34} height={34} rx={8} className="fill-accent" />
              <text x={293} y={y + 25} textAnchor="middle" className={`${mono} text-[16px] font-bold fill-background`}>
                {r.d}
              </text>
            </g>
          );
        })}
        <path d={`M 330 20 V ${rows.length * 46}`} className="stroke-accent" strokeWidth={2} markerEnd="url(#fl-arr)" />
        <defs>
          <marker id="fl-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L10 5L0 10z" className="fill-accent" />
          </marker>
        </defs>
        <text x={180} y={44 + rows.length * 46} textAnchor="middle" className="fill-foreground text-[13px] font-bold">
          {`উত্তর: (.${ans})${base === 2 ? "₂" : base === 8 ? "₈" : "₁₆"}`}
        </text>
      </svg>
    </FigFrame>
  );
}

/** Group bits in threes or fours from the point outward, padding with zeros, and read each group. */
export function BitGroups({ bits = "1101011.11", size = 3 }: { bits?: string; size?: 3 | 4 }) {
  const [ip, fp = ""] = bits.split(".");
  const padI = ip.padStart(Math.ceil(ip.length / size) * size, "0");
  const padF = fp ? fp.padEnd(Math.ceil(fp.length / size) * size, "0") : "";
  const gi = padI.match(new RegExp(`.{${size}}`, "g")) ?? [];
  const gf = padF ? (padF.match(new RegExp(`.{${size}}`, "g")) ?? []) : [];
  const val = (g: string) => parseInt(g, 2).toString(size === 3 ? 8 : 16).toUpperCase();
  const groups = [...gi.map((g) => ({ g, f: false })), ...gf.map((g) => ({ g, f: true }))];
  const cell = size === 3 ? 13 : 11;
  const gw = cell * size + 10;
  const total = groups.length * gw + (gf.length ? 14 : 0);
  let x = (360 - total) / 2;
  const added = { i: padI.length - ip.length, f: padF.length - fp.length };
  return (
    <FigFrame caption={`${size}টি করে বিটের দল (বিন্দু থেকে দুই দিকে) — লাল শূন্যগুলো দল পূরণে বসানো; প্রতিটি দল একটি ${size === 3 ? "অক্টাল" : "হেক্সা"} অঙ্ক`}>
      <svg viewBox="0 0 360 170" className={svg} role="img" aria-label="বিটের দল">
        {groups.map((g, k) => {
          const gx = x;
          x += gw + (gf.length && k === gi.length - 1 ? 14 : 0);
          return (
            <g key={k}>
              {k === gi.length && gf.length > 0 && (
                <circle cx={gx - 12} cy={64} r={3.5} className="fill-foreground" />
              )}
              <rect x={gx} y={36} width={gw - 6} height={50} rx={10} className="fill-primary/10 stroke-primary/40" strokeWidth={1.5} />
              {g.g.split("").map((b, j) => {
                const isPadI = !g.f && k * size + j < added.i;
                const isPadF = g.f && (k - gi.length) * size + j >= fp.length;
                return (
                  <text key={j} x={gx + 6 + cell * j + cell / 2} y={68} textAnchor="middle" className={`${mono} text-[15px] font-bold ${isPadI || isPadF ? "fill-danger" : "fill-foreground"}`}>
                    {b}
                  </text>
                );
              })}
              <path d={`M ${gx + (gw - 6) / 2} 88 V 108`} className="stroke-foreground" strokeWidth={1.5} />
              <rect x={gx + (gw - 6) / 2 - 16} y={110} width={32} height={34} rx={8} className="fill-foreground" />
              <text x={gx + (gw - 6) / 2} y={133} textAnchor="middle" className={`${mono} text-[16px] font-bold fill-background`}>
                {val(g.g)}
              </text>
            </g>
          );
        })}
        <text x={180} y={22} textAnchor="middle" className={`${mono} text-[13px] fill-muted-foreground`}>
          {`(${bits})₂`}
        </text>
        <text x={180} y={164} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
          {`= (${gi.map(val).join("")}${gf.length ? "." + gf.map(val).join("") : ""})${size === 3 ? "₈" : "₁₆"}`}
        </text>
      </svg>
    </FigFrame>
  );
}

/** Sign-magnitude: the sign bit on the left, the magnitude after it, for +n and −n. */
export function SignMagnitude({ n = 5 }: { n?: number }) {
  const mag = n.toString(2).padStart(7, "0");
  return (
    <FigFrame caption="চিহ্ন ও প্রকৃত মান — ৮ বিটের সবচেয়ে বাঁয়ের বিট (লাল) চিহ্ন: 0 = ধনাত্মক, 1 = ঋণাত্মক; বাকি ৭ বিট সংখ্যার মান">
      <svg viewBox="0 0 360 200" className={svg} role="img" aria-label="চিহ্ন ও প্রকৃত মান">
        {[
          { y: 34, s: "0", t: `+${n}` },
          { y: 116, s: "1", t: `−${n}` },
        ].map((r) => (
          <g key={r.t}>
            <text x={16} y={r.y + 23} className={t13}>
              {r.t}
            </text>
            <Bit x={70} y={r.y} v={r.s} hl />
            {mag.split("").map((b, k) => (
              <Bit key={k} x={108 + k * 34} y={r.y} v={b} />
            ))}
          </g>
        ))}
        <text x={85} y={24} textAnchor="middle" className="fill-accent text-[11px] font-bold">
          চিহ্ন
        </text>
        <text x={226} y={24} textAnchor="middle" className={t11}>
          প্রকৃত মান (৭ বিট)
        </text>
      </svg>
    </FigFrame>
  );
}

/** Two's complement in three animated rows: +n, every bit flipped, then plus one. */
export function ComplementSteps({ n = 13 }: { n?: number }) {
  const p = n.toString(2).padStart(8, "0");
  const one = p
    .split("")
    .map((b) => (b === "1" ? "0" : "1"))
    .join("");
  const two = ((parseInt(one, 2) + 1) & 255).toString(2).padStart(8, "0");
  const rows = [
    { t: `+${n}`, v: p },
    { t: "১-এর পরিপূরক", v: one },
    { t: "+ 1", v: "00000001" },
    { t: `= −${n}`, v: two },
  ];
  return (
    <FigFrame caption={`২-এর পরিপূরক = সব বিট উল্টাও, তারপর ১ যোগ করো — ৮ বিটে −${n} = ${two}`}>
      <svg viewBox="0 0 360 250" className={svg} role="img" aria-label="২-এর পরিপূরক">
        {rows.map((r, k) => {
          const y = 14 + k * 58;
          return (
            <g key={r.t} opacity={k ? 0 : 1}>
              {k > 0 && <animate attributeName="opacity" from="0" to="1" begin={`${k * 0.8}s`} dur="0.4s" fill="freeze" />}
              <text x={14} y={y + 23} className={k === 3 ? "fill-accent text-[12px] font-bold" : "fill-foreground text-[12px] font-bold"}>
                {r.t}
              </text>
              {r.v.split("").map((b, j) => (
                <Bit key={j} x={100 + j * 31} y={y} v={b} w={27} hl={k === 3 && j === 0} />
              ))}
              {k === 2 && <line x1={100} y1={y + 44} x2={346} y2={y + 44} className="stroke-foreground" strokeWidth={2} />}
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** The 4-bit two's complement wheel: 0000 to 0111 positive, 1000 to 1111 negative. */
export function SignedWheel() {
  const cx = 180;
  const cy = 150;
  const R = 112;
  return (
    <FigFrame caption="৪ বিটের ২-এর পরিপূরক চাকা — ডান অর্ধেক 0 থেকে +7 (MSB 0), বাম অর্ধেক −8 থেকে −1 (MSB 1); +7-এর পর ১ যোগ করলে −8 — একেই ওভারফ্লো বলে">
      <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="২-এর পরিপূরক চাকা">
        <circle cx={cx} cy={cy} r={R} fill="none" className="stroke-border" strokeWidth={1.5} />
        {Array.from({ length: 16 }).map((_, k) => {
          const a = ((k * 22.5 - 90) * Math.PI) / 180;
          const x = cx + R * Math.cos(a);
          const y = cy + R * Math.sin(a);
          const v = k < 8 ? k : k - 16;
          const neg = v < 0;
          return (
            <g key={k}>
              <circle cx={x} cy={y} r={19} className={neg ? "fill-danger/15 stroke-danger" : "fill-success/15 stroke-success"} strokeWidth={1.5} />
              <text x={x} y={y - 2} textAnchor="middle" className={`${mono} text-[9.5px] font-bold fill-foreground`}>
                {k.toString(2).padStart(4, "0")}
              </text>
              <text x={x} y={y + 10} textAnchor="middle" className={`text-[10px] font-bold ${neg ? "fill-danger" : "fill-success"}`}>
                {v > 0 ? `+${v}` : v}
              </text>
            </g>
          );
        })}
        <circle r={6} className="fill-accent">
          <animateMotion dur="8s" repeatCount="indefinite" path={`M ${cx} ${cy - R + 30} A ${R - 30} ${R - 30} 0 1 1 ${cx - 0.1} ${cy - R + 30}`} />
        </circle>
        <text x={cx} y={cy - 4} textAnchor="middle" className={t13}>
          ৪ বিট
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" className={t11}>
          −8 … +7
        </text>
      </svg>
    </FigFrame>
  );
}

/** BCD keeps each decimal digit in its own 4 bits; pure binary converts the whole number. */
export function BcdBinary({ n = 59 }: { n?: number }) {
  const digits = String(n).split("");
  const bin = n.toString(2);
  return (
    <FigFrame caption={`BCD-তে প্রতিটি দশমিক অঙ্ক আলাদা ৪ বিটে; সরাসরি বাইনারিতে পুরো সংখ্যা একসঙ্গে রূপান্তর — (${n})₁₀`}>
      <svg viewBox="0 0 360 250" className={svg} role="img" aria-label="BCD বনাম বাইনারি">
        <text x={16} y={22} className={t13}>
          BCD
        </text>
        {digits.map((d, k) => {
          const x = 60 + k * 150;
          return (
            <g key={k}>
              <rect x={x + 44} y={30} width={40} height={36} rx={8} className="fill-foreground" />
              <text x={x + 64} y={54} textAnchor="middle" className={`${mono} text-[18px] font-bold fill-background`}>
                {d}
              </text>
              <path d={`M ${x + 64} 68 V 84`} className="stroke-foreground" strokeWidth={1.5} />
              {Number(d)
                .toString(2)
                .padStart(4, "0")
                .split("")
                .map((b, j) => (
                  <Bit key={j} x={x + j * 32} y={88} v={b} w={28} />
                ))}
            </g>
          );
        })}
        <text x={16} y={164} className={t13}>
          বাইনারি
        </text>
        {bin.split("").map((b, j) => (
          <Bit key={j} x={(360 - bin.length * 32) / 2 + j * 32} y={176} v={b} w={28} />
        ))}
        <text x={180} y={242} textAnchor="middle" className={t11}>
          {`BCD: ${digits.length * 4} বিট · বাইনারি: ${bin.length} বিট`}
        </text>
      </svg>
    </FigFrame>
  );
}
