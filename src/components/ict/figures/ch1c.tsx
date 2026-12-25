import { FigFrame } from "./frame";

/* Chapter 1 figures, part C: IoT and the lessons that still had no picture. Narrow 360-wide canvas. */
const svg = "mx-auto h-auto w-full max-w-lg";
const box = "fill-card stroke-border";
const t13 = "fill-foreground text-[13px] font-bold";
const t11 = "fill-muted-foreground text-[11px]";

function Node({ x, y, w, h = 48, title, sub, dark }: { x: number; y: number; w: number; h?: number; title: string; sub?: string; dark?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} className={dark ? "fill-foreground" : box} strokeWidth={1.5} />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 3 : h / 2 + 5)} textAnchor="middle" className={dark ? "fill-background text-[13px] font-bold" : t13}>
        {title}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" className={dark ? "fill-background/70 text-[11px]" : t11}>
          {sub}
        </text>
      )}
    </g>
  );
}

const Pulse = ({ d, dur = "1.6s", begin = "0s", cls = "fill-accent" }: { d: string; dur?: string; begin?: string; cls?: string }) => (
  <circle r={4} className={cls}>
    <animateMotion dur={dur} begin={begin} repeatCount="indefinite" path={d} />
  </circle>
);

/** IoT in four layers: things → connectivity → cloud → app and actuator, with the loop back. */
export function IotArch() {
  const rows = [
    { y: 16, t: "১. সেন্সর ও ডিভাইস", s: "তাপমাত্রা, আর্দ্রতা, গতি, GPS" },
    { y: 92, t: "২. সংযোগ", s: "ওয়াই-ফাই · ব্লুটুথ · 4G/5G · RFID" },
    { y: 168, t: "৩. ক্লাউড ও প্রক্রিয়াকরণ", s: "বিশ্লেষণ, নিয়ম, AI — সিদ্ধান্ত", dark: true },
    { y: 244, t: "৪. অ্যাপ ও অ্যাকচুয়েটর", s: "মোবাইলে খবর · পাম্প/সুইচ চালু" },
  ];
  return (
    <FigFrame caption="IoT-এর চার স্তর — ডেটা ওপর থেকে নিচে যায়, আর সিদ্ধান্ত ফিরে এসে যন্ত্রকে চালায়">
      <svg viewBox="0 0 360 310" className={svg} role="img" aria-label="IoT-এর গঠন">
        {rows.map((r, k) => (
          <g key={r.t}>
            <Node x={30} y={r.y} w={250} h={52} title={r.t} sub={r.s} dark={r.dark} />
            {k < 3 && (
              <>
                <path d={`M 155 ${r.y + 54} V ${r.y + 74}`} className="stroke-foreground" strokeWidth={2} />
                <Pulse d={`M 155 ${r.y + 54} V ${r.y + 74}`} dur="1s" begin={`-${k * 0.3}s`} />
              </>
            )}
          </g>
        ))}
        <path d="M 282 270 H 330 V 42 H 282" fill="none" className="stroke-success" strokeWidth={2} strokeDasharray="5 5">
          <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1s" repeatCount="indefinite" />
        </path>
      </svg>
    </FigFrame>
  );
}

