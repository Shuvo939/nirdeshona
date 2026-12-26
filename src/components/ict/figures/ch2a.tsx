import { FigFrame } from "./frame";

/* Chapter 2 figures, part A: communication, transmission and media. Narrow 360-wide canvas, readable on phones. */
const svg = "mx-auto h-auto w-full max-w-lg";
const box = "fill-card stroke-border";
const t13 = "fill-foreground text-[13px] font-bold";
const t11 = "fill-muted-foreground text-[12px]";

function Node({ x, y, w, h = 48, title, sub, dark }: { x: number; y: number; w: number; h?: number; title: string; sub?: string; dark?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} className={dark ? "fill-foreground" : box} strokeWidth={1.5} />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 3 : h / 2 + 5)} textAnchor="middle" className={dark ? "fill-background text-[13px] font-bold" : t13}>
        {title}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" className={dark ? "fill-background/70 text-[12px]" : t11}>
          {sub}
        </text>
      )}
    </g>
  );
}
const Pulse = ({ d, dur = "1.6s", begin = "0s", cls = "fill-accent", r = 4 }: { d: string; dur?: string; begin?: string; cls?: string; r?: number }) => (
  <circle r={r} className={cls}>
    <animateMotion dur={dur} begin={begin} repeatCount="indefinite" path={d} />
  </circle>
);

/** Source → transmitter → medium → receiver → destination, with noise entering the medium. */
export function CommSystem() {
  const parts = [
    { t: "উৎস", s: "কণ্ঠ, কম্পিউটার" },
    { t: "প্রেরক", s: "মডেম, অ্যানটেনা" },
    { t: "মাধ্যম", s: "তার, বাতাস", dark: true },
    { t: "প্রাপক", s: "রিসিভার" },
    { t: "গন্তব্য", s: "শ্রোতা, যন্ত্র" },
  ];
  return (
    <FigFrame caption="কমিউনিকেশন সিস্টেম — বার্তা উৎস থেকে গন্তব্যে যায়; মাধ্যমে নয়েজ ঢুকে সংকেত বিকৃত করতে পারে">
      <svg viewBox="0 0 360 360" className={svg} role="img" aria-label="কমিউনিকেশন সিস্টেমের উপাদান">
        <path d="M 120 40 V 330" className="stroke-border" strokeWidth={3} />
        <Pulse d="M 120 40 V 330" dur="3.5s" r={5} />
        {parts.map((p, k) => (
          <Node key={p.t} x={40} y={16 + k * 68} w={160} h={48} title={p.t} sub={p.s} dark={p.dark} />
        ))}
        <g>
          <path d="M 300 120 q -12 8 0 16 q 12 8 0 16 q -12 8 0 16" fill="none" className="stroke-danger" strokeWidth={2.5} />
          <path d="M 286 160 L 206 160" className="stroke-danger" strokeWidth={1.5} strokeDasharray="4 4">
            <animate attributeName="stroke-dashoffset" from="16" to="0" dur="0.8s" repeatCount="indefinite" />
          </path>
          <text x={300} y={110} textAnchor="middle" className="fill-danger text-[13px] font-bold">
            নয়েজ
          </text>
          <text x={300} y={196} textAnchor="middle" className={t11}>
            বজ্রপাত, মোটর,
          </text>
          <text x={300} y={212} textAnchor="middle" className={t11}>
            পাশের তার
          </text>
        </g>
      </svg>
    </FigFrame>
  );
}

