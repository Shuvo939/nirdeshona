import { sup } from "@/lib/ict/number";

import { FigFrame } from "./frame";

/** The global village: places around the world joined through the internet, data moving between them. */
export function GlobalVillage() {
  const pts: [number, number, string][] = [
    [120, 150, "ঢাকা"],
    [230, 80, "লন্ডন"],
    [400, 70, "নিউইয়র্ক"],
    [520, 150, "টোকিও"],
    [430, 240, "সিডনি"],
    [200, 250, "কেপটাউন"],
  ];
  const links: [number, number][] = [[0, 1], [0, 3], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 5], [0, 2]];
  return (
    <FigFrame caption="বিশ্বগ্রাম — ইন্টারনেটে পৃথিবীর মানুষ এক গ্রামের মতো কাছে">
      <svg viewBox="0 0 640 320" className="h-auto w-full min-w-[600px]" role="img" aria-label="বিশ্বগ্রামের চিত্র">
        <ellipse cx={320} cy={160} rx={250} ry={140} className="fill-muted/60 stroke-border" strokeWidth={1.5} />
        {[-80, -40, 0, 40, 80].map((d) => (
          <ellipse key={d} cx={320} cy={160} rx={Math.abs(250 - Math.abs(d) * 2.4)} ry={140} fill="none" className="stroke-border" strokeWidth={1} />
        ))}
        {[60, 110, 160, 210, 260].map((y) => (
          <line key={y} x1={320 - Math.sqrt(Math.max(0, 1 - ((y - 160) / 140) ** 2)) * 250} y1={y} x2={320 + Math.sqrt(Math.max(0, 1 - ((y - 160) / 140) ** 2)) * 250} y2={y} className="stroke-border" strokeWidth={1} />
        ))}
        {links.map(([a, b], i) => {
          const [x1, y1] = pts[a];
          const [x2, y2] = pts[b];
          const mx = (x1 + x2) / 2;
          const my = Math.min(y1, y2) - 40;
          const d = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
          return (
            <g key={i}>
              <path d={d} fill="none" className="stroke-foreground/40" strokeWidth={1.5} />
              <circle r={3.5} className={i % 2 ? "fill-success" : "fill-accent"}>
                <animateMotion dur={`${2.5 + (i % 3)}s`} repeatCount="indefinite" path={d} />
              </circle>
            </g>
          );
        })}
        {pts.map(([x, y, n]) => (
          <g key={n}>
            <circle cx={x} cy={y} r={9} className="fill-foreground" />
            <circle cx={x} cy={y} r={9} fill="none" className="stroke-foreground">
              <animate attributeName="r" values="9;18;9" dur="3s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.6;0;0.6" dur="3s" repeatCount="indefinite" />
            </circle>
            <rect x={x - 32} y={y + 13} width={64} height={20} rx={10} className="fill-card stroke-border" />
            <text x={x} y={y + 27} textAnchor="middle" className="fill-foreground text-[11px] font-bold">{n}</text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** A VR system: the headset shows, sensors track, the computer redraws the world — a loop. */
export function VrLoop() {
  const steps = [
    { x: 30, t: "মাথা ঘোরাও", s: "হেড ট্র্যাকিং সেন্সর" },
    { x: 190, t: "কম্পিউটার", s: "নতুন দৃশ্য হিসাব করে" },
    { x: 350, t: "হেডসেট", s: "দুই চোখে দুই ছবি (3D)" },
    { x: 510, t: "অনুভব", s: "বাস্তবের মতো" },
  ];
  return (
    <FigFrame caption="ভার্চুয়াল রিয়েলিটি কীভাবে কাজ করে — প্রতি সেকেন্ডে বহুবার এই চক্র চলে">
      <svg viewBox="0 0 640 200" className="h-auto w-full min-w-[600px]" role="img" aria-label="ভার্চুয়াল রিয়েলিটির চক্র">
        {steps.map((st, i) => (
          <g key={st.t}>
            <rect x={st.x} y={40} width={110} height={70} rx={14} className={i === 1 ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.5} />
            <text x={st.x + 55} y={70} textAnchor="middle" className={i === 1 ? "fill-background text-[14px] font-bold" : "fill-foreground text-[14px] font-bold"}>{st.t}</text>
            <text x={st.x + 55} y={92} textAnchor="middle" className={i === 1 ? "fill-background/70 text-[10px]" : "fill-muted-foreground text-[10px]"}>{st.s}</text>
            {i < 3 && <path d={`M ${st.x + 114} 75 l 40 0 m -7 -6 l 7 6 l -7 6`} fill="none" className="stroke-foreground" strokeWidth={2} />}
          </g>
        ))}
        <path id="vr-back" d="M 565 112 C 565 170, 85 170, 85 112" fill="none" className="stroke-muted-foreground" strokeWidth={1.5} strokeDasharray="6 5" />
        <circle r={5} className="fill-accent">
          <animateMotion dur="3s" repeatCount="indefinite" path="M 85 75 L 565 75 C 565 170, 85 170, 85 112" />
        </circle>
        <text x={325} y={178} textAnchor="middle" className="fill-muted-foreground text-[11px]">তুমি নড়লে দৃশ্যও সঙ্গে সঙ্গে বদলায় — ফ্লাইট সিমুলেটর, সার্জারি প্রশিক্ষণ, গেম</text>
      </svg>
    </FigFrame>
  );
}

/** How a fingerprint check works: enrol once, then every scan is matched against the template. */
export function BiometricFlow() {
  return (
    <FigFrame caption="বায়োমেট্রিক যাচাই — নিবন্ধনে টেমপ্লেট রাখা, পরে প্রতিবার মিলিয়ে দেখা">
      <svg viewBox="0 0 640 230" className="h-auto w-full min-w-[600px]" role="img" aria-label="বায়োমেট্রিক যাচাইয়ের ধাপ">
        <g>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <ellipse key={k} cx={70} cy={115} rx={14 + k * 7} ry={20 + k * 9} fill="none" className="stroke-foreground" strokeWidth={2} strokeDasharray={k % 2 ? "14 5" : "22 4"} />
          ))}
          <line x1={20} y1={115} x2={120} y2={115} className="stroke-accent" strokeWidth={2.5}>
            <animate attributeName="y1" values="50;180;50" dur="2.4s" repeatCount="indefinite" />
            <animate attributeName="y2" values="50;180;50" dur="2.4s" repeatCount="indefinite" />
          </line>
          <text x={70} y={215} textAnchor="middle" className="fill-foreground text-[12px] font-bold">১. স্ক্যান</text>
        </g>
        {[
          { x: 160, t: "২. বৈশিষ্ট্য বের করা", s: "রেখার বাঁক, শাখা (minutiae)" },
          { x: 320, t: "৩. টেমপ্লেটের সঙ্গে মেলানো", s: "ডেটাবেজে রাখা নমুনা" },
        ].map((b) => (
          <g key={b.t}>
            <rect x={b.x} y={70} width={140} height={90} rx={14} className="fill-card stroke-border" strokeWidth={1.5} />
            <text x={b.x + 70} y={108} textAnchor="middle" className="fill-foreground text-[12px] font-bold">{b.t}</text>
            <text x={b.x + 70} y={128} textAnchor="middle" className="fill-muted-foreground text-[10px]">{b.s}</text>
            <path d={`M ${b.x - 34} 115 l 26 0 m -6 -6 l 6 6 l -6 6`} fill="none" className="stroke-foreground" strokeWidth={2} />
          </g>
        ))}
        <path d="M 466 115 l 26 0 m -6 -6 l 6 6 l -6 6" fill="none" className="stroke-foreground" strokeWidth={2} />
        <rect x={500} y={50} width={124} height={56} rx={12} className="fill-success" />
        <text x={562} y={83} textAnchor="middle" className="fill-background text-[13px] font-bold">মিলেছে → প্রবেশ</text>
        <rect x={500} y={124} width={124} height={56} rx={12} className="fill-danger" />
        <text x={562} y={157} textAnchor="middle" className="fill-background text-[13px] font-bold">মেলেনি → বাতিল</text>
      </svg>
    </FigFrame>
  );
}

/** Spot the phishing link: the real address and look-alikes, part by part. */
export function PhishingUrl() {
  const rows = [
    { url: "https://www.amarbank.com.bd/login", ok: true, note: "আসল ডোমেইন, https, তালা চিহ্ন" },
    { url: "http://amarbank-login.xyz/verify", ok: false, note: "ডোমেইন আলাদা, https নেই" },
    { url: "https://www.arnarbank.com.bd/", ok: false, note: "m এর জায়গায় r আর n (rn) — দেখতে প্রায় এক" },
    { url: "https://amarbank.com.bd.update-info.net", ok: false, note: "আসল ডোমেইন শেষে: update-info.net" },
  ];
  return (
    <FigFrame caption="ফিশিং লিংক চেনো — ঠিকানার শেষ অংশটি (মূল ডোমেইন) দেখো (কাল্পনিক ব্যাংকের উদাহরণ)" legend={[["bg-success", "নিরাপদ"], ["bg-danger", "ফাঁদ"]]}>
      <div className="flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.url} className="overflow-hidden rounded-2xl border border-border bg-background">
            <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-3 py-2">
              <span className="flex gap-1" aria-hidden>
                <span className="size-2.5 rounded-full bg-danger/70" />
                <span className="size-2.5 rounded-full bg-warning/70" />
                <span className="size-2.5 rounded-full bg-success/70" />
              </span>
              <span className={`min-w-0 flex-1 truncate rounded-full px-3 py-1 font-mono text-xs ${r.ok ? "bg-success-soft" : "bg-danger-soft"}`}>{r.url}</span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold text-white ${r.ok ? "bg-success" : "bg-danger"}`}>{r.ok ? "✓" : "✗"}</span>
            </div>
            <p className="px-3 py-2 text-xs text-muted-foreground">{r.note}</p>
          </div>
        ))}
      </div>
    </FigFrame>
  );
}

/** An IPv4 address as 32 bits: the network part and the host part of /24. */
export function IpBits({ ip = "192.168.1.10", prefix = 24 }: { ip?: string; prefix?: number }) {
  const parts = ip.split(".").map((p) => Number(p));
  const bits = parts.map((p) => p.toString(2).padStart(8, "0")).join("");
  return (
    <FigFrame caption={`${ip}/${prefix} — ৩২ বিটের প্রথম ${prefix} বিট নেটওয়ার্ক, বাকি ${32 - prefix} বিট হোস্ট`} legend={[["bg-foreground", "নেটওয়ার্ক অংশ"], ["bg-success", "হোস্ট অংশ"]]}>
      <div className="nd-scroll-thin overflow-x-auto">
        <svg viewBox="0 0 680 150" className="h-auto w-full min-w-[560px]" role="img" aria-label="IP ঠিকানার বিট">
          {parts.map((p, o) => (
            <g key={o}>
              <text x={20 + o * 166 + 76} y={22} textAnchor="middle" className="fill-foreground text-[18px] font-bold">{p}</text>
              <line x1={20 + o * 166} y1={32} x2={20 + o * 166 + 152} y2={32} className="stroke-border" strokeWidth={2} />
            </g>
          ))}
          {bits.split("").map((b, i) => {
            const o = Math.floor(i / 8);
            const x = 20 + o * 166 + (i % 8) * 19;
            const net = i < prefix;
            return (
              <g key={i}>
                <rect x={x} y={44} width={17} height={30} rx={4} className={net ? "fill-foreground" : "fill-success"} />
                <text x={x + 8.5} y={64} textAnchor="middle" className="fill-background font-mono text-[12px] font-bold">{b}</text>
              </g>
            );
          })}
          {[0, 1, 2, 3].map((o) => (
            <text key={o} x={20 + o * 166 + 76} y={96} textAnchor="middle" className="fill-muted-foreground text-[10px]">অক্টেট {o + 1} (৮ বিট)</text>
          ))}
          <text x={340} y={132} textAnchor="middle" className="fill-muted-foreground text-[11px]">হোস্ট অংশে {32 - prefix} বিট → 2{sup(32 - prefix)} − 2 = {2 ** (32 - prefix) - 2}টি ডিভাইস</text>
        </svg>
      </div>
    </FigFrame>
  );
}

/** Data → processing → information, with values flowing through the computer. */
export function DataInfo() {
  const raw = ["৭৫", "৮২", "৬৮", "৯০"];
  return (
    <FigFrame caption="ডেটা প্রক্রিয়াকরণ করে তথ্য — ইনপুট, প্রক্রিয়া, আউটপুট">
      {/* Phones: the same flow top to bottom, large enough to read. */}
      <svg viewBox="0 0 320 400" className="h-auto w-full sm:hidden" role="img" aria-label="ডেটা থেকে তথ্য">
        <defs>
          <marker id="di-arrow-v" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" className="fill-foreground" />
          </marker>
        </defs>
        <rect x={20} y={10} width={280} height={96} rx={18} className="fill-card stroke-border" strokeWidth={1.5} />
        <text x={160} y={36} textAnchor="middle" className="fill-foreground text-[15px] font-bold">ডেটা (ইনপুট)</text>
        {raw.map((v, i) => (
          <g key={v}>
            <rect x={40 + i * 62} y={50} width={52} height={38} rx={10} className="fill-muted stroke-border" />
            <text x={66 + i * 62} y={75} textAnchor="middle" className="fill-foreground text-[15px] font-bold">{v}</text>
          </g>
        ))}
        <path d="M 160 108 L 160 140" className="stroke-foreground" strokeWidth={2} markerEnd="url(#di-arrow-v)" />
        <rect x={40} y={146} width={240} height={96} rx={18} className="fill-foreground" />
        <text x={160} y={184} textAnchor="middle" className="fill-background text-[16px] font-bold">প্রক্রিয়াকরণ</text>
        <text x={160} y={206} textAnchor="middle" className="fill-background/70 text-[12px]">যোগ · গড় · সাজানো</text>
        {[0, 1, 2].map((k) => (
          <rect key={k} x={118 + k * 30} y={218} width={22} height={8} rx={4} className="fill-background/40">
            <animate attributeName="opacity" values="0.2;1;0.2" dur="1.2s" begin={`${k * 0.3}s`} repeatCount="indefinite" />
          </rect>
        ))}
        <path d="M 160 244 L 160 276" className="stroke-foreground" strokeWidth={2} markerEnd="url(#di-arrow-v)" />
        <rect x={20} y={282} width={280} height={108} rx={18} className="fill-card stroke-success" strokeWidth={2} />
        <text x={160} y={308} textAnchor="middle" className="fill-foreground text-[15px] font-bold">তথ্য (আউটপুট)</text>
        <text x={160} y={346} textAnchor="middle" className="fill-success text-[30px] font-bold">৭৮.৭৫</text>
        <text x={160} y={374} textAnchor="middle" className="fill-muted-foreground text-[12px]">গড় নম্বর · সর্বোচ্চ ৯০</text>
        {raw.map((v, i) => (
          <circle key={v} r={5} className="fill-accent">
            <animateMotion dur="2.4s" begin={`-${i * 0.6}s`} repeatCount="indefinite" path="M 160 96 L 160 290" />
          </circle>
        ))}
      </svg>
      <svg viewBox="0 0 640 220" className="h-auto w-full max-sm:hidden" role="img" aria-label="ডেটা থেকে তথ্য">
        <rect x={20} y={40} width={150} height={140} rx={18} className="fill-card stroke-border" strokeWidth={1.5} />
        <text x={95} y={66} textAnchor="middle" className="fill-foreground text-[14px] font-bold">ডেটা (ইনপুট)</text>
        {raw.map((v, i) => (
          <g key={v}>
            <rect x={40 + (i % 2) * 58} y={82 + Math.floor(i / 2) * 44} width={50} height={32} rx={9} className="fill-muted stroke-border" />
            <text x={65 + (i % 2) * 58} y={103 + Math.floor(i / 2) * 44} textAnchor="middle" className="fill-foreground text-[13px] font-bold">{v}</text>
          </g>
        ))}
        <path id="di-a" d="M 172 110 L 238 110" className="stroke-foreground" strokeWidth={2} markerEnd="url(#di-arrow)" />
        <defs>
          <marker id="di-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" className="fill-foreground" />
          </marker>
        </defs>
        <rect x={244} y={50} width={152} height={120} rx={18} className="fill-foreground" />
        <text x={320} y={92} textAnchor="middle" className="fill-background text-[14px] font-bold">প্রক্রিয়াকরণ</text>
        <text x={320} y={114} textAnchor="middle" className="fill-background/70 text-[11px]">যোগ · গড় · সাজানো</text>
        {[0, 1, 2].map((k) => (
          <rect key={k} x={272 + k * 34} y={128} width={26} height={8} rx={4} className="fill-background/40">
            <animate attributeName="opacity" values="0.2;1;0.2" dur="1.2s" begin={`${k * 0.3}s`} repeatCount="indefinite" />
          </rect>
        ))}
        <path d="M 398 110 L 464 110" className="stroke-foreground" strokeWidth={2} markerEnd="url(#di-arrow)" />
        <rect x={470} y={40} width={150} height={140} rx={18} className="fill-card stroke-success" strokeWidth={2} />
        <text x={545} y={66} textAnchor="middle" className="fill-foreground text-[14px] font-bold">তথ্য (আউটপুট)</text>
        <text x={545} y={110} textAnchor="middle" className="fill-success text-[26px] font-bold">৭৮.৭৫</text>
        <text x={545} y={134} textAnchor="middle" className="fill-muted-foreground text-[11px]">গড় নম্বর</text>
        <text x={545} y={156} textAnchor="middle" className="fill-muted-foreground text-[11px]">সর্বোচ্চ: ৯০</text>
        {raw.map((v, i) => (
          <circle key={v} r={4} className="fill-accent">
            <animateMotion dur="2.4s" begin={`-${i * 0.6}s`} repeatCount="indefinite" path="M 150 110 L 470 110" />
          </circle>
        ))}
      </svg>
    </FigFrame>
  );
}

/** Telemedicine: a patient in a village, a doctor in the city, video and reports going both ways. */
export function Telemedicine() {
  const up = "M 150 120 C 250 40, 390 40, 490 120";
  const down = "M 490 140 C 390 210, 250 210, 150 140";
  return (
    <FigFrame caption="টেলিমেডিসিন — গ্রামের রোগী আর শহরের ডাক্তার, মাঝে ইন্টারনেট">
      {/* Phones: patient above, doctor below. */}
      <svg viewBox="0 0 320 420" className="h-auto w-full sm:hidden" role="img" aria-label="টেলিমেডিসিন">
        <path d="M 120 110 C 40 180, 40 240, 120 310" fill="none" className="stroke-foreground/40" strokeWidth={1.5} strokeDasharray="6 5" />
        <path d="M 200 310 C 280 240, 280 180, 200 110" fill="none" className="stroke-foreground/40" strokeWidth={1.5} strokeDasharray="6 5" />
        {[0, 1].map((k) => (
          <rect key={`vu${k}`} width={30} height={18} rx={5} x={-15} y={-9} className="fill-accent">
            <animateMotion dur="3s" begin={`-${k * 1.5}s`} repeatCount="indefinite" path="M 120 110 C 40 180, 40 240, 120 310" />
          </rect>
        ))}
        {[0, 1].map((k) => (
          <rect key={`vd${k}`} width={22} height={28} rx={4} x={-11} y={-14} className="fill-success">
            <animateMotion dur="3s" begin={`-${0.75 + k * 1.5}s`} repeatCount="indefinite" path="M 200 310 C 280 240, 280 180, 200 110" />
          </rect>
        ))}
        <text x={28} y={212} className="fill-foreground text-[12px] font-bold">ভিডিও কল</text>
        <text x={28} y={228} className="fill-muted-foreground text-[11px]">লক্ষণ · রিপোর্ট</text>
        <text x={292} y={212} textAnchor="end" className="fill-foreground text-[12px] font-bold">পরামর্শ</text>
        <text x={292} y={228} textAnchor="end" className="fill-muted-foreground text-[11px]">ই-প্রেসক্রিপশন</text>
        {[
          { y: 14, t: "রোগী", s: "গ্রামের স্বাস্থ্যকেন্দ্র", dark: false },
          { y: 314, t: "বিশেষজ্ঞ ডাক্তার", s: "শহরের হাসপাতাল", dark: true },
        ].map((p) => (
          <g key={p.t}>
            <rect x={80} y={p.y} width={160} height={92} rx={18} className={p.dark ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.5} />
            <circle cx={160} cy={p.y + 26} r={11} className={p.dark ? "fill-background/80" : "fill-foreground/70"} />
            <path d={`M 140 ${p.y + 56} a 20 14 0 0 1 40 0`} className={p.dark ? "fill-background/80" : "fill-foreground/70"} />
            <text x={160} y={p.y + 74} textAnchor="middle" className={p.dark ? "fill-background text-[14px] font-bold" : "fill-foreground text-[14px] font-bold"}>{p.t}</text>
            <text x={160} y={p.y + 88} textAnchor="middle" className={p.dark ? "fill-background/70 text-[10px]" : "fill-muted-foreground text-[10px]"}>{p.s}</text>
          </g>
        ))}
      </svg>
      <svg viewBox="0 0 640 240" className="h-auto w-full max-sm:hidden" role="img" aria-label="টেলিমেডিসিন">
        <path d={up} fill="none" className="stroke-foreground/40" strokeWidth={1.5} strokeDasharray="6 5" />
        <path d={down} fill="none" className="stroke-foreground/40" strokeWidth={1.5} strokeDasharray="6 5" />
        {[0, 1].map((k) => (
          <rect key={`u${k}`} width={34} height={20} rx={5} x={-17} y={-10} className="fill-accent">
            <animateMotion dur="3s" begin={`-${k * 1.5}s`} repeatCount="indefinite" path={up} />
          </rect>
        ))}
        {[0, 1].map((k) => (
          <rect key={`d${k}`} width={26} height={30} rx={4} x={-13} y={-15} className="fill-success">
            <animateMotion dur="3s" begin={`-${0.75 + k * 1.5}s`} repeatCount="indefinite" path={down} />
          </rect>
        ))}
        <text x={320} y={52} textAnchor="middle" className="fill-foreground text-[12px] font-bold">ভিডিও কল · লক্ষণ · রিপোর্ট</text>
        <text x={320} y={214} textAnchor="middle" className="fill-foreground text-[12px] font-bold">পরামর্শ · ই-প্রেসক্রিপশন</text>
        {[
          { x: 30, t: "রোগী", s: "গ্রামের স্বাস্থ্যকেন্দ্র" },
          { x: 490, t: "বিশেষজ্ঞ ডাক্তার", s: "শহরের হাসপাতাল" },
        ].map((p, i) => (
          <g key={p.t}>
            <rect x={p.x} y={82} width={120} height={78} rx={16} className={i ? "fill-foreground" : "fill-card stroke-border"} strokeWidth={1.5} />
            <circle cx={p.x + 60} cy={106} r={11} className={i ? "fill-background/80" : "fill-foreground/70"} />
            <path d={`M ${p.x + 40} 136 a 20 14 0 0 1 40 0`} className={i ? "fill-background/80" : "fill-foreground/70"} />
            <text x={p.x + 60} y={178} textAnchor="middle" className="fill-foreground text-[13px] font-bold">{p.t}</text>
            <text x={p.x + 60} y={194} textAnchor="middle" className="fill-muted-foreground text-[10px]">{p.s}</text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** How small is a nanometre: a ladder of scales with things that size. */
export function NanoScale() {
  const rows = [
    { u: "১ মিটার", p: "10⁰ m", e: "একজন শিশুর উচ্চতা" },
    { u: "১ মিলিমিটার", p: "10⁻³ m", e: "পিঁপড়ার মাথা" },
    { u: "১ মাইক্রোমিটার", p: "10⁻⁶ m", e: "ব্যাকটেরিয়া (কয়েক µm)" },
    { u: "১০০ ন্যানোমিটার", p: "10⁻⁷ m", e: "ভাইরাস — ন্যানো জগতের শুরু" },
    { u: "১ ন্যানোমিটার", p: "10⁻⁹ m", e: "কয়েকটি পরমাণু; DNA-এর প্রস্থ ~২ nm" },
  ];
  // Phones get a narrower drawing (bars left, words right) so the words stay readable.
  const draw = (W: number, barMax: number, tx: number, big: number, small: number, cls: string) => (
    <svg viewBox={`0 0 ${W} 300`} className={cls} role="img" aria-label="মাপের সিঁড়ি">
      {rows.map((r, i) => {
        const y = 20 + i * 56;
        const w = Math.max(10, barMax - i * (barMax / 5.5));
        const nano = i >= 3;
        return (
          <g key={r.u}>
            <rect x={10} y={y} width={w} height={40} rx={12} className={nano ? "fill-success/25 stroke-success" : "fill-muted stroke-border"} strokeWidth={1.5}>
              <animate attributeName="width" from={0} to={w} dur="0.8s" begin={`${i * 0.25}s`} fill="freeze" />
            </rect>
            <text x={tx} y={y + 17} className="fill-foreground font-bold" style={{ fontSize: big }}>
              {r.u} <tspan className="fill-muted-foreground font-normal">· {r.p}</tspan>
            </text>
            <text x={tx} y={y + 35} className="fill-muted-foreground" style={{ fontSize: small }}>{r.e}</text>
          </g>
        );
      })}
    </svg>
  );
  return (
    <FigFrame caption="ন্যানোটেকনোলজি কাজ করে ১–১০০ ন্যানোমিটারের জগতে — প্রতিটি ধাপে ১০০০ গুণ ছোট">
      {draw(360, 110, 132, 13, 11, "h-auto w-full sm:hidden")}
      {draw(640, 300, 340, 14, 11, "h-auto w-full max-sm:hidden")}
    </FigFrame>
  );
}
