import { FigFrame } from "./frame";

/* Chapter 2 figures, part B: networks, devices, topology and the cloud. Narrow 360-wide canvas. */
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
const Pc = ({ x, y, label }: { x: number; y: number; label?: string }) => (
  <g>
    <rect x={x - 16} y={y - 12} width={32} height={22} rx={4} className={box} strokeWidth={1.5} />
    <rect x={x - 6} y={y + 10} width={12} height={4} className="fill-muted-foreground" />
    {label && (
      <text x={x} y={y + 28} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
        {label}
      </text>
    )}
  </g>
);

/** Several computers sharing one printer, one internet line and one file server through a switch. */
export function NetShare() {
  const pcs = [
    [50, 210],
    [120, 240],
    [240, 240],
    [310, 210],
  ];
  return (
    <FigFrame caption="কম্পিউটার নেটওয়ার্ক — অনেক কম্পিউটার মিলে একটি প্রিন্টার, একটি ইন্টারনেট সংযোগ আর একটি সার্ভারের ফাইল ভাগাভাগি করে">
      <svg viewBox="0 0 360 290" className={svg} role="img" aria-label="নেটওয়ার্কে ভাগাভাগি">
        <rect x={140} y={128} width={80} height={30} rx={8} className="fill-foreground" />
        <text x={180} y={148} textAnchor="middle" className="fill-background text-[12px] font-bold">
          সুইচ
        </text>
        {[
          { x: 20, t: "প্রিন্টার" },
          { x: 130, t: "সার্ভার" },
          { x: 240, t: "ইন্টারনেট" },
        ].map((s, k) => {
          const d = `M ${s.x + 50} 74 L 180 128`;
          return (
            <g key={s.t}>
              <path d={d} className="stroke-border" strokeWidth={1.5} />
              <Pulse d={d} dur="1.8s" begin={`-${k * 0.5}s`} cls="fill-success" />
              <Node x={s.x} y={26} w={100} h={46} title={s.t} sub="ভাগাভাগি" />
            </g>
          );
        })}
        {pcs.map(([x, y], k) => {
          const d = `M 180 158 L ${x} ${y - 12}`;
          return (
            <g key={k}>
              <path d={d} className="stroke-border" strokeWidth={1.5} />
              <Pulse d={d} dur="1.6s" begin={`-${k * 0.4}s`} />
              <Pc x={x} y={y} label={`কম্পিউটার ${k + 1}`} />
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** PAN, LAN, MAN and WAN as nested rings of growing size. */
export function NetScale() {
  const rings = [
    { r: 150, t: "WAN", s: "দেশ-মহাদেশ · ইন্টারনেট", c: "fill-primary/5 stroke-primary/40" },
    { r: 108, t: "MAN", s: "শহর · ১০–১০০ কিমি", c: "fill-accent/5 stroke-accent/40" },
    { r: 68, t: "LAN", s: "ভবন · ~১ কিমি", c: "fill-success/10 stroke-success/50" },
    { r: 30, t: "PAN", s: "~১০ মি", c: "fill-warning/20 stroke-warning" },
  ];
  return (
    <FigFrame caption="আকার অনুযায়ী নেটওয়ার্ক — ছোট থেকে বড়: PAN → LAN → MAN → WAN; বড়টির ভেতরে ছোটগুলো থাকে">
      <svg viewBox="0 0 360 330" className={svg} role="img" aria-label="PAN, LAN, MAN, WAN">
        {rings.map((g) => (
          <circle key={g.t} cx={180} cy={170} r={g.r} className={g.c} strokeWidth={1.5} strokeDasharray="5 4" />
        ))}
        {rings.map((g) => (
          <g key={`l${g.t}`}>
            <text x={180} y={170 - g.r + (g.t === "PAN" ? 30 : 18)} textAnchor="middle" className={t13}>
              {g.t}
            </text>
            <text x={180} y={170 - g.r + (g.t === "PAN" ? 44 : 32)} textAnchor="middle" className="fill-muted-foreground text-[12px]">
              {g.s}
            </text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** A hub copies every packet to all ports; a switch sends it only to the one it is for. */
export function HubSwitch() {
  const cols = [
    { x: 90, t: "হাব", all: true },
    { x: 270, t: "সুইচ", all: false },
  ];
  return (
    <FigFrame caption="হাব প্যাকেট সবাইকে পাঠায়; সুইচ MAC ঠিকানা দেখে শুধু প্রাপককে (C) পাঠায়">
      <svg viewBox="0 0 360 270" className={svg} role="img" aria-label="হাব বনাম সুইচ">
        {cols.map((c) => (
          <g key={c.t}>
            <text x={c.x} y={22} textAnchor="middle" className={t13}>
              {c.t}
            </text>
            <Pc x={c.x} y={58} />
            <text x={c.x + 24} y={62} className={t13}>
              A
            </text>
            <path d={`M ${c.x} 74 V 112`} className="stroke-foreground" strokeWidth={1.5} />
            <Pulse d={`M ${c.x} 74 V 112`} dur="1.2s" />
            <rect x={c.x - 40} y={112} width={80} height={28} rx={8} className="fill-foreground" />
            <text x={c.x} y={131} textAnchor="middle" className="fill-background text-[12px] font-bold">
              {c.t}
            </text>
            {["B", "C", "D"].map((n, k) => {
              const x = c.x - 52 + k * 52;
              const d = `M ${c.x} 140 L ${x} 196`;
              const on = c.all || n === "C";
              return (
                <g key={n}>
                  <path d={d} className={on ? "stroke-accent" : "stroke-border"} strokeWidth={1.5} />
                  {on && <Pulse d={d} dur="1.2s" begin="-0.6s" />}
                  <Pc x={x} y={210} label={n} />
                </g>
              );
            })}
          </g>
        ))}
        <text x={180} y={262} textAnchor="middle" className={t11}>
          প্যাকেটটি C-এর জন্য
        </text>
      </svg>
    </FigFrame>
  );
}

/** Routers between networks; the packet takes the best path while another link is down. */
export function RouterPath() {
  const r = [
    [70, 70],
    [180, 50],
    [290, 70],
    [120, 190],
    [240, 190],
  ];
  const links = [
    [0, 1],
    [1, 2],
    [0, 3],
    [3, 4],
    [4, 2],
    [1, 4],
  ];
  return (
    <FigFrame caption="রাউটার — প্যাকেটের IP ঠিকানা দেখে সবচেয়ে ভালো পথ বেছে নেয়; একটি পথ নষ্ট (লাল ক্রস) থাকলে বিকল্প পথে পাঠায়">
      <svg viewBox="0 0 360 290" className={svg} role="img" aria-label="রাউটিং">
        {links.map(([a, b], k) => (
          <line key={k} x1={r[a][0]} y1={r[a][1]} x2={r[b][0]} y2={r[b][1]} className="stroke-border" strokeWidth={2} />
        ))}
        <path d="M 125 60 l 10 10 m 0 -10 l -10 10" className="stroke-danger" strokeWidth={3} />
        <path d={`M ${r[0][0]} ${r[0][1]} L ${r[3][0]} ${r[3][1]} L ${r[4][0]} ${r[4][1]} L ${r[2][0]} ${r[2][1]}`} fill="none" className="stroke-success" strokeWidth={3} strokeDasharray="6 5">
          <animate attributeName="stroke-dashoffset" from="22" to="0" dur="1s" repeatCount="indefinite" />
        </path>
        <Pulse d={`M ${r[0][0]} ${r[0][1]} L ${r[3][0]} ${r[3][1]} L ${r[4][0]} ${r[4][1]} L ${r[2][0]} ${r[2][1]}`} dur="3s" cls="fill-success" r={5} />
        {r.map(([x, y], k) => (
          <g key={k}>
            <circle cx={x} cy={y} r={18} className="fill-foreground" />
            <text x={x} y={y + 4} textAnchor="middle" className="fill-background text-[12px] font-bold">
              R{k + 1}
            </text>
          </g>
        ))}
        <Node x={14} y={236} w={110} h={42} title="নেটওয়ার্ক A" sub="প্রেরক" />
        <Node x={236} y={236} w={110} h={42} title="নেটওয়ার্ক B" sub="প্রাপক" />
        <path d="M 69 236 V 90 M 291 236 V 90" className="stroke-foreground/30" strokeWidth={1.5} strokeDasharray="3 3" />
      </svg>
    </FigFrame>
  );
}

/** A hybrid: two star clusters hanging off one bus backbone. */
export function HybridTopology() {
  return (
    <FigFrame caption="হাইব্রিড টপোলজি — একটি বাস ব্যাকবোনের সঙ্গে দুটি স্টার নেটওয়ার্ক জোড়া (স্টার + বাস)">
      <svg viewBox="0 0 360 250" className={svg} role="img" aria-label="হাইব্রিড টপোলজি">
        <line x1={20} y1={40} x2={340} y2={40} className="stroke-foreground" strokeWidth={4} />
        <rect x={14} y={32} width={8} height={16} className="fill-danger" />
        <rect x={338} y={32} width={8} height={16} className="fill-danger" />
        <text x={180} y={26} textAnchor="middle" className={t11}>
          বাস (ব্যাকবোন)
        </text>
        <Pulse d="M 24 40 H 336" dur="2.4s" />
        {[90, 270].map((cx, gi) => (
          <g key={cx}>
            <line x1={cx} y1={40} x2={cx} y2={104} className="stroke-foreground" strokeWidth={2} />
            <rect x={cx - 28} y={104} width={56} height={24} rx={6} className="fill-foreground" />
            <text x={cx} y={121} textAnchor="middle" className="fill-background text-[12px] font-bold">
              সুইচ
            </text>
            {[-56, -20, 20, 56].map((dx, k) => {
              const x = cx + dx;
              const d = `M ${cx} 128 L ${x} 188`;
              return (
                <g key={dx}>
                  <path d={d} className="stroke-border" strokeWidth={1.5} />
                  <Pulse d={d} dur="1.6s" begin={`-${(k + gi) * 0.35}s`} r={3} />
                  <Pc x={x} y={200} />
                </g>
              );
            })}
            <text x={cx} y={242} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
              স্টার {gi + 1}
            </text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** Many devices, anywhere, using one cloud of servers over the internet. */
export function CloudUse() {
  const devs = [
    { x: 40, y: 230, t: "মোবাইল" },
    { x: 130, y: 250, t: "ল্যাপটপ" },
    { x: 230, y: 250, t: "অফিস" },
    { x: 320, y: 230, t: "ট্যাবলেট" },
  ];
  return (
    <FigFrame caption="ক্লাউড কম্পিউটিং — ফাইল, সফটওয়্যার আর সার্ভার সেবাদাতার ডেটা সেন্টারে; ইন্টারনেট থাকলেই যেকোনো যন্ত্র থেকে ব্যবহার">
      <svg viewBox="0 0 360 290" className={svg} role="img" aria-label="ক্লাউডের ব্যবহার">
        <path d="M 96 120 a 34 34 0 0 1 12 -62 a 50 50 0 0 1 96 -12 a 40 40 0 0 1 60 34 a 32 32 0 0 1 0 40 z" className="fill-primary/10 stroke-primary/50" strokeWidth={2} />
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <rect x={136 + k * 32} y={74} width={24} height={34} rx={3} className="fill-foreground" />
            {[0, 1, 2].map((j) => (
              <circle key={j} cx={142 + k * 32} cy={82 + j * 9} r={1.8} className="fill-success">
                <animate attributeName="opacity" values="1;0.2;1" dur="1.2s" begin={`${(k + j) * 0.2}s`} repeatCount="indefinite" />
              </circle>
            ))}
          </g>
        ))}
        <text x={180} y={134} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
          ডেটা সেন্টার (ক্লাউড)
        </text>
        {devs.map((d, k) => {
          const p = `M ${d.x} ${d.y - 16} L 180 140`;
          return (
            <g key={d.t}>
              <path d={p} className="stroke-border" strokeWidth={1.5} strokeDasharray="4 4" />
              <Pulse d={p} dur="1.8s" begin={`-${k * 0.45}s`} cls="fill-success" />
              <rect x={d.x - 32} y={d.y - 16} width={64} height={30} rx={8} className={box} strokeWidth={1.5} />
              <text x={d.x} y={d.y + 3} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
                {d.t}
              </text>
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}
