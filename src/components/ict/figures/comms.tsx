import { cn } from "@/lib/utils";

import { FigFrame } from "./frame";

const box = "mx-auto max-w-lg";

/** Simplex, half duplex and full duplex: who may send, and when (moving packets). */
export function TransmissionModes() {
  const rows = [
    { name: "সিমপ্লেক্স", ex: "রেডিও, টিভি, কিবোর্ড", to: "প্রাপক", say: "এক দিকেই, সবসময়" },
    { name: "হাফ ডুপ্লেক্স", ex: "ওয়াকিটকি", to: "দুজনই", say: "দুই দিকেই, তবে একবারে এক দিকে", back: true, alt: true },
    { name: "ফুল ডুপ্লেক্স", ex: "মোবাইল ফোন", to: "দুজনই", say: "দুই দিকেই, একই সঙ্গে", back: true },
  ];
  return (
    <FigFrame caption="ডেটা প্রবাহের দিক: সিমপ্লেক্স, হাফ ডুপ্লেক্স ও ফুল ডুপ্লেক্স" legend={[["bg-foreground", "ডান দিকে যাচ্ছে"], ["bg-success", "বাঁ দিকে যাচ্ছে"]]}>
      <div className={cn(box, "grid gap-3")}>
        {rows.map((r) => (
          <div key={r.name} className="rounded-2xl border border-border bg-card p-3">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-[15px] font-bold">{r.name}</span>
              <span className="text-[13px] text-muted-foreground">{r.ex}</span>
            </p>
            <svg viewBox="0 0 320 50" className="mt-2 h-auto w-full" role="img" aria-label={`${r.name}: ${r.say}`}>
              <rect x={1} y={6} width={66} height={38} rx={10} className="fill-foreground" />
              <text x={34} y={30} textAnchor="middle" className="fill-background text-[13px] font-bold">প্রেরক</text>
              <rect x={253} y={6} width={66} height={38} rx={10} className={r.back ? "fill-success" : "fill-muted stroke-border"} />
              <text x={286} y={30} textAnchor="middle" className={cn("text-[13px] font-bold", r.back ? "fill-background" : "fill-foreground")}>{r.to}</text>
              <line x1={74} y1={25} x2={246} y2={25} className="stroke-border" strokeWidth={5} strokeLinecap="round" />
              {[0, 1, 2].map((k) => (
                <rect key={`r${k}`} x={76} y={r.back && !r.alt ? 11 : 19} width={18} height={12} rx={4} className="fill-foreground">
                  <animate attributeName="x" from="76" to="226" dur="2.4s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
                  {r.alt && <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.45;0.5;0.95;1" dur="4.8s" repeatCount="indefinite" />}
                </rect>
              ))}
              {r.back &&
                [0, 1, 2].map((k) => (
                  <rect key={`l${k}`} x={226} y={r.alt ? 19 : 28} width={18} height={12} rx={4} className="fill-success" opacity={r.alt ? 0 : 1}>
                    <animate attributeName="x" from="226" to="76" dur="2.4s" begin={`${k * 0.8 + 0.4}s`} repeatCount="indefinite" />
                    {r.alt && <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.5;0.55;0.95;1" dur="4.8s" repeatCount="indefinite" />}
                  </rect>
                ))}
            </svg>
            <p className="mt-1.5 text-center text-[14px] text-muted-foreground">{r.say}</p>
          </div>
        ))}
      </div>
    </FigFrame>
  );
}

const Bits = ({ s, sync }: { s: string; sync?: boolean }) =>
  s.split("").map((b, i) => (
    <span key={i} className={cn("grid h-7 min-w-0 flex-1 basis-5 place-items-center rounded-md font-mono text-[13px] font-bold text-background", sync ? "bg-accent" : "bg-foreground")}>
      {b}
    </span>
  ));

/** Asynchronous (start/stop bits around each character) and synchronous (blocks with sync bits). */
export function SyncAsync() {
  return (
    <FigFrame caption="অ্যাসিনক্রোনাস বনাম সিনক্রোনাস ট্রান্সমিশন" legend={[["bg-accent", "স্টার্ট (S), স্টপ (P) বা সিনক বিট"], ["bg-foreground", "ডেটা বিট"], ["bg-muted-foreground", "বিরতি"]]}>
      <div className={cn(box, "grid gap-3")}>
        <div className="rounded-2xl border border-border bg-card p-3">
          <p className="text-[15px] font-bold">অ্যাসিনক্রোনাস</p>
          <p className="text-[14px] text-muted-foreground">প্রতিটি অক্ষরের আগে-পরে স্টার্ট ও স্টপ বিট, মাঝে বিরতি</p>
          {["01000001", "01000010"].map((c, i) => (
            <div key={c}>
              {i > 0 && <span className="mx-auto my-2 block h-1.5 w-1/2 rounded-full bg-muted-foreground/60" />}
              <div className="mt-2 flex gap-0.5"><Bits s="S" sync /><Bits s={c} /><Bits s="P" sync /></div>
            </div>
          ))}
          <p className="mt-2.5 text-[14px] text-muted-foreground">উদাহরণ: কিবোর্ড থেকে কম্পিউটারে। খরচ কম, কিন্তু ধীর।</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3">
          <p className="text-[15px] font-bold">সিনক্রোনাস</p>
          <p className="text-[14px] text-muted-foreground">অনেক অক্ষর একটানা ব্লকে, শুরুতে সিনক বিট</p>
          <div className="mt-2 grid gap-0.5">
            <div className="flex gap-0.5"><Bits s="SY" sync /><Bits s="01000001" /></div>
            <div className="flex gap-0.5"><Bits s="0100001001" /></div>
            <div className="flex gap-0.5"><Bits s="0000110100" /></div>
          </div>
          <p className="mt-2.5 text-[14px] text-muted-foreground">উদাহরণ: কম্পিউটার থেকে কম্পিউটারে। দ্রুত, বিরতি নেই; তবে দুই পাশের ঘড়ি মিলতে হয়।</p>
        </div>
      </div>
    </FigFrame>
  );
}

/** An optical fibre: core, cladding, jacket, and light bouncing by total internal reflection. */
export function OpticalFiber() {
  const path = "M 16 92 L 78 58 L 140 92 L 202 58 L 264 92 L 324 58";
  return (
    <FigFrame caption="অপটিক্যাল ফাইবার: পূর্ণ অভ্যন্তরীণ প্রতিফলনে আলো এগোয়" legend={[["bg-warning", "আলোর রশ্মি"], ["bg-muted-foreground", "ক্ল্যাডিং"], ["bg-foreground", "জ্যাকেট"]]}>
      <div className={box}>
        <svg viewBox="0 0 340 150" className="h-auto w-full" role="img" aria-label="অপটিক্যাল ফাইবারের গঠন">
          <rect x={4} y={20} width={332} height={110} rx={26} className="fill-foreground" />
          <rect x={4} y={36} width={332} height={78} rx={18} className="fill-muted-foreground" />
          <rect x={4} y={54} width={332} height={42} rx={10} className="fill-background" />
          <path d={path} fill="none" className="stroke-warning" strokeWidth={3} strokeDasharray="10 8">
            <animate attributeName="stroke-dashoffset" from="72" to="0" dur="1.2s" repeatCount="indefinite" />
          </path>
          <circle r={5.5} className="fill-warning">
            <animateMotion dur="3s" repeatCount="indefinite" path={path} />
          </circle>
          <text x={170} y={31} textAnchor="middle" className="fill-background text-[12px] font-bold">জ্যাকেট</text>
          <text x={170} y={49.5} textAnchor="middle" className="fill-background text-[12px] font-bold">ক্ল্যাডিং</text>
          <text x={170} y={108.5} textAnchor="middle" className="fill-background text-[12px] font-bold">ক্ল্যাডিং</text>
          <text x={140} y={70} textAnchor="middle" className="fill-foreground text-[12px] font-bold">কোর</text>
        </svg>
        <ul className="mt-3 grid gap-1.5 text-[14.5px] leading-relaxed">
          <li><b>কোর:</b> কাচ বা প্লাস্টিক, প্রতিসরণাঙ্ক বেশি; এর ভেতর দিয়ে আলো চলে।</li>
          <li><b>ক্ল্যাডিং:</b> প্রতিসরণাঙ্ক কম, তাই আলো বাইরে না গিয়ে ভেতরে ফিরে আসে।</li>
          <li><b>জ্যাকেট:</b> বাইরের সুরক্ষা আবরণ।</li>
        </ul>
      </div>
    </FigFrame>
  );
}

/** How far each wireless technology reaches (rings, not to scale). */
export function WirelessRange() {
  const rings = [
    { r: 30, no: "১", name: "ব্লুটুথ", d: "প্রায় ১০ মিটার (WPAN)" },
    { r: 58, no: "২", name: "ওয়াই-ফাই", d: "প্রায় ১০০ মিটার (WLAN)" },
    { r: 86, no: "৩", name: "ওয়াইম্যাক্স", d: "কয়েক দশ কিলোমিটার (WMAN)" },
    { r: 114, no: "৪", name: "মোবাইল নেটওয়ার্ক", d: "টাওয়ারে টাওয়ারে দেশজুড়ে (WWAN)" },
  ];
  return (
    <FigFrame caption="তারবিহীন প্রযুক্তি কতদূর পৌঁছায় (মাপে নয়, ক্রমে আঁকা)">
      <div className="mx-auto grid max-w-2xl items-center gap-4 sm:grid-cols-2">
        <svg viewBox="0 0 250 250" className="mx-auto h-auto w-full max-w-[250px]" role="img" aria-label="ব্লুটুথ, ওয়াই-ফাই, ওয়াইম্যাক্স ও মোবাইল নেটওয়ার্কের পরিসর">
          {[...rings].reverse().map((g) => (
            <circle key={g.no} cx={125} cy={125} r={g.r} className="fill-foreground/[0.06] stroke-muted-foreground" strokeWidth={1.5}>
              <animate attributeName="r" values={`${g.r - 3};${g.r + 2};${g.r - 3}`} dur={`${2.5 + g.r / 40}s`} repeatCount="indefinite" />
            </circle>
          ))}
          <circle cx={125} cy={125} r={9} className="fill-accent" />
          {rings.map((g) => (
            <g key={g.no}>
              <circle cx={125} cy={125 - g.r} r={11} className="fill-foreground" />
              <text x={125} y={129.5 - g.r} textAnchor="middle" className="fill-background text-[13px] font-bold">{g.no}</text>
            </g>
          ))}
        </svg>
        <ol className="grid gap-2">
          {rings.map((g) => (
            <li key={g.no} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-sm font-bold text-background">{g.no}</span>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold leading-snug">{g.name}</span>
                <span className="block text-[13.5px] text-muted-foreground">{g.d}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </FigFrame>
  );
}
