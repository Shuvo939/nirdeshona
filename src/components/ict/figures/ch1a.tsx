import { FigFrame } from "./frame";

/*
 * Chapter 1 figures, part A. Drawn on a narrow 360-wide canvas so the words stay readable on phones;
 * on wide screens they sit centred at a comfortable size.
 */
const svg = "mx-auto h-auto w-full max-w-lg";

/** ICT: five components around one hub, data pulsing between them. */
export function IctComponents() {
  const items = [
    { a: -90, t: "হার্ডওয়্যার", s: "কম্পিউটার, মোবাইল" },
    { a: -18, t: "সফটওয়্যার", s: "OS, অ্যাপ" },
    { a: 54, t: "নেটওয়ার্ক", s: "ইন্টারনেট, স্যাটেলাইট" },
    { a: 126, t: "ডেটা/তথ্য", s: "লেখা, ছবি, ভিডিও" },
    { a: 198, t: "মানুষ", s: "দক্ষ ব্যবহারকারী" },
  ];
  const cx = 180;
  const cy = 170;
  const R = 118;
  return (
    <FigFrame caption="তথ্য ও যোগাযোগ প্রযুক্তির উপাদান — একটি না থাকলে পুরো ব্যবস্থা অচল">
      <svg
        viewBox="0 0 360 340"
        className={svg}
        role="img"
        aria-label="ICT-এর উপাদান"
      >
        {items.map((it) => {
          const x = cx + R * Math.cos((it.a * Math.PI) / 180);
          const y = cy + R * Math.sin((it.a * Math.PI) / 180);
          return (
            <g key={it.t}>
              <line
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                className="stroke-border"
                strokeWidth={2}
              />
              <circle r={4} className="fill-accent">
                <animateMotion
                  dur="2.4s"
                  begin={`-${(it.a + 90) / 120}s`}
                  repeatCount="indefinite"
                  path={`M ${cx} ${cy} L ${x} ${y}`}
                />
              </circle>
              <rect
                x={x - 58}
                y={y - 24}
                width={116}
                height={48}
                rx={14}
                className="fill-card stroke-border"
                strokeWidth={1.5}
              />
              <text
                x={x}
                y={y - 3}
                textAnchor="middle"
                className="fill-foreground text-[13px] font-bold"
              >
                {it.t}
              </text>
              <text
                x={x}
                y={y + 14}
                textAnchor="middle"
                className="fill-muted-foreground text-[11px]"
              >
                {it.s}
              </text>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={38} className="fill-foreground" />
        <text
          x={cx}
          y={cy - 2}
          textAnchor="middle"
          className="fill-background text-[18px] font-bold"
        >
          ICT
        </text>
        <text
          x={cx}
          y={cy + 15}
          textAnchor="middle"
          className="fill-background/70 text-[11px]"
        >
          IT + CT
        </text>
      </svg>
    </FigFrame>
  );
}

/** The global village stands on five pillars; connectivity is the backbone. */
export function GvElements() {
  const cols = [
    "হার্ডওয়্যার",
    "সফটওয়্যার",
    "কানেক্টিভিটি",
    "ডেটা",
    "মানুষের সক্ষমতা",
  ];
  return (
    <FigFrame caption="বিশ্বগ্রামের পাঁচ স্তম্ভ — মাঝের কানেক্টিভিটিই মেরুদণ্ড, যা সবাইকে জোড়া দেয়">
      <svg
        viewBox="0 0 360 300"
        className={svg}
        role="img"
        aria-label="বিশ্বগ্রামের উপাদান"
      >
        <path d="M 20 70 L 180 18 L 340 70 Z" className="fill-foreground" />
        <text
          x={180}
          y={58}
          textAnchor="middle"
          className="fill-background text-[16px] font-bold"
        >
          বিশ্বগ্রাম
        </text>
        {cols.map((c, i) => {
          const x = 30 + i * 62;
          const mid = i === 2;
          return (
            <g key={c}>
              <rect
                x={x}
                y={78}
                width={52}
                height={170}
                rx={8}
                className={
                  mid
                    ? "fill-accent/20 stroke-accent"
                    : "fill-card stroke-border"
                }
                strokeWidth={mid ? 2.5 : 1.5}
              />
              <text
                transform={`translate(${x + 31} 163) rotate(-90)`}
                textAnchor="middle"
                className={
                  mid
                    ? "fill-foreground text-[14px] font-bold"
                    : "fill-foreground text-[13px] font-bold"
                }
              >
                {c}
              </text>
            </g>
          );
        })}
        <path
          d="M 30 165 H 330"
          className="stroke-accent"
          strokeWidth={2}
          strokeDasharray="5 5"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="20"
            to="0"
            dur="1s"
            repeatCount="indefinite"
          />
        </path>
        <rect
          x={20}
          y={252}
          width={320}
          height={18}
          rx={6}
          className="fill-muted stroke-border"
        />
        <text
          x={180}
          y={290}
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          দাগটি দেখাচ্ছে: কানেক্টিভিটি সব উপাদানকে এক সুতোয় গাঁথে
        </text>
      </svg>
    </FigFrame>
  );
}

/** A letter takes days; an e-mail takes seconds. */
export function CommThenNow() {
  return (
    <FigFrame caption="আগে ও এখন — একই বার্তা ডাকে কয়েক দিন, ই-মেইলে কয়েক সেকেন্ড">
      <svg
        viewBox="0 0 360 260"
        className={svg}
        role="img"
        aria-label="চিঠি বনাম ই-মেইল"
      >
        {[
          {
            y: 30,
            t: "চিঠি (ডাক বিভাগ)",
            d: "৩–১০ দিন",
            dur: "7s",
            cls: "fill-muted-foreground",
            stops: ["পোস্ট অফিস", "বিমান", "বিলি"],
          },
          {
            y: 150,
            t: "ই-মেইল (ইন্টারনেট)",
            d: "কয়েক সেকেন্ড",
            dur: "1.2s",
            cls: "fill-success",
            stops: [] as string[],
          },
        ].map((r) => (
          <g key={r.t}>
            <text
              x={20}
              y={r.y}
              className="fill-foreground text-[13px] font-bold"
            >
              {r.t}
            </text>
            <text
              x={340}
              y={r.y}
              textAnchor="end"
              className="fill-muted-foreground text-[12px] font-bold"
            >
              {r.d}
            </text>
            <circle
              cx={36}
              cy={r.y + 46}
              r={16}
              className="fill-card stroke-border"
              strokeWidth={1.5}
            />
            <text
              x={36}
              y={r.y + 50}
              textAnchor="middle"
              className="fill-foreground text-[11px] font-bold"
            >
              ঢাকা
            </text>
            <circle
              cx={324}
              cy={r.y + 46}
              r={16}
              className="fill-card stroke-border"
              strokeWidth={1.5}
            />
            <text
              x={324}
              y={r.y + 50}
              textAnchor="middle"
              className="fill-foreground text-[11px] font-bold"
            >
              লন্ডন
            </text>
            <line
              x1={54}
              y1={r.y + 46}
              x2={306}
              y2={r.y + 46}
              className="stroke-border"
              strokeWidth={2}
              strokeDasharray="4 4"
            />
            {r.stops.map((s, k) => (
              <g key={s}>
                <circle
                  cx={110 + k * 70}
                  cy={r.y + 46}
                  r={4}
                  className="fill-muted-foreground"
                />
                <text
                  x={110 + k * 70}
                  y={r.y + 72}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[11px]"
                >
                  {s}
                </text>
              </g>
            ))}
            <g>
              <rect
                x={-12}
                y={-8}
                width={24}
                height={16}
                rx={2}
                className={r.cls}
              />
              <path
                d="M -12 -8 L 0 2 L 12 -8"
                fill="none"
                className="stroke-background"
                strokeWidth={1.5}
              />
              <animateMotion
                dur={r.dur}
                repeatCount="indefinite"
                path={`M 54 ${r.y + 46} L 306 ${r.y + 46}`}
              />
            </g>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** One job, two names: the company outsources, the freelancer freelances. */
export function OutsourceFreelance() {
  const top = "M 92 92 C 150 40, 210 40, 268 92";
  const bottom = "M 268 132 C 210 186, 150 186, 92 132";
  return (
    <FigFrame caption="একই কাজ, দুই দিক থেকে দুই নাম — প্রতিষ্ঠানের দিকে আউটসোর্সিং, কর্মীর দিকে ফ্রিল্যান্সিং">
      <svg
        viewBox="0 0 360 250"
        className={svg}
        role="img"
        aria-label="আউটসোর্সিং ও ফ্রিল্যান্সিং"
      >
        <path
          d={top}
          fill="none"
          className="stroke-foreground/40"
          strokeWidth={1.5}
          strokeDasharray="6 5"
        />
        <path
          d={bottom}
          fill="none"
          className="stroke-foreground/40"
          strokeWidth={1.5}
          strokeDasharray="6 5"
        />
        <g>
          <rect
            x={-14}
            y={-10}
            width={28}
            height={20}
            rx={4}
            className="fill-accent"
          />
          <animateMotion dur="3s" repeatCount="indefinite" path={top} />
        </g>
        <g>
          <circle r={10} className="fill-success" />
          <text
            y={4}
            textAnchor="middle"
            className="fill-background text-[11px] font-bold"
          >
            $
          </text>
          <animateMotion
            dur="3s"
            begin="-1.5s"
            repeatCount="indefinite"
            path={bottom}
          />
        </g>
        <text
          x={180}
          y={34}
          textAnchor="middle"
          className="fill-foreground text-[12px] font-bold"
        >
          কাজ পাঠায় → আউটসোর্সিং
        </text>
        <text
          x={180}
          y={206}
          textAnchor="middle"
          className="fill-foreground text-[12px] font-bold"
        >
          কাজ করে আয় → ফ্রিল্যান্সিং
        </text>
        {[
          { x: 18, t: "বিদেশি প্রতিষ্ঠান", s: "কাজ দরকার", dark: true },
          { x: 268, t: "ফ্রিল্যান্সার", s: "বাংলাদেশে ঘরে বসে", dark: false },
        ].map((p) => (
          <g key={p.t}>
            <rect
              x={p.x}
              y={78}
              width={74}
              height={68}
              rx={14}
              className={p.dark ? "fill-foreground" : "fill-card stroke-border"}
              strokeWidth={1.5}
            />
            <text
              x={p.x + 37}
              y={108}
              textAnchor="middle"
              className={
                p.dark
                  ? "fill-background text-[11px] font-bold"
                  : "fill-foreground text-[11px] font-bold"
              }
            >
              {p.t}
            </text>
            <text
              x={p.x + 37}
              y={126}
              textAnchor="middle"
              className={
                p.dark
                  ? "fill-background/70 text-[10px]"
                  : "fill-muted-foreground text-[10px]"
              }
            >
              {p.s}
            </text>
          </g>
        ))}
        <circle cx={180} cy={112} r={22} className="fill-muted stroke-border" />
        <text
          x={180}
          y={116}
          textAnchor="middle"
          className="fill-foreground text-[11px] font-bold"
        >
          ইন্টারনেট
        </text>
        <text
          x={180}
          y={238}
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          মাঝে অনলাইন মার্কেটপ্লেস: কাজ খোঁজা, চুক্তি, পেমেন্ট
        </text>
      </svg>
    </FigFrame>
  );
}

/** E-learning: one teacher's lesson reaches many learners on many devices. */
export function ELearning() {
  const learners = [
    { x: 40, t: "মোবাইল" },
    { x: 130, t: "ল্যাপটপ" },
    { x: 220, t: "টেলিভিশন" },
    { x: 310, t: "ডিজিটাল ক্লাস" },
  ];
  return (
    <FigFrame caption="ই-লার্নিং ও দূরশিক্ষণ — শিক্ষকের একটি পাঠ সার্ভার থেকে বহু শিক্ষার্থীর কাছে, যেকোনো সময়">
      <svg
        viewBox="0 0 360 260"
        className={svg}
        role="img"
        aria-label="ই-লার্নিং"
      >
        <rect
          x={130}
          y={14}
          width={100}
          height={46}
          rx={12}
          className="fill-card stroke-border"
          strokeWidth={1.5}
        />
        <text
          x={180}
          y={42}
          textAnchor="middle"
          className="fill-foreground text-[13px] font-bold"
        >
          শিক্ষক
        </text>
        <path
          d="M 180 62 L 180 92"
          className="stroke-foreground"
          strokeWidth={2}
        />
        <rect
          x={120}
          y={94}
          width={120}
          height={50}
          rx={12}
          className="fill-foreground"
        />
        <text
          x={180}
          y={118}
          textAnchor="middle"
          className="fill-background text-[13px] font-bold"
        >
          সার্ভার / ক্লাউড
        </text>
        <text
          x={180}
          y={134}
          textAnchor="middle"
          className="fill-background/70 text-[11px]"
        >
          লেকচার, নোট, পরীক্ষা
        </text>
        {learners.map((l, i) => {
          const d = `M 180 146 L ${l.x} 196`;
          return (
            <g key={l.t}>
              <path d={d} className="stroke-border" strokeWidth={1.5} />
              <circle r={4} className="fill-success">
                <animateMotion
                  dur="1.8s"
                  begin={`-${i * 0.45}s`}
                  repeatCount="indefinite"
                  path={d}
                />
              </circle>
              <rect
                x={l.x - 38}
                y={198}
                width={76}
                height={40}
                rx={10}
                className="fill-card stroke-border"
                strokeWidth={1.5}
              />
              <text
                x={l.x}
                y={222}
                textAnchor="middle"
                className="fill-foreground text-[11px] font-bold"
              >
                {l.t}
              </text>
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** A smart home: camera, presence-sensing light, biometric lock and gas sensor, all on the phone. */
export function SmartHome() {
  return (
    <FigFrame caption="স্মার্ট হোম — সেন্সর ও ক্যামেরা বাড়ি দেখে, মোবাইলে সব খবর ও নিয়ন্ত্রণ">
      <svg
        viewBox="0 0 360 300"
        className={svg}
        role="img"
        aria-label="স্মার্ট হোম"
      >
        <path
          d="M 40 120 L 150 40 L 260 120 V 270 H 40 Z"
          className="fill-card stroke-foreground"
          strokeWidth={2}
        />
        <rect
          x={130}
          y={200}
          width={40}
          height={70}
          rx={4}
          className="fill-muted stroke-foreground"
          strokeWidth={1.5}
        />
        {/* lock */}
        <rect
          x={160}
          y={226}
          width={14}
          height={14}
          rx={3}
          className="fill-foreground"
        />
        <text
          x={150}
          y={288}
          textAnchor="middle"
          className="fill-foreground text-[11px] font-bold"
        >
          বায়োমেট্রিক লক
        </text>
        {/* camera */}
        <rect
          x={214}
          y={98}
          width={30}
          height={16}
          rx={4}
          className="fill-foreground"
        />
        <circle cx={222} cy={106} r={4} className="fill-accent">
          <animate
            attributeName="opacity"
            values="1;0.2;1"
            dur="1.4s"
            repeatCount="indefinite"
          />
        </circle>
        <path d="M 244 106 L 300 80 L 300 132 Z" className="fill-accent/15" />
        <text
          x={228}
          y={92}
          textAnchor="middle"
          className="fill-foreground text-[11px] font-bold"
        >
          CCTV
        </text>
        {/* bulb */}
        <circle cx={90} cy={150} r={14} className="fill-warning">
          <animate
            attributeName="opacity"
            values="1;0.35;1"
            dur="3s"
            repeatCount="indefinite"
          />
        </circle>
        <text
          x={90}
          y={180}
          textAnchor="middle"
          className="fill-foreground text-[11px] font-bold"
        >
          সেন্সরে বাতি
        </text>
        {/* gas sensor */}
        <rect
          x={190}
          y={150}
          width={36}
          height={22}
          rx={6}
          className="fill-card stroke-danger"
          strokeWidth={2}
        />
        <text
          x={208}
          y={165}
          textAnchor="middle"
          className="fill-danger text-[10px] font-bold"
        >
          GAS
        </text>
        <text
          x={208}
          y={188}
          textAnchor="middle"
          className="fill-foreground text-[11px] font-bold"
        >
          গ্যাস/ধোঁয়া সেন্সর
        </text>
        {/* phone */}
        <rect
          x={290}
          y={160}
          width={50}
          height={90}
          rx={10}
          className="fill-foreground"
        />
        <rect
          x={296}
          y={170}
          width={38}
          height={64}
          rx={4}
          className="fill-background"
        />
        <text
          x={315}
          y={196}
          textAnchor="middle"
          className="fill-foreground text-[10px] font-bold"
        >
          সতর্কবার্তা
        </text>
        <text
          x={315}
          y={214}
          textAnchor="middle"
          className="fill-success text-[10px] font-bold"
        >
          বাতি: বন্ধ
        </text>
        <path
          d="M 228 160 C 250 140, 270 150, 290 175"
          fill="none"
          className="stroke-danger"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="16"
            to="0"
            dur="0.8s"
            repeatCount="indefinite"
          />
        </path>
        <text
          x={315}
          y={268}
          textAnchor="middle"
          className="fill-foreground text-[11px] font-bold"
        >
          মোবাইল অ্যাপ
        </text>
      </svg>
    </FigFrame>
  );
}

/** An online order from click to doorstep. */
export function EcommerceFlow() {
  const steps = [
    "অর্ডার (ওয়েবসাইট/অ্যাপ)",
    "অনলাইন পেমেন্ট",
    "গুদাম (ইনভেন্টরি, বারকোড)",
    "ডেলিভারি (GPS ট্র্যাকিং)",
    "ক্রেতার হাতে পণ্য",
  ];
  return (
    <FigFrame caption="ই-কমার্স — অর্ডার থেকে পণ্য হাতে পাওয়া পর্যন্ত প্রতিটি ধাপে ICT">
      <svg
        viewBox="0 0 360 330"
        className={svg}
        role="img"
        aria-label="ই-কমার্সের ধাপ"
      >
        <path d="M 60 40 V 290" className="stroke-border" strokeWidth={3} />
        <g>
          <rect
            x={-11}
            y={-9}
            width={22}
            height={18}
            rx={3}
            className="fill-accent"
          />
          <animateMotion
            dur="5s"
            repeatCount="indefinite"
            path="M 60 40 V 290"
          />
        </g>
        {steps.map((s, i) => {
          const y = 40 + i * 62;
          return (
            <g key={s}>
              <circle
                cx={60}
                cy={y}
                r={14}
                className={i === 4 ? "fill-success" : "fill-foreground"}
              />
              <text
                x={60}
                y={y + 4}
                textAnchor="middle"
                className="fill-background text-[11px] font-bold"
              >
                {i + 1}
              </text>
              <rect
                x={88}
                y={y - 20}
                width={250}
                height={40}
                rx={12}
                className="fill-card stroke-border"
                strokeWidth={1.5}
              />
              <text
                x={104}
                y={y + 5}
                className="fill-foreground text-[13px] font-bold"
              >
                {s}
              </text>
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** An expert system: user, interface, inference engine, knowledge base. */
export function ExpertSystem() {
  const boxes = [
    { y: 20, t: "ব্যবহারকারী", s: "লক্ষণ বা সমস্যা জানায়", dark: false },
    { y: 96, t: "ইউজার ইন্টারফেস", s: "প্রশ্ন নেয়, উত্তর দেখায়", dark: false },
    { y: 172, t: "ইনফারেন্স ইঞ্জিন", s: "নিয়ম প্রয়োগ করে সিদ্ধান্ত", dark: true },
    { y: 248, t: "নলেজ বেস", s: "যদি … তবে … নিয়ম, তথ্য", dark: false },
  ];
  return (
    <FigFrame caption="এক্সপার্ট সিস্টেম — বিশেষজ্ঞের জ্ঞান নলেজ বেসে; ইনফারেন্স ইঞ্জিন তা দিয়ে যুক্তি করে উত্তর দেয়">
      <svg
        viewBox="0 0 360 320"
        className={svg}
        role="img"
        aria-label="এক্সপার্ট সিস্টেমের গঠন"
      >
        {boxes.map((b, i) => (
          <g key={b.t}>
            <rect
              x={60}
              y={b.y}
              width={240}
              height={54}
              rx={14}
              className={b.dark ? "fill-foreground" : "fill-card stroke-border"}
              strokeWidth={1.5}
            />
            <text
              x={180}
              y={b.y + 24}
              textAnchor="middle"
              className={
                b.dark
                  ? "fill-background text-[14px] font-bold"
                  : "fill-foreground text-[14px] font-bold"
              }
            >
              {b.t}
            </text>
            <text
              x={180}
              y={b.y + 42}
              textAnchor="middle"
              className={
                b.dark
                  ? "fill-background/70 text-[11px]"
                  : "fill-muted-foreground text-[11px]"
              }
            >
              {b.s}
            </text>
            {i < 3 && (
              <g>
                <path
                  d={`M 160 ${b.y + 56} V ${b.y + 74}`}
                  className="stroke-foreground"
                  strokeWidth={2}
                />
                <path
                  d={`M 200 ${b.y + 74} V ${b.y + 56}`}
                  className="stroke-success"
                  strokeWidth={2}
                />
                <circle r={3.5} className="fill-accent">
                  <animateMotion
                    dur="1.4s"
                    begin={`-${i * 0.3}s`}
                    repeatCount="indefinite"
                    path={`M 160 ${b.y + 56} V ${b.y + 74}`}
                  />
                </circle>
                <circle r={3.5} className="fill-success">
                  <animateMotion
                    dur="1.4s"
                    begin={`-${i * 0.3 + 0.7}s`}
                    repeatCount="indefinite"
                    path={`M 200 ${b.y + 74} V ${b.y + 56}`}
                  />
                </circle>
              </g>
            )}
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** A robot arm with its parts labelled. */
export function RobotParts() {
  return (
    <FigFrame caption="রোবটের অংশ — সেন্সর দেখে, কন্ট্রোলার ভাবে, অ্যাকচুয়েটর নড়ায়, এন্ড ইফেক্টর কাজ করে">
      <svg
        viewBox="0 0 360 320"
        className={svg}
        role="img"
        aria-label="রোবটের অংশ"
      >
        <rect
          x={40}
          y={262}
          width={120}
          height={30}
          rx={8}
          className="fill-foreground"
        />
        <rect
          x={80}
          y={230}
          width={40}
          height={34}
          rx={6}
          className="fill-muted stroke-foreground"
          strokeWidth={1.5}
        />
        <g>
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="-8 100 232; 10 100 232; -8 100 232"
            dur="4s"
            repeatCount="indefinite"
          />
          <rect
            x={92}
            y={120}
            width={16}
            height={114}
            rx={8}
            className="fill-card stroke-foreground"
            strokeWidth={2}
          />
          <circle cx={100} cy={120} r={12} className="fill-accent" />
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="20 100 120; -10 100 120; 20 100 120"
              dur="4s"
              repeatCount="indefinite"
            />
            <rect
              x={100}
              y={112}
              width={110}
              height={16}
              rx={8}
              className="fill-card stroke-foreground"
              strokeWidth={2}
            />
            <path
              d="M 210 108 l 22 -10 M 210 132 l 22 10"
              className="stroke-foreground"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <circle cx={196} cy={120} r={5} className="fill-success" />
          </g>
        </g>
        {[
          { x: 250, y: 60, t: "এন্ড ইফেক্টর (গ্রিপার)", lx: 228, ly: 106 },
          { x: 250, y: 150, t: "সেন্সর (ক্যামেরা/দূরত্ব)", lx: 198, ly: 122 },
          { x: 10, y: 96, t: "অ্যাকচুয়েটর (মোটর জয়েন্ট)", lx: 96, ly: 118 },
          { x: 180, y: 250, t: "কন্ট্রোলার (মস্তিষ্ক)", lx: 120, ly: 248 },
          { x: 10, y: 312, t: "পাওয়ার সাপ্লাই ও ভিত্তি", lx: 60, ly: 290 },
        ].map((l) => (
          <g key={l.t}>
            <line
              x1={l.lx}
              y1={l.ly}
              x2={l.x + (l.x > 200 ? 0 : 60)}
              y2={l.y - 4}
              className="stroke-muted-foreground"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <text
              x={l.x}
              y={l.y}
              className="fill-foreground text-[11px] font-bold"
            >
              {l.t}
            </text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}