/** Where IoT is used: five fields around one connected hub. */
export function IotUses() {
  const items = [
    { x: 20, y: 20, t: "স্মার্ট হোম", s: "বাতি, লক, গ্যাস" },
    { x: 240, y: 20, t: "কৃষি", s: "স্বয়ংক্রিয় সেচ" },
    { x: 20, y: 200, t: "চিকিৎসা", s: "স্মার্টওয়াচ" },
    { x: 240, y: 200, t: "স্মার্ট সিটি", s: "ট্রাফিক, মিটার" },
    { x: 130, y: 252, t: "কারখানা", s: "মেশিনের সেন্সর" },
  ];
  return (
    <FigFrame caption="IoT-এর ব্যবহার — সব যন্ত্র ইন্টারনেটে যুক্ত হয়ে নিজেরাই খবর আদান-প্রদান করে">
      <svg viewBox="0 0 360 310" className={svg} role="img" aria-label="IoT-এর ব্যবহারক্ষেত্র">
        {items.map((it, k) => {
          const cx = it.x + 50;
          const cy = it.y + 24;
          const d = `M 180 150 L ${cx} ${cy}`;
          return (
            <g key={it.t}>
              <path d={d} className="stroke-border" strokeWidth={1.5} strokeDasharray="4 4" />
              <Pulse d={d} dur="2s" begin={`-${k * 0.4}s`} cls="fill-success" />
              <Node x={it.x} y={it.y} w={100} title={it.t} sub={it.s} />
            </g>
          );
        })}
        <circle cx={180} cy={150} r={40} className="fill-foreground" />
        <text x={180} y={148} textAnchor="middle" className="fill-background text-[17px] font-bold">
          IoT
        </text>
        <text x={180} y={166} textAnchor="middle" className="fill-background/70 text-[11px]">
          ইন্টারনেট
        </text>
      </svg>
    </FigFrame>
  );
}

/** Research across borders: labs share data on one cloud and publish together. */
export function ResearchNetwork() {
  const labs = [
    { x: 20, y: 30, t: "ঢাকা" },
    { x: 250, y: 30, t: "টোকিও" },
    { x: 20, y: 200, t: "লন্ডন" },
    { x: 250, y: 200, t: "বোস্টন" },
  ];
  return (
    <FigFrame caption="ICT-তে গবেষণা — দূরের গবেষণাগার একই ক্লাউডে ডেটা ভাগ করে, একসঙ্গে বিশ্লেষণ করে ও প্রকাশ করে">
      <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="আন্তর্জাতিক গবেষণা নেটওয়ার্ক">
        {labs.map((l, k) => {
          const d = `M ${l.x + 45} ${l.y + 24} L 180 140`;
          return (
            <g key={l.t}>
              <path d={d} className="stroke-border" strokeWidth={1.5} />
              <Pulse d={d} dur="1.8s" begin={`-${k * 0.45}s`} />
              <Node x={l.x} y={l.y} w={90} title={l.t} sub="গবেষণাগার" />
            </g>
          );
        })}
        <Node x={115} y={112} w={130} h={56} title="অনলাইন ডেটাবেজ" sub="জার্নাল · ক্লাউড" dark />
        <text x={180} y={284} textAnchor="middle" className={t11}>
          ভিডিও কনফারেন্সে আলোচনা · একই ফাইলে একসঙ্গে লেখা · সিমুলেশন
        </text>
      </svg>
    </FigFrame>
  );
}

