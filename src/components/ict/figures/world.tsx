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
      <svg viewBox="0 0 640 320" className="h-auto w-full" role="img" aria-label="বিশ্বগ্রামের চিত্র">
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
      <svg viewBox="0 0 640 200" className="h-auto w-full" role="img" aria-label="ভার্চুয়াল রিয়েলিটির চক্র">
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
      <svg viewBox="0 0 640 230" className="h-auto w-full" role="img" aria-label="বায়োমেট্রিক যাচাইয়ের ধাপ">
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
          <text x={340} y={132} textAnchor="middle" className="fill-muted-foreground text-[11px]">হোস্ট অংশে {32 - prefix} বিট → 2^{32 - prefix} − 2 = {2 ** (32 - prefix) - 2}টি ডিভাইস</text>
        </svg>
      </div>
    </FigFrame>
  );
}