/** An analog wave and a digital square wave carrying the same idea. */
export function AnalogDigital() {
  return (
    <FigFrame caption="অ্যানালগ সংকেত ঢেউয়ের মতো নিরবচ্ছিন্ন; ডিজিটাল সংকেত শুধু দুটি মান — 0 ও 1">
      <svg viewBox="0 0 360 250" className={svg} role="img" aria-label="অ্যানালগ ও ডিজিটাল সংকেত">
        <text x={16} y={24} className={t13}>
          অ্যানালগ
        </text>
        <line x1={16} y1={75} x2={344} y2={75} className="stroke-border" />
        <path d="M 16 75 C 36 30, 56 30, 76 75 S 116 120, 136 75 S 176 30, 196 75 S 236 120, 256 75 S 296 30, 316 75 S 336 100, 344 90" fill="none" className="stroke-accent" strokeWidth={3}>
          <animate attributeName="stroke-dasharray" values="0 700;700 0" dur="3s" repeatCount="indefinite" />
        </path>
        <text x={16} y={150} className={t13}>
          ডিজিটাল
        </text>
        <line x1={16} y1={220} x2={344} y2={220} className="stroke-border" />
        <path d="M 16 220 H 56 V 172 H 96 V 220 H 136 V 172 H 216 V 220 H 256 V 172 H 296 V 220 H 344" fill="none" className="stroke-success" strokeWidth={3}>
          <animate attributeName="stroke-dasharray" values="0 900;900 0" dur="3s" repeatCount="indefinite" />
        </path>
        {["0", "1", "0", "1", "1", "0", "1", "0"].map((b, k) => (
          <text key={k} x={36 + k * 40} y={166} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
            {b}
          </text>
        ))}
      </svg>
    </FigFrame>
  );
}

/** A message split into packets, each with a header, sent over the medium under a protocol. */
export function DataPacket() {
  return (
    <FigFrame caption="ডেটা কমিউনিকেশনের পাঁচ উপাদান — বার্তা, প্রেরক, প্রাপক, মাধ্যম ও দুই দিকের একই প্রটোকল">
      <svg viewBox="0 0 360 250" className={svg} role="img" aria-label="ডেটা কমিউনিকেশনের উপাদান">
        <Node x={14} y={70} w={90} h={60} title="প্রেরক" sub="কম্পিউটার" />
        <Node x={256} y={70} w={90} h={60} title="প্রাপক" sub="কম্পিউটার" />
        <path d="M 106 100 H 254" className="stroke-foreground" strokeWidth={2} />
        <text x={180} y={150} textAnchor="middle" className={t11}>
          মাধ্যম (তার/তারবিহীন)
        </text>
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <rect x={-18} y={-10} width={36} height={20} rx={4} className="fill-accent/25 stroke-accent" strokeWidth={1.5} />
            <rect x={-18} y={-10} width={10} height={20} rx={2} className="fill-accent" />
            <animateMotion dur="2.4s" begin={`-${k * 0.8}s`} repeatCount="indefinite" path="M 120 100 H 240" />
          </g>
        ))}
        <text x={180} y={58} textAnchor="middle" className={t13}>
          বার্তা → প্যাকেট
        </text>
        <rect x={40} y={180} width={280} height={52} rx={14} className="fill-foreground" />
        <text x={180} y={204} textAnchor="middle" className="fill-background text-[13px] font-bold">
          প্রটোকল — দুই দিকে একই নিয়ম
        </text>
        <text x={180} y={221} textAnchor="middle" className="fill-background/70 text-[12px]">
          ক্রম, গতি, ঠিকানা, ভুল হলে কী হবে
        </text>
        <path d="M 59 132 V 180 M 301 132 V 180" className="stroke-foreground" strokeWidth={1.5} strokeDasharray="3 3" />
      </svg>
    </FigFrame>
  );
}