/** The office: a paper file's long walk against an e-file's few seconds. */
export function EOffice() {
  const paper = ["আবেদন", "রেজিস্টারে ওঠা", "টেবিল থেকে টেবিলে", "অনুমোদন"];
  const efile = ["অনলাইনে আবেদন", "ই-নথি তৈরি", "অনলাইনে অনুমোদন", "SMS-এ জানানো"];
  return (
    <FigFrame caption="প্রচলিত অফিস বনাম ই-অফিস — কাগজের ফাইল সপ্তাহ নেয়, ই-নথি কয়েক মিনিট; সব ধাপের হিসাবও থাকে">
      <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="প্রচলিত অফিস ও ই-অফিস">
        {[
          { x: 14, title: "প্রচলিত অফিস", steps: paper, dur: "6s", cls: "fill-muted-foreground", time: "কয়েক দিন–সপ্তাহ" },
          { x: 186, title: "ই-অফিস", steps: efile, dur: "2s", cls: "fill-success", time: "কয়েক মিনিট" },
        ].map((c) => (
          <g key={c.title}>
            <text x={c.x + 80} y={22} textAnchor="middle" className={t13}>
              {c.title}
            </text>
            <path d={`M ${c.x + 14} 52 V 238`} className="stroke-border" strokeWidth={3} />
            <g>
              <rect x={-8} y={-10} width={16} height={20} rx={2} className={c.cls} />
              <animateMotion dur={c.dur} repeatCount="indefinite" path={`M ${c.x + 14} 52 V 238`} />
            </g>
            {c.steps.map((s, k) => (
              <g key={s}>
                <rect x={c.x + 30} y={34 + k * 62} width={130} height={36} rx={10} className={box} strokeWidth={1.5} />
                <text x={c.x + 95} y={57 + k * 62} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
                  {s}
                </text>
              </g>
            ))}
            <text x={c.x + 80} y={282} textAnchor="middle" className={c.cls === "fill-success" ? "fill-success text-[13px] font-bold" : "fill-muted-foreground text-[13px] font-bold"}>
              {c.time}
            </text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** News then and now: one event reaching people by paper next day vs online in moments. */
export function NewsFlow() {
  const outs = ["অনলাইন পত্রিকা", "টিভি লাইভ", "সামাজিক মাধ্যম", "মোবাইল নোটিফিকেশন"];
  return (
    <FigFrame caption="ঘটনা থেকে পাঠক — অনলাইনে খবর কয়েক মুহূর্তে বহু মাধ্যমে পৌঁছায়; ছাপা পত্রিকা আসে পরের দিন">
      <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="সংবাদ প্রবাহ">
        <Node x={20} y={120} w={90} h={56} title="ঘটনা" sub="সাংবাদিক, ক্যামেরা" dark />
        <Node x={130} y={120} w={90} h={56} title="নিউজরুম" sub="সম্পাদনা" />
        <path d="M 112 148 H 128" className="stroke-foreground" strokeWidth={2} />
        {outs.map((o, k) => {
          const y = 24 + k * 66;
          const d = `M 222 148 L 244 ${y + 22}`;
          return (
            <g key={o}>
              <path d={d} className="stroke-border" strokeWidth={1.5} />
              <Pulse d={d} dur="0.9s" begin={`-${k * 0.2}s`} cls="fill-success" />
              <rect x={246} y={y} width={104} height={44} rx={12} className={box} strokeWidth={1.5} />
              <text x={298} y={y + 27} textAnchor="middle" className="fill-foreground text-[11px] font-bold">
                {o}
              </text>
            </g>
          );
        })}
        <text x={20} y={210} className={t11}>
          ছাপা পত্রিকা: ছাপা → বিলি → পরের দিন
        </text>
        <text x={20} y={228} className="fill-success text-[11px] font-bold">
          অনলাইন: কয়েক মুহূর্ত
        </text>
      </svg>
    </FigFrame>
  );
}

/** Streaming: a film is cut into small packets that play while the rest is still arriving. */
export function Streaming() {
  return (
    <FigFrame caption="স্ট্রিমিং — পুরো ফাইল নামানোর অপেক্ষা নেই; ছোট ছোট অংশ আসতে থাকে আর সঙ্গে সঙ্গে চলে">
      <svg viewBox="0 0 360 230" className={svg} role="img" aria-label="অনলাইন স্ট্রিমিং">
        <Node x={14} y={70} w={96} h={60} title="সার্ভার" sub="গান, ভিডিও, খেলা" dark />
        <rect x={250} y={50} width={96} height={100} rx={14} className="fill-foreground" />
        <rect x={258} y={60} width={80} height={60} rx={6} className="fill-background" />
        <path d="M 290 78 l 16 12 -16 12 z" className="fill-accent" />
        <rect x={258} y={128} width={80} height={6} rx={3} className="fill-muted" />
        <rect x={258} y={128} width={30} height={6} rx={3} className="fill-accent">
          <animate attributeName="width" values="10;80;10" dur="6s" repeatCount="indefinite" />
        </rect>
        <path d="M 112 100 H 248" className="stroke-border" strokeWidth={2} strokeDasharray="4 4" />
        {[0, 1, 2, 3].map((k) => (
          <g key={k}>
            <rect x={-9} y={-7} width={18} height={14} rx={3} className="fill-success" />
            <animateMotion dur="2s" begin={`-${k * 0.5}s`} repeatCount="indefinite" path="M 112 100 H 248" />
          </g>
        ))}
        <text x={180} y={184} textAnchor="middle" className={t13}>
          বাফার: সামনের কয়েক সেকেন্ড আগেভাগে জমা থাকে
        </text>
        <text x={180} y={206} textAnchor="middle" className={t11}>
          ইন্টারনেট ধীর হলে বাফার ফুরিয়ে ভিডিও থেমে যায়
        </text>
      </svg>
    </FigFrame>
  );
}

/** Cultural exchange: what flows both ways between countries, and what to keep. */
export function CultureExchange() {
  return (
    <FigFrame caption="সাংস্কৃতিক বিনিময় — ইন্টারনেটে সংস্কৃতি দুই দিকেই যায়; নিজের ঐতিহ্য তুলে ধরার সুযোগ, আবার অন্ধ অনুকরণের ঝুঁকি">
      <svg viewBox="0 0 360 260" className={svg} role="img" aria-label="সাংস্কৃতিক বিনিময়">
        <circle cx={70} cy={110} r={52} className="fill-success/15 stroke-success" strokeWidth={2} />
        <text x={70} y={106} textAnchor="middle" className={t13}>
          বাংলাদেশ
        </text>
        <text x={70} y={124} textAnchor="middle" className={t11}>
          পহেলা বৈশাখ, জামদানি
        </text>
        <circle cx={290} cy={110} r={52} className="fill-accent/10 stroke-accent" strokeWidth={2} />
        <text x={290} y={106} textAnchor="middle" className={t13}>
          বিশ্ব
        </text>
        <text x={290} y={124} textAnchor="middle" className={t11}>
          ভিন্ন ভাষা, উৎসব
        </text>
        <path d="M 124 92 C 170 60, 190 60, 236 92" fill="none" className="stroke-success" strokeWidth={2} />
        <path d="M 236 128 C 190 160, 170 160, 124 128" fill="none" className="stroke-accent" strokeWidth={2} />
        <Pulse d="M 124 92 C 170 60, 190 60, 236 92" dur="2.2s" cls="fill-success" />
        <Pulse d="M 236 128 C 190 160, 170 160, 124 128" dur="2.2s" begin="-1.1s" />
        <text x={180} y={58} textAnchor="middle" className="fill-success text-[11px] font-bold">
          আমাদের সংস্কৃতি বিশ্বে
        </text>
        <text x={180} y={176} textAnchor="middle" className="fill-accent text-[11px] font-bold">
          বিশ্বের সংস্কৃতি আমাদের কাছে
        </text>
        <rect x={20} y={200} width={320} height={46} rx={12} className={box} strokeWidth={1.5} />
        <text x={180} y={220} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
          ভালোটা নেওয়া, নিজেরটা ধরে রাখা
        </text>
        <text x={180} y={237} textAnchor="middle" className={t11}>
          অন্ধ অনুকরণে নিজস্ব সংস্কৃতি হারানোর ঝুঁকি
        </text>
      </svg>
    </FigFrame>
  );
}

/** Defence: satellites, radar, drones and units joined in one command network. */
export function DefenceNetwork() {
  const nodes = [
    { x: 20, y: 20, t: "উপগ্রহ", s: "নজরদারি, GPS" },
    { x: 240, y: 20, t: "রাডার", s: "আকাশ ও সমুদ্র" },
    { x: 20, y: 210, t: "ড্রোন", s: "সীমান্ত টহল" },
    { x: 240, y: 210, t: "সৈন্যদল", s: "নিরাপদ রেডিও" },
  ];
  return (
    <FigFrame caption="প্রতিরক্ষায় ICT — সব উৎসের তথ্য এক কমান্ড সেন্টারে মেলে; সিদ্ধান্ত নিরাপদ (এনক্রিপ্টেড) নেটওয়ার্কে যায়">
      <svg viewBox="0 0 360 280" className={svg} role="img" aria-label="প্রতিরক্ষা যোগাযোগ নেটওয়ার্ক">
        {nodes.map((n, k) => {
          const d = `M ${n.x + 50} ${n.y + 24} L 180 140`;
          return (
            <g key={n.t}>
              <path d={d} className="stroke-border" strokeWidth={1.5} strokeDasharray="4 4" />
              <Pulse d={d} dur="1.6s" begin={`-${k * 0.4}s`} />
              <Node x={n.x} y={n.y} w={100} title={n.t} sub={n.s} />
            </g>
          );
        })}
        <Node x={110} y={110} w={140} h={60} title="কমান্ড সেন্টার" sub="মানচিত্র, সিমুলেশন" dark />
      </svg>
    </FigFrame>
  );
}

/** Nanotechnology's two roads: carve down from big, or build up from atoms. */
export function NanoApproach() {
  return (
    <FigFrame caption="ন্যানোপ্রযুক্তির দুই পদ্ধতি — বড় থেকে কেটে ছোট (টপ-ডাউন), অণু-পরমাণু জুড়ে বড় (বটম-আপ)">
      <svg viewBox="0 0 360 270" className={svg} role="img" aria-label="টপ-ডাউন ও বটম-আপ">
        <text x={90} y={22} textAnchor="middle" className={t13}>
          টপ-ডাউন
        </text>
        <rect x={40} y={36} width={100} height={60} rx={8} className="fill-muted-foreground/40" />
        <path d="M 90 102 V 128" className="stroke-foreground" strokeWidth={2} />
        <rect x={60} y={134} width={60} height={36} rx={6} className="fill-muted-foreground/60" />
        <path d="M 90 176 V 200" className="stroke-foreground" strokeWidth={2} />
        <rect x={78} y={206} width={24} height={16} rx={4} className="fill-foreground">
          <animate attributeName="opacity" values="1;0.5;1" dur="2s" repeatCount="indefinite" />
        </rect>
        <text x={90} y={250} textAnchor="middle" className={t11}>
          খোদাই করে ছোট (চিপ তৈরি)
        </text>
        <text x={270} y={22} textAnchor="middle" className={t13}>
          বটম-আপ
        </text>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <circle key={k} cx={248 + (k % 3) * 22} cy={210 - Math.floor(k / 3) * 22} r={8} className="fill-accent/70">
            <animate attributeName="opacity" values="0.4;1;0.4" dur="2s" begin={`-${k * 0.3}s`} repeatCount="indefinite" />
          </circle>
        ))}
        <path d="M 270 180 V 150" className="stroke-foreground" strokeWidth={2} />
        <path d="M 236 70 l 34 -24 34 24 -34 24 z" className="fill-success/30 stroke-success" strokeWidth={2} />
        <path d="M 270 142 V 98" className="stroke-foreground" strokeWidth={2} />
        <text x={270} y={250} textAnchor="middle" className={t11}>
          পরমাণু জুড়ে গঠন (কার্বন ন্যানোটিউব)
        </text>
        <line x1={180} y1={30} x2={180} y2={240} className="stroke-border" strokeDasharray="4 4" />
      </svg>
    </FigFrame>
  );
}

/** Machine learning: examples in, a model out, predictions checked and fed back. */
export function MlLoop() {
  return (
    <FigFrame caption="মেশিন লার্নিং — অনেক উদাহরণ দেখে যন্ত্র নিজেই নিয়ম খুঁজে নেয়; ভুল থেকে শিখে আরও নির্ভুল হয়">
      <svg viewBox="0 0 360 280" className={svg} role="img" aria-label="মেশিন লার্নিংয়ের চক্র">
        <Node x={20} y={20} w={140} h={56} title="উদাহরণ ডেটা" sub="হাজার হাজার ছবি" />
        <Node x={200} y={20} w={140} h={56} title="প্রশিক্ষণ" sub="নিয়ম খোঁজা" dark />
        <Node x={200} y={196} w={140} h={56} title="মডেল" sub="নতুন ছবি চেনে" />
        <Node x={20} y={196} w={140} h={56} title="ফল যাচাই" sub="ঠিক না ভুল" />
        {[
          "M 162 48 H 198",
          "M 270 78 V 194",
          "M 198 224 H 162",
          "M 90 194 V 78",
        ].map((d, k) => (
          <g key={d}>
            <path d={d} className="stroke-foreground" strokeWidth={2} />
            <Pulse d={d} dur="1.2s" begin={`-${k * 0.3}s`} />
          </g>
        ))}
        <text x={180} y={142} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
          ভুল থেকে আবার শেখা
        </text>
      </svg>
    </FigFrame>
  );
}

/** ICT and the economy: how it feeds jobs, trade, services and export earnings. */
export function IctEconomy() {
  const items = ["নতুন কর্মসংস্থান", "ই-কমার্স ও ব্যবসা", "সফটওয়্যার ও সেবা রপ্তানি", "ফ্রিল্যান্সিং আয়", "মোবাইল ব্যাংকিং", "কম খরচে সরকারি সেবা"];
  return (
    <FigFrame caption="অর্থনীতিতে ICT — উৎপাদন বাড়ে, খরচ কমে, বৈদেশিক মুদ্রা আসে; ফলে জাতীয় আয় (GDP) বাড়ে">
      <svg viewBox="0 0 360 330" className={svg} role="img" aria-label="অর্থনীতিতে ICT-এর অবদান">
        <Node x={120} y={14} w={120} h={46} title="ICT" dark />
        {items.map((it, k) => {
          const x = 14 + (k % 2) * 172;
          const y = 90 + Math.floor(k / 2) * 62;
          const d = `M 180 62 L ${x + 80} ${y}`;
          return (
            <g key={it}>
              <path d={d} className="stroke-border" strokeWidth={1.2} />
              <Pulse d={d} dur="1.8s" begin={`-${k * 0.3}s`} cls="fill-success" />
              <rect x={x} y={y} width={160} height={42} rx={12} className={box} strokeWidth={1.5} />
              <text x={x + 80} y={y + 26} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
                {it}
              </text>
            </g>
          );
        })}
        <rect x={60} y={282} width={240} height={36} rx={12} className="fill-success/20 stroke-success" strokeWidth={1.5} />
        <text x={180} y={305} textAnchor="middle" className="fill-foreground text-[13px] font-bold">
          জাতীয় আয় ↑ · দারিদ্র্য ↓
        </text>
      </svg>
    </FigFrame>
  );
}

/** Ethics in four plain rules a student can remember. */
export function EthicsRules() {
  const rules = [
    { t: "অন্যের ক্ষতি নয়", s: "ভাইরাস, হ্যাকিং, গুজব নয়" },
    { t: "অন্যের তথ্যে উঁকি নয়", s: "অনুমতি ছাড়া ফাইল খোলা নয়" },
    { t: "চুরি নয়", s: "পাইরেটেড সফটওয়্যার, নকল লেখা নয়" },
    { t: "দায়িত্বশীল হওয়া", s: "সত্য যাচাই, শালীন ভাষা" },
  ];
  return (
    <FigFrame caption="ICT ব্যবহারের নৈতিকতা — চারটি সহজ নিয়মে মনে রাখো">
      <svg viewBox="0 0 360 300" className={svg} role="img" aria-label="নৈতিকতার নিয়ম">
        {rules.map((r, k) => {
          const x = 14 + (k % 2) * 172;
          const y = 14 + Math.floor(k / 2) * 140;
          return (
            <g key={r.t}>
              <rect x={x} y={y} width={160} height={126} rx={16} className={box} strokeWidth={1.5} />
              <circle cx={x + 80} cy={y + 38} r={22} className={k === 3 ? "fill-success/25" : "fill-danger/15"} />
              <text x={x + 80} y={y + 45} textAnchor="middle" className={k === 3 ? "fill-success text-[20px] font-bold" : "fill-danger text-[20px] font-bold"}>
                {k === 3 ? "✓" : "✗"}
              </text>
              <text x={x + 80} y={y + 84} textAnchor="middle" className={t13}>
                {r.t}
              </text>
              <text x={x + 80} y={y + 104} textAnchor="middle" className="fill-muted-foreground text-[10.5px]">
                {r.s}
              </text>
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}
