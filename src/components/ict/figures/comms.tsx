import { Device, FigFrame } from "./frame";

/** Simplex, half duplex and full duplex: who may send, and when (moving packets). */
export function TransmissionModes() {
  const rows = [
    { name: "সিমপ্লেক্স", ex: "রেডিও, টিভি, কিবোর্ড", dirs: ["→"] },
    { name: "হাফ ডুপ্লেক্স", ex: "ওয়াকিটকি", dirs: ["→", "←"], alt: true },
    { name: "ফুল ডুপ্লেক্স", ex: "মোবাইল ফোন", dirs: ["→", "←"] },
  ];
  return (
    <FigFrame caption="ডেটা প্রবাহের দিক: সিমপ্লেক্স, হাফ ডুপ্লেক্স ও ফুল ডুপ্লেক্স" legend={[["bg-foreground", "ডান দিকে যাচ্ছে"], ["bg-success", "বাঁ দিকে যাচ্ছে"]]}>
      <svg viewBox="0 0 640 300" className="h-auto w-full min-w-[600px]" role="img" aria-label="সিমপ্লেক্স, হাফ ডুপ্লেক্স ও ফুল ডুপ্লেক্স">
        {rows.map((r, i) => {
          const y = 18 + i * 96;
          return (
            <g key={r.name}>
              <text x={8} y={y + 22} className="fill-foreground text-[14px] font-bold">{r.name}</text>
              <text x={8} y={y + 40} className="fill-muted-foreground text-[11px]">{r.ex}</text>
              <Device x={150} y={y} label="প্রেরক" />
              <Device x={520} y={y} w={110} label={i === 0 ? "শুধু গ্রাহক" : "প্রেরক/গ্রাহক"} />
              <line x1={250} y1={y + 28} x2={510} y2={y + 28} className="stroke-border" strokeWidth={6} strokeLinecap="round" />
              {/* Packets moving right. */}
              {[0, 1, 2].map((k) => (
                <rect key={`r${k}`} x={252} y={y + 21} width={22} height={14} rx={4} className="fill-foreground">
                  <animate attributeName="x" from="252" to="486" dur="2.4s" begin={`${k * 0.8}s`} repeatCount="indefinite" />
                  {r.alt && <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.45;0.5;0.95;1" dur="4.8s" repeatCount="indefinite" />}
                </rect>
              ))}
              {r.dirs.length > 1 &&
                [0, 1, 2].map((k) => (
                  <rect key={`l${k}`} x={486} y={y + 21} width={22} height={14} rx={4} className="fill-success" opacity={r.alt ? 0 : 1}>
                    <animate attributeName="x" from="486" to="252" dur="2.4s" begin={`${k * 0.8 + 0.4}s`} repeatCount="indefinite" />
                    {r.alt && <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.5;0.55;0.95;1" dur="4.8s" repeatCount="indefinite" />}
                  </rect>
                ))}
              <text x={380} y={y + 64} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                {i === 0 ? "এক দিকেই, সবসময়" : i === 1 ? "দুই দিকেই, তবে একবারে এক দিকে" : "দুই দিকেই, একই সঙ্গে"}
              </text>
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** Asynchronous (start/stop bits around each character) and synchronous (blocks with sync bits). */
export function SyncAsync() {
  const bits = (x: number, y: number, s: string, cls: string) =>
    s.split("").map((b, i) => (
      <g key={`${x}-${i}`}>
        <rect x={x + i * 20} y={y} width={18} height={26} rx={4} className={cls} />
        <text x={x + i * 20 + 9} y={y + 18} textAnchor="middle" className="fill-background text-[12px] font-bold">{b}</text>
      </g>
    ));
  return (
    <FigFrame caption="অ্যাসিনক্রোনাস বনাম সিনক্রোনাস ট্রান্সমিশন" legend={[["bg-accent", "স্টার্ট/স্টপ বা সিনক বিট"], ["bg-foreground", "ডেটা বিট"], ["bg-muted-foreground", "বিরতি (idle)"]]}>
      <svg viewBox="0 0 640 230" className="h-auto w-full min-w-[600px]" role="img" aria-label="অ্যাসিনক্রোনাস বনাম সিনক্রোনাস">
        <text x={4} y={20} className="fill-foreground text-[14px] font-bold">অ্যাসিনক্রোনাস — প্রতিটি অক্ষরের আগে-পরে স্টার্ট ও স্টপ বিট, মাঝে বিরতি</text>
        {bits(4, 34, "S", "fill-accent")}
        {bits(24, 34, "01000001", "fill-foreground")}
        {bits(184, 34, "P", "fill-accent")}
        <rect x={208} y={44} width={60} height={6} rx={3} className="fill-muted-foreground" />
        {bits(272, 34, "S", "fill-accent")}
        {bits(292, 34, "01000010", "fill-foreground")}
        {bits(452, 34, "P", "fill-accent")}
        <text x={4} y={84} className="fill-muted-foreground text-[11px]">উদাহরণ: কিবোর্ড থেকে কম্পিউটারে — কম খরচ, ধীর, বিরতিতে সময় নষ্ট</text>
        <text x={4} y={130} className="fill-foreground text-[14px] font-bold">সিনক্রোনাস — অনেক অক্ষর একটানা ব্লকে, শুরুতে সিনক বিট</text>
        {bits(4, 144, "SY", "fill-accent")}
        {bits(44, 144, "0100000101000010010000", "fill-foreground")}
        <text x={4} y={194} className="fill-muted-foreground text-[11px]">উদাহরণ: কম্পিউটার থেকে কম্পিউটারে — দ্রুত, বিরতি নেই, তবে প্রেরক-গ্রাহকের ঘড়ি মিলতে হয়</text>
      </svg>
    </FigFrame>
  );
}

/** An optical fibre: core, cladding, jacket, and light bouncing by total internal reflection. */
export function OpticalFiber() {
  const path = "M 40 118 L 150 74 L 260 118 L 370 74 L 480 118 L 590 74";
  return (
    <FigFrame caption="অপটিক্যাল ফাইবার: কোর, ক্ল্যাডিং ও জ্যাকেট — পূর্ণ অভ্যন্তরীণ প্রতিফলনে আলো এগোয়" legend={[["bg-warning", "আলোর রশ্মি"], ["bg-muted", "ক্ল্যাডিং (কম প্রতিসরণাঙ্ক)"], ["bg-foreground", "জ্যাকেট"]]}>
      <svg viewBox="0 0 640 210" className="h-auto w-full min-w-[600px]" role="img" aria-label="অপটিক্যাল ফাইবারের গঠন">
        <rect x={20} y={40} width={600} height={112} rx={56} className="fill-foreground" />
        <rect x={20} y={54} width={600} height={84} rx={42} className="fill-muted" />
        <rect x={20} y={70} width={600} height={52} rx={26} className="fill-background" />
        <path d={path} fill="none" className="stroke-warning" strokeWidth={3} strokeDasharray="10 8">
          <animate attributeName="stroke-dashoffset" from="72" to="0" dur="1.2s" repeatCount="indefinite" />
        </path>
        <circle r={6} className="fill-warning">
          <animateMotion dur="3s" repeatCount="indefinite" path={path} />
        </circle>
        <text x={320} y={100} textAnchor="middle" className="fill-foreground text-[12px] font-bold">কোর — কাচ/প্লাস্টিক, বেশি প্রতিসরণাঙ্ক</text>
        <text x={40} y={30} className="fill-muted-foreground text-[11px]">জ্যাকেট: সুরক্ষা আবরণ</text>
        <text x={40} y={178} className="fill-muted-foreground text-[11px]">ক্ল্যাডিং কোরের চেয়ে কম প্রতিসরণাঙ্কের, তাই আলো বাইরে না গিয়ে ভেতরে ফিরে আসে</text>
        <text x={40} y={198} className="fill-muted-foreground text-[11px]">সুবিধা: খুব বেশি ব্যান্ডউইথ, বিদ্যুৎচৌম্বক বাধা নেই, দূরে পাঠালেও সংকেত কম দুর্বল হয়</text>
      </svg>
    </FigFrame>
  );
}

/** How far each wireless technology reaches (log-ish rings). */
export function WirelessRange() {
  const rings = [
    { r: 34, name: "ব্লুটুথ", d: "~১০ মিটার (PAN)" },
    { r: 70, name: "Wi-Fi", d: "~১০০ মিটার (LAN)" },
    { r: 108, name: "WiMAX", d: "~৫০ কিমি (MAN)" },
    { r: 146, name: "মোবাইল নেটওয়ার্ক", d: "সেল টাওয়ারে দেশজুড়ে (WAN)" },
  ];
  return (
    <FigFrame caption="তারবিহীন প্রযুক্তি কতদূর পৌঁছায়">
      <svg viewBox="0 0 640 320" className="h-auto w-full min-w-[600px]" role="img" aria-label="ব্লুটুথ, ওয়াইফাই, ওয়াইম্যাক্স ও মোবাইল নেটওয়ার্কের পরিসর">
        {rings.map((g, i) => (
          <circle key={g.name} cx={170} cy={160} r={g.r} fill="none" className={i === 3 ? "stroke-foreground" : "stroke-muted-foreground"} strokeWidth={i === 3 ? 2 : 1.5} strokeDasharray={i === 3 ? "" : "5 5"}>
            <animate attributeName="r" values={`${g.r - 4};${g.r + 2};${g.r - 4}`} dur={`${3 + i}s`} repeatCount="indefinite" />
          </circle>
        ))}
        <circle cx={170} cy={160} r={12} className="fill-foreground" />
        <text x={170} y={164} textAnchor="middle" className="fill-background text-[10px] font-bold">AP</text>
        {rings.map((g, i) => (
          <g key={g.name}>
            <line x1={170 + g.r * 0.7} y1={160 - g.r * 0.7} x2={360} y2={50 + i * 66} className="stroke-border" strokeWidth={1} />
            <circle cx={170 + g.r * 0.7} cy={160 - g.r * 0.7} r={3.5} className="fill-foreground" />
            <rect x={360} y={30 + i * 66} width={262} height={44} rx={10} className="fill-card stroke-border" strokeWidth={1} />
            <text x={374} y={49 + i * 66} className="fill-foreground text-[13px] font-bold">{g.name}</text>
            <text x={374} y={65 + i * 66} className="fill-muted-foreground text-[11px]">{g.d}</text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}