/** Bandwidth as pipes of three widths: more bits per second through the wider pipe. */
export function BandwidthPipes() {
  const rows = [
    { t: "ন্যারো ব্যান্ড", s: "৪৫–৩০০ bps", h: 8, n: 1, dur: "4s" },
    { t: "ভয়েস ব্যান্ড", s: "৯৬০০ bps পর্যন্ত", h: 18, n: 2, dur: "3s" },
    { t: "ব্রডব্যান্ড", s: "১ Mbps বা বেশি", h: 34, n: 5, dur: "1.6s" },
  ];
  return (
    <FigFrame caption="ব্যান্ডউইথকে পাইপের মতো ভাবো — পাইপ যত চওড়া, প্রতি সেকেন্ডে তত বেশি বিট যায়">
      <svg viewBox="0 0 360 260" className={svg} role="img" aria-label="ব্যান্ডউইথের শ্রেণি">
        {rows.map((r, k) => {
          const y = 40 + k * 76;
          return (
            <g key={r.t}>
              <text x={16} y={y - 8} className={t13}>
                {r.t}
              </text>
              <text x={344} y={y - 8} textAnchor="end" className={t11}>
                {r.s}
              </text>
              <rect x={16} y={y} width={328} height={r.h + 8} rx={(r.h + 8) / 2} className="fill-muted stroke-border" />
              {Array.from({ length: r.n }).map((_, j) => (
                <g key={j}>
                  {Array.from({ length: Math.max(1, Math.floor(r.h / 8)) }).map((__, q) => (
                    <circle key={q} r={3} cy={y + 8 + q * 8} className="fill-accent">
                      <animate attributeName="cx" from="24" to="336" dur={r.dur} begin={`-${(j * Number(r.dur.replace("s", ""))) / r.n}s`} repeatCount="indefinite" />
                    </circle>
                  ))}
                </g>
              ))}
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** Serial: one wire, bits one after another. Parallel: eight wires, a byte at once. */
export function SerialParallel() {
  const bits = ["1", "0", "1", "1", "0", "0", "1", "0"];
  return (
    <FigFrame caption="সিরিয়ালে একটি তারে বিট একটির পর একটি; প্যারালালে আটটি তারে একসঙ্গে আটটি বিট">
      <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="সিরিয়াল ও প্যারালাল ট্রান্সমিশন">
        <text x={16} y={22} className={t13}>
          সিরিয়াল
        </text>
        <line x1={60} y1={56} x2={300} y2={56} className="stroke-foreground" strokeWidth={2} />
        <rect x={14} y={38} width={44} height={36} rx={8} className="fill-foreground" />
        <rect x={302} y={38} width={44} height={36} rx={8} className={box} strokeWidth={1.5} />
        {bits.map((b, k) => (
          <g key={k}>
            <rect x={-8} y={-9} width={16} height={18} rx={3} className={b === "1" ? "fill-success" : "fill-muted-foreground"} />
            <text y={4} textAnchor="middle" className="fill-background text-[12px] font-bold">
              {b}
            </text>
            <animateMotion dur="4s" begin={`-${k * 0.5}s`} repeatCount="indefinite" path="M 64 56 H 296" />
          </g>
        ))}
        <text x={16} y={116} className={t13}>
          প্যারালাল
        </text>
        <rect x={14} y={126} width={44} height={160} rx={8} className="fill-foreground" />
        <rect x={302} y={126} width={44} height={160} rx={8} className={box} strokeWidth={1.5} />
        {bits.map((b, k) => {
          const y = 138 + k * 19;
          return (
            <g key={k}>
              <line x1={60} y1={y} x2={300} y2={y} className="stroke-border" strokeWidth={1.5} />
              <g>
                <rect x={-8} y={-8} width={16} height={16} rx={3} className={b === "1" ? "fill-success" : "fill-muted-foreground"} />
                <text y={4} textAnchor="middle" className="fill-background text-[12px] font-bold">
                  {b}
                </text>
                <animateMotion dur="2s" repeatCount="indefinite" path={`M 64 ${y} H 296`} />
              </g>
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** Unicast, broadcast and multicast from one sender. */
export function CastTypes() {
  const cols = [
    { x: 60, t: "ইউনিকাস্ট", to: [1] },
    { x: 180, t: "ব্রডকাস্ট", to: [0, 1, 2, 3] },
    { x: 300, t: "মাল্টিকাস্ট", to: [0, 2] },
  ];
  return (
    <FigFrame caption="প্রাপকের সংখ্যা অনুযায়ী — ইউনিকাস্টে একজন, ব্রডকাস্টে সবাই, মাল্টিকাস্টে নির্দিষ্ট দল">
      <svg viewBox="0 0 360 250" className={svg} role="img" aria-label="ইউনিকাস্ট, ব্রডকাস্ট, মাল্টিকাস্ট">
        {cols.map((c) => (
          <g key={c.t}>
            <text x={c.x} y={22} textAnchor="middle" className={t13}>
              {c.t}
            </text>
            <circle cx={c.x} cy={60} r={16} className="fill-foreground" />
            <text x={c.x} y={64} textAnchor="middle" className="fill-background text-[12px] font-bold">
              প্রেরক
            </text>
            {[0, 1, 2, 3].map((k) => {
              const x = c.x - 39 + k * 26;
              const on = c.to.includes(k);
              const d = `M ${c.x} 78 L ${x} 190`;
              return (
                <g key={k}>
                  {on && <path d={d} className="stroke-accent" strokeWidth={1.5} />}
                  {on && <Pulse d={d} dur="1.6s" begin={`-${k * 0.3}s`} r={3.5} />}
                  <circle cx={x} cy={204} r={11} className={on ? "fill-success/30 stroke-success" : "fill-muted stroke-border"} strokeWidth={1.5} />
                </g>
              );
            })}
          </g>
        ))}
        <text x={180} y={240} textAnchor="middle" className={t11}>
          সবুজ বৃত্ত = বার্তা পেল
        </text>
      </svg>
    </FigFrame>
  );
}

/** The family tree of media: guided and unguided. */
export function MediaTree() {
  const guided = ["টুইস্টেড পেয়ার", "কো-এক্সিয়াল", "অপটিক্যাল ফাইবার"];
  const unguided = ["রেডিও ওয়েভ", "মাইক্রোওয়েভ", "ইনফ্রারেড"];
  return (
    <FigFrame caption="ডেটা কমিউনিকেশন মাধ্যমের শ্রেণিবিভাগ">
      <svg viewBox="0 0 360 290" className={svg} role="img" aria-label="মাধ্যমের শ্রেণিবিভাগ">
        <Node x={100} y={10} w={160} h={44} title="কমিউনিকেশন মাধ্যম" dark />
        <path d="M 180 56 V 74 M 90 74 H 270 M 90 74 V 88 M 270 74 V 88" fill="none" className="stroke-foreground" strokeWidth={1.5} />
        <Node x={16} y={90} w={148} h={50} title="তার (Guided)" sub="তারের ভেতর দিয়ে" />
        <Node x={196} y={90} w={148} h={50} title="তারবিহীন (Unguided)" sub="বাতাস বা শূন্য দিয়ে" />
        {[guided, unguided].map((list, side) =>
          list.map((t, k) => {
            const x = side ? 206 : 26;
            const y = 160 + k * 42;
            return (
              <g key={t}>
                <path d={`M ${x + 10} 142 V ${y + 17} H ${x + 22}`} fill="none" className="stroke-border" strokeWidth={1.5} />
                <rect x={x + 22} y={y} width={116} height={34} rx={10} className={box} strokeWidth={1.5} />
                <text x={x + 80} y={y + 22} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
                  {t}
                </text>
              </g>
            );
          }),
        )}
      </svg>
    </FigFrame>
  );
}

/** A twisted pair cable cut open: four coloured pairs twisted, the jacket, and an RJ-45 plug. */
export function TwistedPairFig() {
  const colors = ["stroke-warning", "stroke-success", "stroke-accent", "stroke-primary"];
  return (
    <FigFrame caption="টুইস্টেড পেয়ার — চার জোড়া তামার তার পেঁচানো; পাকের কারণে ব্যাঘাত একে অপরকে বাতিল করে। মাথায় RJ-45 কানেক্টর">
      <svg viewBox="0 0 360 250" className={svg} role="img" aria-label="টুইস্টেড পেয়ার ক্যাবল">
        <rect x={14} y={40} width={100} height={150} rx={18} className="fill-muted stroke-border" strokeWidth={2} />
        <text x={64} y={210} textAnchor="middle" className={t11}>
          বাইরের আবরণ
        </text>
        {colors.map((c, k) => {
          const y = 56 + k * 36;
          return (
            <g key={k}>
              <path d={`M 64 ${y} C 120 ${y - 14}, 150 ${y + 14}, 190 ${y} S 260 ${y - 14}, 290 ${y}`} fill="none" className={c} strokeWidth={4} />
              <path d={`M 64 ${y + 8} C 120 ${y + 22}, 150 ${y - 6}, 190 ${y + 8} S 260 ${y + 22}, 290 ${y + 8}`} fill="none" className="stroke-foreground/40" strokeWidth={4} />
            </g>
          );
        })}
        <rect x={290} y={44} width={56} height={150} rx={8} className="fill-card stroke-foreground" strokeWidth={2} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
          <rect key={k} x={298 + (k % 4) * 11} y={k < 4 ? 54 : 70} width={7} height={12} rx={1.5} className="fill-warning" />
        ))}
        <text x={318} y={130} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
          RJ-45
        </text>
        <text x={190} y={234} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
          UTP: ফয়েল নেই · STP: প্রতিটি জোড়া ফয়েলে মোড়া
        </text>
      </svg>
    </FigFrame>
  );
}

/** A coaxial cable as concentric layers with labels. */
export function CoaxLayers() {
  const layers = [
    { r: 92, c: "fill-foreground", t: "বাইরের আবরণ (জ্যাকেট)" },
    { r: 74, c: "fill-muted-foreground/60", t: "ধাতব জাল (শিল্ড)" },
    { r: 58, c: "fill-card", t: "অপরিবাহী স্তর" },
    { r: 16, c: "fill-warning", t: "তামার তার (সংকেত চলে)" },
  ];
  return (
    <FigFrame caption="কো-এক্সিয়াল ক্যাবলের প্রস্থচ্ছেদ — সবগুলো স্তরের কেন্দ্র একই, তাই নাম 'কো-এক্সিয়াল'">
      <svg viewBox="0 0 360 230" className={svg} role="img" aria-label="কো-এক্সিয়াল ক্যাবলের স্তর">
        {layers.map((l) => (
          <circle key={l.t} cx={110} cy={115} r={l.r} className={l.c} />
        ))}
        <circle cx={110} cy={115} r={16} fill="none" className="stroke-warning" strokeWidth={3}>
          <animate attributeName="r" values="16;22;16" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0;0.9" dur="1.6s" repeatCount="indefinite" />
        </circle>
        {layers.map((l, k) => {
          const y = 40 + k * 50;
          return (
            <g key={l.t}>
              <line x1={110 + (k === 3 ? 10 : l.r - 6)} y1={115 - (k === 3 ? 4 : 0)} x2={214} y2={y} className="stroke-muted-foreground" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={214} cy={y} r={3} className="fill-foreground" />
              <text x={222} y={y + 4} className="fill-foreground text-[12px] font-bold">
                {l.t}
              </text>
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** Single-mode: one straight ray in a thin core. Multimode: many zig-zag rays in a wide core. */
export function FiberModes() {
  return (
    <FigFrame caption="সিঙ্গেল-মোডে সরু কোরে আলো প্রায় সোজা চলে (বহুদূর); মাল্টিমোডে মোটা কোরে আলো আঁকাবাঁকা অনেক পথে চলে (কম দূর)">
      <svg viewBox="0 0 360 240" className={svg} role="img" aria-label="সিঙ্গেল-মোড ও মাল্টিমোড ফাইবার">
        <text x={16} y={22} className={t13}>
          সিঙ্গেল-মোড
        </text>
        <rect x={16} y={34} width={328} height={50} rx={25} className="fill-muted" />
        <rect x={16} y={53} width={328} height={12} rx={6} className="fill-accent/20" />
        <path d="M 20 59 H 340" className="stroke-accent" strokeWidth={2.5} />
        <Pulse d="M 20 59 H 340" dur="1.4s" r={4.5} />
        <text x={16} y={124} className={t13}>
          মাল্টিমোড
        </text>
        <rect x={16} y={136} width={328} height={80} rx={20} className="fill-muted" />
        <rect x={16} y={150} width={328} height={52} rx={14} className="fill-accent/20" />
        <path d="M 20 176 L 60 150 L 110 202 L 160 150 L 210 202 L 260 150 L 310 202 L 340 182" fill="none" className="stroke-accent" strokeWidth={2} />
        <path d="M 20 176 L 90 150 L 170 202 L 250 150 L 330 202 L 340 196" fill="none" className="stroke-success" strokeWidth={2} />
        <Pulse d="M 20 176 L 60 150 L 110 202 L 160 150 L 210 202 L 260 150 L 310 202 L 340 182" dur="2.2s" />
        <Pulse d="M 20 176 L 90 150 L 170 202 L 250 150 L 330 202 L 340 196" dur="1.9s" cls="fill-success" />
      </svg>
    </FigFrame>
  );
}

/** Where radio, microwave and infrared sit by frequency, with everyday examples. */
export function Spectrum() {
  const bands = [
    { t: "রেডিও ওয়েভ", s: "রেডিও, টিভি, মোবাইল, Wi-Fi", w: 140, c: "fill-primary/30" },
    { t: "মাইক্রোওয়েভ", s: "টাওয়ার, উপগ্রহ", w: 100, c: "fill-accent/30" },
    { t: "ইনফ্রারেড", s: "রিমোট", w: 80, c: "fill-danger/25" },
  ];
  let x = 16;
  return (
    <FigFrame caption="তারবিহীন মাধ্যমের কম্পাঙ্ক — বাম থেকে ডানে কম্পাঙ্ক বাড়ে, তরঙ্গদৈর্ঘ্য কমে">
      <svg viewBox="0 0 360 200" className={svg} role="img" aria-label="কম্পাঙ্কের বর্ণালি">
        <path d="M 16 40 Q 40 10 64 40 T 112 40 T 160 40" fill="none" className="stroke-primary" strokeWidth={2} />
        <path d="M 160 40 q 10 -18 20 0 t 20 0 t 20 0 t 20 0 t 20 0" fill="none" className="stroke-accent" strokeWidth={2} />
        <path d="M 260 40 q 5 -14 10 0 t 10 0 t 10 0 t 10 0 t 10 0 t 10 0 t 10 0 t 10 0" fill="none" className="stroke-danger" strokeWidth={2} />
        {bands.map((b) => {
          const bx = x;
          x += b.w + 4;
          return (
            <g key={b.t}>
              <rect x={bx} y={62} width={b.w} height={54} rx={10} className={b.c} />
              <text x={bx + b.w / 2} y={86} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
                {b.t}
              </text>
              <text x={bx + b.w / 2} y={104} textAnchor="middle" className="fill-muted-foreground text-[12px]">
                {b.s}
              </text>
            </g>
          );
        })}
        <path d="M 16 140 H 340" className="stroke-foreground" strokeWidth={2} markerEnd="url(#sp-arr)" />
        <defs>
          <marker id="sp-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0L10 5L0 10z" className="fill-foreground" />
          </marker>
        </defs>
        <text x={16} y={164} className={t11}>
          কম কম্পাঙ্ক · লম্বা তরঙ্গ · দেয়াল ভেদ করে
        </text>
        <text x={344} y={186} textAnchor="end" className={t11}>
          বেশি কম্পাঙ্ক · ছোট তরঙ্গ · সোজা পথে
        </text>
      </svg>
    </FigFrame>
  );
}

/** Terrestrial microwave towers over the curved Earth, and a satellite link between two earth stations. */
export function MicrowaveLinks() {
  return (
    <FigFrame caption="টেরেস্ট্রিয়াল মাইক্রোওয়েভে টাওয়ার থেকে টাওয়ারে সোজা পথে; স্যাটেলাইটে আপলিংক ও ডাউনলিংকে বহুদূর">
      <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="মাইক্রোওয়েভ যোগাযোগ">
        <rect x={160} y={18} width={40} height={22} rx={4} className="fill-foreground" />
        <rect x={124} y={24} width={32} height={10} className="fill-accent" />
        <rect x={204} y={24} width={32} height={10} className="fill-accent" />
        <text x={180} y={58} textAnchor="middle" className={t11}>
          উপগ্রহ
        </text>
        <path d="M 40 238 L 172 44" className="stroke-success" strokeWidth={1.5} strokeDasharray="5 4" />
        <path d="M 188 44 L 320 238" className="stroke-success" strokeWidth={1.5} strokeDasharray="5 4" />
        <Pulse d="M 40 238 L 172 44" dur="1.6s" cls="fill-success" />
        <Pulse d="M 188 44 L 320 238" dur="1.6s" begin="-0.8s" cls="fill-success" />
        <text x={70} y={140} className="fill-success text-[12px] font-bold">
          আপলিংক
        </text>
        <text x={250} y={140} className="fill-success text-[12px] font-bold">
          ডাউনলিংক
        </text>
        <path d="M 0 300 Q 180 214 360 300" className="fill-success/15 stroke-success" strokeWidth={1.5} />
        {[
          [40, 250],
          [130, 234],
          [230, 234],
          [320, 250],
        ].map(([x, y], k) => (
          <g key={k}>
            <path d={`M ${x} ${y} l -8 30 h 16 z`} className="fill-muted-foreground" />
            <circle cx={x} cy={y - 4} r={6} className="fill-foreground" />
          </g>
        ))}
        <path d="M 136 226 H 224" className="stroke-accent" strokeWidth={2} />
        <Pulse d="M 136 226 H 224" dur="1s" />
        <text x={180} y={214} textAnchor="middle" className="fill-accent text-[12px] font-bold">
          টাওয়ার থেকে টাওয়ার
        </text>
        <text x={40} y={296} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
          আর্থ স্টেশন
        </text>
        <text x={320} y={296} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
          আর্থ স্টেশন
        </text>
      </svg>
    </FigFrame>
  );
}

/** Two piconets joined by a shared device into a scatternet. */
export function Piconet() {
  const p1 = [
    [40, 60],
    [40, 160],
    [100, 230],
  ];
  const p2 = [
    [320, 60],
    [320, 160],
    [260, 230],
  ];
  return (
    <FigFrame caption="পিকোনেট = এক মাস্টার + সর্বোচ্চ সাত সক্রিয় স্লেভ; দুই পিকোনেট একটি যন্ত্রের মাধ্যমে যুক্ত হয়ে স্ক্যাটারনেট">
      <svg viewBox="0 0 360 270" className={svg} role="img" aria-label="পিকোনেট ও স্ক্যাটারনেট">
        <circle cx={100} cy={130} r={92} className="fill-primary/5 stroke-primary/40" strokeDasharray="5 5" />
        <circle cx={260} cy={130} r={92} className="fill-accent/5 stroke-accent/40" strokeDasharray="5 5" />
        <text x={60} y={22} className="fill-primary text-[12px] font-bold">
          পিকোনেট ১
        </text>
        <text x={250} y={22} className="fill-accent text-[12px] font-bold">
          পিকোনেট ২
        </text>
        {[
          { m: [100, 110], s: p1 },
          { m: [260, 110], s: p2 },
        ].map((g, gi) => (
          <g key={gi}>
            {g.s.map(([x, y], k) => (
              <g key={k}>
                <path d={`M ${g.m[0]} ${g.m[1]} L ${x} ${y}`} className="stroke-border" strokeWidth={1.5} />
                <Pulse d={`M ${g.m[0]} ${g.m[1]} L ${x} ${y}`} dur="1.4s" begin={`-${k * 0.4}s`} r={3} cls={gi ? "fill-accent" : "fill-primary"} />
                <circle cx={x} cy={y} r={14} className={box} strokeWidth={1.5} />
                <text x={x} y={y + 4} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
                  স্লেভ
                </text>
              </g>
            ))}
            <circle cx={g.m[0]} cy={g.m[1]} r={25} className="fill-foreground" />
            <text x={g.m[0]} y={g.m[1] + 4} textAnchor="middle" className="fill-background text-[12px] font-bold">
              মাস্টার
            </text>
          </g>
        ))}
        <path d="M 100 110 L 180 160 L 260 110" fill="none" className="stroke-foreground" strokeWidth={1.5} />
        <circle cx={180} cy={160} r={18} className="fill-success" />
        <text x={180} y={164} textAnchor="middle" className="fill-background text-[12px] font-bold">
          সেতু
        </text>
        <text x={180} y={200} textAnchor="middle" className={t11}>
          এই যন্ত্র দুই পিকোনেটেই আছে
        </text>
      </svg>
    </FigFrame>
  );
}

/** Internet comes into a Wi-Fi router, which serves phones and laptops around it. */
export function WifiHotspot() {
  const devs = [
    { x: 40, y: 200, t: "মোবাইল" },
    { x: 140, y: 236, t: "ল্যাপটপ" },
    { x: 240, y: 236, t: "ট্যাবলেট" },
    { x: 320, y: 196, t: "স্মার্ট টিভি" },
  ];
  return (
    <FigFrame caption="ওয়াই-ফাই — ইন্টারনেট আসে রাউটারে (অ্যাকসেস পয়েন্ট); রাউটার রেডিও তরঙ্গে প্রায় ১০০ মিটারের মধ্যে সবাইকে যুক্ত করে">
      <svg viewBox="0 0 360 280" className={svg} role="img" aria-label="ওয়াই-ফাই নেটওয়ার্ক">
        <Node x={14} y={14} w={110} h={48} title="ইন্টারনেট" sub="ফাইবার সংযোগ" dark />
        <path d="M 124 38 H 150 V 100" fill="none" className="stroke-foreground" strokeWidth={2} />
        <rect x={130} y={100} width={100} height={36} rx={10} className="fill-foreground" />
        <text x={180} y={123} textAnchor="middle" className="fill-background text-[12px] font-bold">
          রাউটার / AP
        </text>
        <path d="M 160 100 v -14 M 200 100 v -14" className="stroke-foreground" strokeWidth={3} strokeLinecap="round" />
        {[54, 66, 78].map((r, k) => (
          <circle key={r} cx={180} cy={128} r={r} fill="none" className="stroke-accent" strokeWidth={1.5}>
            <animate attributeName="r" values={`${r};${r + 8};${r}`} dur="2.4s" begin={`${k * 0.4}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8;0;0.8" dur="2.4s" begin={`${k * 0.4}s`} repeatCount="indefinite" />
          </circle>
        ))}
        {devs.map((d) => (
          <g key={d.t}>
            <rect x={d.x - 30} y={d.y - 16} width={60} height={32} rx={8} className={box} strokeWidth={1.5} />
            <text x={d.x} y={d.y + 4} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
              {d.t}
            </text>
          </g>
        ))}
        <text x={356} y={40} textAnchor="end" className="fill-foreground text-[12px] font-bold">
          SSID: Nirdeshona_WiFi
        </text>
        <text x={356} y={56} textAnchor="end" className={t11}>
          WPA2/WPA3 পাসওয়ার্ড
        </text>
      </svg>
    </FigFrame>
  );
}

/** A WiMAX base station covering a whole town, against a small Wi-Fi circle. */
export function WimaxTower() {
  return (
    <FigFrame caption="ওয়াইম্যাক্স — একটি বেস স্টেশন কয়েক দশ কিলোমিটার জুড়ে বাসা-অফিসে ইন্টারনেট দেয়; তুলনায় ওয়াই-ফাইয়ের এলাকা ছোট">
      <svg viewBox="0 0 360 280" className={svg} role="img" aria-label="ওয়াইম্যাক্স বেস স্টেশন">
        <circle cx={180} cy={150} r={120} className="fill-accent/5 stroke-accent/50" strokeDasharray="6 6" />
        <circle cx={180} cy={150} r={40} fill="none" className="stroke-accent" strokeWidth={1.5}>
          <animate attributeName="r" values="30;118;30" dur="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0;0.9" dur="3s" repeatCount="indefinite" />
        </circle>
        <path d="M 180 108 l -14 70 h 28 z" className="fill-muted-foreground" />
        <circle cx={180} cy={104} r={8} className="fill-foreground" />
        <text x={180} y={196} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
          বেস স্টেশন
        </text>
        {[
          [80, 90, "বাসা"],
          [280, 90, "অফিস"],
          [90, 220, "স্কুল"],
          [270, 220, "বাজার"],
        ].map(([x, y, t]) => (
          <g key={String(t)}>
            <path d={`M ${Number(x) - 16} ${Number(y)} l 16 -14 16 14 v 16 h -32 z`} className="fill-card stroke-foreground" strokeWidth={1.5} />
            <text x={Number(x)} y={Number(y) + 32} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
              {t}
            </text>
          </g>
        ))}
        <circle cx={316} cy={36} r={16} className="fill-success/15 stroke-success" />
        <text x={316} y={64} textAnchor="middle" className="fill-success text-[12px] font-bold">
          ওয়াই-ফাই এলাকা
        </text>
        <text x={14} y={24} className="fill-accent text-[12px] font-bold">
          ওয়াইম্যাক্স এলাকা ~ কয়েক দশ কিমি
        </text>
      </svg>
    </FigFrame>
  );
}
