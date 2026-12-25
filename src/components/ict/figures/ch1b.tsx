import type { ReactNode } from "react";

import { FigFrame } from "./frame";

/* Chapter 1 figures, part B (narrow 360-wide canvas, readable on phones). */
const svg = "mx-auto h-auto w-full max-w-lg";

/** VR devices on a person: headset, headphones, gloves, motion sensors. */
export function VrDevices() {
  return (
    <FigFrame caption="ভার্চুয়াল রিয়েলিটির যন্ত্র — চোখে হেডসেট, কানে হেডফোন, হাতে ডেটা গ্লাভস, চারপাশে মোশন সেন্সর">
      <svg
        viewBox="0 0 360 330"
        className={svg}
        role="img"
        aria-label="ভার্চুয়াল রিয়েলিটির যন্ত্র"
      >
        <circle
          cx={180}
          cy={80}
          r={34}
          className="fill-muted stroke-foreground"
          strokeWidth={2}
        />
        <rect
          x={150}
          y={66}
          width={60}
          height={24}
          rx={8}
          className="fill-foreground"
        />
        <rect
          x={156}
          y={72}
          width={20}
          height={12}
          rx={3}
          className="fill-accent/70"
        />
        <rect
          x={184}
          y={72}
          width={20}
          height={12}
          rx={3}
          className="fill-accent/70"
        />
        <path
          d="M 144 62 A 38 38 0 0 1 216 62"
          fill="none"
          className="stroke-foreground"
          strokeWidth={5}
        />
        <rect
          x={136}
          y={70}
          width={10}
          height={22}
          rx={4}
          className="fill-foreground"
        />
        <rect
          x={214}
          y={70}
          width={10}
          height={22}
          rx={4}
          className="fill-foreground"
        />
        <path
          d="M 180 114 V 220 M 180 140 L 120 190 M 180 140 L 240 190 M 180 220 L 145 300 M 180 220 L 215 300"
          className="stroke-foreground"
          strokeWidth={6}
          strokeLinecap="round"
        />
        <rect
          x={104}
          y={184}
          width={24}
          height={20}
          rx={6}
          className="fill-success"
        />
        <rect
          x={232}
          y={184}
          width={24}
          height={20}
          rx={6}
          className="fill-success"
        />
        {[
          [30, 30],
          [330, 30],
        ].map(([x, y]) => (
          <g key={x}>
            <rect
              x={x - 12}
              y={y - 8}
              width={24}
              height={16}
              rx={4}
              className="fill-card stroke-foreground"
              strokeWidth={1.5}
            />
            <path
              d={`M ${x} ${y + 8} L 180 80`}
              className="stroke-accent/50"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            >
              <animate
                attributeName="stroke-dashoffset"
                from="16"
                to="0"
                dur="1s"
                repeatCount="indefinite"
              />
            </path>
          </g>
        ))}
        {[
          { x: 232, y: 66, t: "হেডসেট (HMD)" },
          { x: 232, y: 110, t: "হেডফোন — ৩D শব্দ" },
          { x: 258, y: 200, t: "ডেটা গ্লাভস" },
          { x: 8, y: 54, t: "মোশন সেন্সর" },
        ].map((l) => (
          <text
            key={l.t}
            x={l.x}
            y={l.y}
            className="fill-foreground text-[11px] font-bold"
          >
            {l.t}
          </text>
        ))}
        <text
          x={180}
          y={322}
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          সেন্সরের তথ্য দেখে কম্পিউটার প্রতি সেকেন্ডে বহুবার নতুন দৃশ্য আঁকে
        </text>
      </svg>
    </FigFrame>
  );
}

/** Cryosurgery: a cryoprobe in a tumour, the ice ball growing, watched on a scan. */
export function CryoProbe() {
  return (
    <FigFrame caption="ক্রায়োসার্জারি — ক্রায়োপ্রোব দিয়ে টিউমারে অতি শীতল তরল নাইট্রোজেন; বরফের গোলক টিউমারকে ঢেকে ফেলে, পর্দায় তা দেখা যায়">
      <svg
        viewBox="0 0 360 300"
        className={svg}
        role="img"
        aria-label="ক্রায়োসার্জারি"
      >
        <rect
          x={20}
          y={110}
          width={220}
          height={170}
          rx={24}
          className="fill-warning/15 stroke-border"
          strokeWidth={1.5}
        />
        <text x={36} y={132} className="fill-muted-foreground text-[11px]">
          শরীরের টিস্যু
        </text>
        <circle cx={130} cy={210} r={30} className="fill-danger/50" />
        <text
          x={130}
          y={260}
          textAnchor="middle"
          className="fill-danger text-[11px] font-bold"
        >
          টিউমার
        </text>
        <circle
          cx={130}
          cy={210}
          r={10}
          className="fill-accent/30 stroke-accent"
          strokeWidth={2}
        >
          <animate
            attributeName="r"
            values="8;40;40;8"
            keyTimes="0;0.6;0.9;1"
            dur="5s"
            repeatCount="indefinite"
          />
        </circle>
        <rect
          x={124}
          y={20}
          width={12}
          height={192}
          rx={6}
          className="fill-muted-foreground"
        />
        <rect
          x={110}
          y={14}
          width={40}
          height={20}
          rx={6}
          className="fill-foreground"
        />
        <circle r={3} className="fill-accent">
          <animateMotion
            dur="1.2s"
            repeatCount="indefinite"
            path="M 130 34 V 206"
          />
        </circle>
        <text x={156} y={30} className="fill-foreground text-[11px] font-bold">
          ক্রায়োপ্রোব ← তরল নাইট্রোজেন (−১৯৬°C)
        </text>
        <text x={170} y={176} className="fill-accent text-[11px] font-bold">
          বরফের গোলক
        </text>
        <rect
          x={252}
          y={140}
          width={96}
          height={80}
          rx={10}
          className="fill-foreground"
        />
        <circle cx={300} cy={180} r={18} className="fill-danger/60" />
        <circle cx={300} cy={180} r={8} className="fill-accent/60">
          <animate
            attributeName="r"
            values="6;22;22;6"
            keyTimes="0;0.6;0.9;1"
            dur="5s"
            repeatCount="indefinite"
          />
        </circle>
        <text
          x={300}
          y={236}
          textAnchor="middle"
          className="fill-foreground text-[11px] font-bold"
        >
          CT/MRI পর্দা
        </text>
      </svg>
    </FigFrame>
  );
}

/** Satellites of different jobs around the Earth. */
export function SatelliteTypes() {
  const sats = [
    { a: 0, t: "যোগাযোগ", s: "টিভি, ফোন, ইন্টারনেট", r: 120, dur: "16s" },
    { a: 90, t: "আবহাওয়া", s: "ঘূর্ণিঝড়ের ছবি", r: 120, dur: "16s" },
    { a: 180, t: "GPS/নেভিগেশন", s: "অবস্থান নির্ণয়", r: 120, dur: "16s" },
    { a: 270, t: "রিমোট সেন্সিং", s: "ফসল, বন, বন্যা", r: 120, dur: "16s" },
  ];
  return (
    <FigFrame caption="কাজ অনুযায়ী কৃত্রিম উপগ্রহ — সবগুলো পৃথিবীর চারদিকে ঘোরে আর পৃথিবীর কেন্দ্রের সঙ্গে রেডিও তরঙ্গে যোগাযোগ রাখে">
      <svg
        viewBox="0 0 360 340"
        className={svg}
        role="img"
        aria-label="কৃত্রিম উপগ্রহের ধরন"
      >
        <circle
          cx={180}
          cy={170}
          r={120}
          fill="none"
          className="stroke-border"
          strokeWidth={1.5}
          strokeDasharray="5 6"
        />
        <circle
          cx={180}
          cy={170}
          r={54}
          className="fill-success/25 stroke-success"
          strokeWidth={2}
        />
        <path
          d="M 150 150 q 20 -18 40 0 q 12 14 -4 26 q -20 10 -34 -6 z"
          className="fill-success/50"
        />
        <text
          x={180}
          y={232}
          textAnchor="middle"
          className="fill-foreground text-[12px] font-bold"
        >
          পৃথিবী
        </text>
        <g>
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 180 170"
            to="360 180 170"
            dur="40s"
            repeatCount="indefinite"
          />
          {sats.map((s) => {
            const x = 180 + s.r * Math.cos((s.a * Math.PI) / 180);
            const y = 170 + s.r * Math.sin((s.a * Math.PI) / 180);
            return (
              <g key={s.t}>
                <line
                  x1={180}
                  y1={170}
                  x2={x}
                  y2={y}
                  className="stroke-accent/30"
                  strokeWidth={1}
                  strokeDasharray="3 4"
                />
                <rect
                  x={x - 7}
                  y={y - 7}
                  width={14}
                  height={14}
                  rx={3}
                  className="fill-foreground"
                />
                <rect
                  x={x - 22}
                  y={y - 3}
                  width={12}
                  height={6}
                  className="fill-accent"
                />
                <rect
                  x={x + 10}
                  y={y - 3}
                  width={12}
                  height={6}
                  className="fill-accent"
                />
              </g>
            );
          })}
        </g>
        {[
          { x: 300, y: 30, t: "যোগাযোগ উপগ্রহ", s: "টিভি, ফোন, ইন্টারনেট" },
          { x: 300, y: 306, t: "আবহাওয়া উপগ্রহ", s: "মেঘ ও ঘূর্ণিঝড়" },
          { x: 60, y: 306, t: "GPS/নেভিগেশন", s: "অবস্থান নির্ণয়" },
          { x: 60, y: 30, t: "রিমোট সেন্সিং", s: "ফসল, বন, বন্যা" },
        ].map((l) => (
          <g key={l.t}>
            <text
              x={l.x}
              y={l.y}
              textAnchor="middle"
              className="fill-foreground text-[12px] font-bold"
            >
              {l.t}
            </text>
            <text
              x={l.x}
              y={l.y + 15}
              textAnchor="middle"
              className="fill-muted-foreground text-[11px]"
            >
              {l.s}
            </text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** Biometric methods: physiological and behavioural, each with a small drawing. */
export function BiometricTypes() {
  const cell = (x: number, y: number, t: string, draw: ReactNode) => (
    <g key={t}>
      <rect
        x={x}
        y={y}
        width={100}
        height={84}
        rx={14}
        className="fill-card stroke-border"
        strokeWidth={1.5}
      />
      <g transform={`translate(${x + 50} ${y + 34})`}>{draw}</g>
      <text
        x={x + 50}
        y={y + 74}
        textAnchor="middle"
        className="fill-foreground text-[11px] font-bold"
      >
        {t}
      </text>
    </g>
  );
  const s = "fill-none stroke-foreground";
  return (
    <FigFrame caption="বায়োমেট্রিক পদ্ধতি — ওপরের ছয়টি শারীরবৃত্তীয় (শরীরের গঠন), নিচের তিনটি আচরণগত (কাজের ধরন)">
      <svg
        viewBox="0 0 360 380"
        className={svg}
        role="img"
        aria-label="বায়োমেট্রিক পদ্ধতির ধরন"
      >
        <text x={20} y={20} className="fill-foreground text-[13px] font-bold">
          শারীরবৃত্তীয়
        </text>
        {cell(
          20,
          30,
          "আঙুলের ছাপ",
          [0, 1, 2, 3, 4].map((k) => (
            <ellipse
              key={k}
              cx={0}
              cy={0}
              rx={6 + k * 4}
              ry={9 + k * 5}
              className={s}
              strokeWidth={1.6}
            />
          )),
        )}
        {cell(
          130,
          30,
          "মুখমণ্ডল",
          <g>
            <circle r={22} className={s} strokeWidth={1.8} />
            <circle cx={-8} cy={-5} r={2.5} className="fill-foreground" />
            <circle cx={8} cy={-5} r={2.5} className="fill-foreground" />
            <path d="M -8 9 q 8 6 16 0" className={s} strokeWidth={1.8} />
            <path
              d="M -30 -26 h 10 M -30 -26 v 10 M 30 26 h -10 M 30 26 v -10"
              className="stroke-accent"
              strokeWidth={2}
            />
          </g>,
        )}
        {cell(
          240,
          30,
          "আইরিস",
          <g>
            <ellipse rx={30} ry={16} className={s} strokeWidth={1.8} />
            <circle
              r={13}
              className="fill-accent/40 stroke-accent"
              strokeWidth={1.5}
            />
            <circle r={5} className="fill-foreground" />
            {[0, 30, 60, 90, 120, 150].map((a) => (
              <line
                key={a}
                x1={0}
                y1={0}
                x2={13 * Math.cos((a * Math.PI) / 180)}
                y2={13 * Math.sin((a * Math.PI) / 180)}
                className="stroke-accent"
                strokeWidth={0.8}
              />
            ))}
          </g>,
        )}
        {cell(
          20,
          124,
          "রেটিনা",
          <g>
            <circle r={24} className={s} strokeWidth={1.8} />
            <path
              d="M 0 0 q -10 -8 -18 -4 M 0 0 q 10 -10 18 -8 M 0 0 q -6 10 -16 14 M 0 0 q 8 10 16 12"
              className="stroke-danger"
              strokeWidth={1.5}
              fill="none"
            />
            <circle r={3} className="fill-warning" />
          </g>,
        )}
        {cell(
          130,
          124,
          "হাতের আকৃতি",
          <g>
            <rect
              x={-14}
              y={-2}
              width={28}
              height={22}
              rx={6}
              className={s}
              strokeWidth={1.8}
            />
            {[-10, -3, 4, 11].map((x, k) => (
              <rect
                key={x}
                x={x - 2.5}
                y={-24 + (k === 0 || k === 3 ? 6 : 0)}
                width={6}
                height={24}
                rx={3}
                className={s}
                strokeWidth={1.6}
              />
            ))}
            <path
              d="M -20 -26 h 40"
              className="stroke-accent"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
          </g>,
        )}
        {cell(
          240,
          124,
          "DNA",
          <g>
            {[-20, -10, 0, 10, 20].map((y) => (
              <line
                key={y}
                x1={-10 * Math.cos(y / 6)}
                y1={y}
                x2={10 * Math.cos(y / 6)}
                y2={y}
                className="stroke-accent"
                strokeWidth={2}
              />
            ))}
            <path
              d="M -10 -24 C 10 -12, -10 0, 10 12 S -10 24, -10 24 M 10 -24 C -10 -12, 10 0, -10 12 S 10 24, 10 24"
              className={s}
              strokeWidth={1.8}
            />
          </g>,
        )}
        <text x={20} y={232} className="fill-foreground text-[13px] font-bold">
          আচরণগত
        </text>
        {cell(
          20,
          242,
          "কণ্ঠস্বর",
          <path
            d="M -30 0 h 6 l 4 -14 l 6 28 l 6 -22 l 6 16 l 6 -8 l 4 4 h 28"
            className={s}
            strokeWidth={2}
          />,
        )}
        {cell(
          130,
          242,
          "স্বাক্ষর",
          <path
            d="M -30 8 c 6 -24 14 -24 10 0 c -2 12 10 -18 16 -8 c 4 8 6 -6 12 -4 c 6 2 4 10 22 -2"
            className={s}
            strokeWidth={2}
          />,
        )}
        {cell(
          240,
          242,
          "টাইপিং ছন্দ",
          <g>
            {[-24, -8, 8, 24].map((x, k) => (
              <rect
                key={x}
                x={x - 6}
                y={-8}
                width={12}
                height={12}
                rx={2}
                className={
                  k === 1 ? "fill-accent" : "fill-none stroke-foreground"
                }
                strokeWidth={1.5}
              />
            ))}
            <path
              d="M -24 14 h 16 m 4 0 h 8 m 8 0 h 20"
              className="stroke-accent"
              strokeWidth={2}
            />
          </g>,
        )}
      </svg>
    </FigFrame>
  );
}

/** From DNA letters to a working protein. */
export function DnaProtein() {
  const bases = "ATGCCGCTGAAA".split("");
  const pair: Record<string, string> = { A: "T", T: "A", G: "C", C: "G" };
  const col: Record<string, string> = {
    A: "fill-accent",
    T: "fill-warning",
    G: "fill-success",
    C: "fill-primary",
  };
  return (
    <FigFrame caption="DNA-র ক্ষারকক্রম (A-T, G-C জোড়া) থেকে প্রোটিন — বায়োইনফরমেটিক্স কম্পিউটারে এই ক্রম পড়ে ও বিশ্লেষণ করে">
      <svg
        viewBox="0 0 360 300"
        className={svg}
        role="img"
        aria-label="DNA থেকে প্রোটিন"
      >
        <text x={20} y={22} className="fill-foreground text-[13px] font-bold">
          DNA (দুই সুতোর মই)
        </text>
        {bases.map((b, i) => {
          const x = 30 + i * 26;
          return (
            <g key={i}>
              <rect
                x={x}
                y={34}
                width={20}
                height={20}
                rx={4}
                className={col[b]}
              />
              <text
                x={x + 10}
                y={48}
                textAnchor="middle"
                className="fill-background text-[11px] font-bold"
              >
                {b}
              </text>
              <line
                x1={x + 10}
                y1={54}
                x2={x + 10}
                y2={70}
                className="stroke-muted-foreground"
                strokeWidth={1.5}
              />
              <rect
                x={x}
                y={70}
                width={20}
                height={20}
                rx={4}
                className={col[pair[b]]}
              />
              <text
                x={x + 10}
                y={84}
                textAnchor="middle"
                className="fill-background text-[11px] font-bold"
              >
                {pair[b]}
              </text>
            </g>
          );
        })}
        <rect
          x={28}
          y={32}
          width={78}
          height={24}
          rx={6}
          fill="none"
          className="stroke-foreground"
          strokeWidth={2}
        >
          <animate
            attributeName="x"
            values="28;106;184;262;28"
            dur="6s"
            repeatCount="indefinite"
            calcMode="discrete"
          />
        </rect>
        <text
          x={180}
          y={118}
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          প্রতি তিন অক্ষর (কোডন) → একটি অ্যামিনো অ্যাসিড
        </text>
        <path
          d="M 180 126 V 150"
          className="stroke-foreground"
          strokeWidth={2}
        />
        <text x={20} y={170} className="fill-foreground text-[13px] font-bold">
          প্রোটিন (অ্যামিনো অ্যাসিডের মালা)
        </text>
        {[0, 1, 2, 3].map((k) => (
          <g key={k}>
            <circle
              cx={60 + k * 70}
              cy={196}
              r={16}
              className="fill-card stroke-foreground"
              strokeWidth={2}
            />
            <text
              x={60 + k * 70}
              y={200}
              textAnchor="middle"
              className="fill-foreground text-[11px] font-bold"
            >
              {["Met", "Pro", "Leu", "Lys"][k]}
            </text>
            {k < 3 && (
              <line
                x1={76 + k * 70}
                y1={196}
                x2={114 + k * 70}
                y2={196}
                className="stroke-foreground"
                strokeWidth={2}
              />
            )}
          </g>
        ))}
        <path
          d="M 180 220 V 240"
          className="stroke-foreground"
          strokeWidth={2}
        />
        <path
          d="M 120 262 q 20 -24 40 0 t 40 0 t 40 0"
          fill="none"
          className="stroke-success"
          strokeWidth={5}
          strokeLinecap="round"
        />
        <text
          x={180}
          y={292}
          textAnchor="middle"
          className="fill-foreground text-[12px] font-bold"
        >
          ভাঁজ হয়ে ত্রিমাত্রিক গঠন → শরীরে নির্দিষ্ট কাজ
        </text>
      </svg>
    </FigFrame>
  );
}

/** Recombinant DNA: cut the gene, open the plasmid, join, put into bacteria, make insulin. */
export function RecombinantDna() {
  return (
    <FigFrame caption="রিকম্বিনেন্ট DNA — মানুষের ইনসুলিন জিন ব্যাকটেরিয়ার প্লাজমিডে জুড়ে দিলে ব্যাকটেরিয়া ইনসুলিন তৈরি করে">
      <svg
        viewBox="0 0 360 360"
        className={svg}
        role="img"
        aria-label="রিকম্বিনেন্ট DNA প্রযুক্তি"
      >
        <text x={20} y={24} className="fill-foreground text-[12px] font-bold">
          ১. মানুষের DNA থেকে ইনসুলিন জিন কাটা
        </text>
        <rect
          x={20}
          y={36}
          width={320}
          height={14}
          rx={7}
          className="fill-muted stroke-border"
        />
        <rect
          x={140}
          y={36}
          width={80}
          height={14}
          rx={3}
          className="fill-accent"
        />
        <path
          d="M 140 30 v 26 M 220 30 v 26"
          className="stroke-danger"
          strokeWidth={2}
          strokeDasharray="3 2"
        />
        <text
          x={180}
          y={70}
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          রেস্ট্রিকশন এনজাইম = আণবিক কাঁচি
        </text>

        <text x={20} y={100} className="fill-foreground text-[12px] font-bold">
          ২. প্লাজমিড কেটে খোলা
        </text>
        <circle
          cx={90}
          cy={150}
          r={34}
          fill="none"
          className="stroke-success"
          strokeWidth={6}
          strokeDasharray="190 24"
          transform="rotate(-80 90 150)"
        />
        <text
          x={90}
          y={154}
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          প্লাজমিড
        </text>

        <text x={190} y={100} className="fill-foreground text-[12px] font-bold">
          ৩. জিন জুড়ে দেওয়া
        </text>
        <circle
          cx={260}
          cy={150}
          r={34}
          fill="none"
          className="stroke-success"
          strokeWidth={6}
          strokeDasharray="190 24"
          transform="rotate(-80 260 150)"
        />
        <path
          d="M 248 116 A 34 34 0 0 1 272 116"
          fill="none"
          className="stroke-accent"
          strokeWidth={6}
        />
        <text
          x={260}
          y={154}
          textAnchor="middle"
          className="fill-muted-foreground text-[11px]"
        >
          লাইগেজ = আঠা
        </text>
        <path
          d="M 130 150 h 80"
          className="stroke-foreground"
          strokeWidth={2}
          markerEnd="url(#rd-arr)"
        />
        <defs>
          <marker
            id="rd-arr"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0L10 5L0 10z" className="fill-foreground" />
          </marker>
        </defs>

        <text x={20} y={222} className="fill-foreground text-[12px] font-bold">
          ৪. ব্যাকটেরিয়ায় প্রবেশ ও বংশবৃদ্ধি
        </text>
        {[0, 1, 2, 3].map((k) => (
          <g key={k}>
            <rect
              x={30 + k * 80}
              y={238}
              width={60}
              height={32}
              rx={16}
              className="fill-card stroke-foreground"
              strokeWidth={1.5}
            >
              {k > 0 && (
                <animate
                  attributeName="opacity"
                  values="0;1;1"
                  keyTimes="0;0.3;1"
                  dur="4s"
                  begin={`${k * 0.6}s`}
                  fill="freeze"
                />
              )}
            </rect>
            <circle
              cx={60 + k * 80}
              cy={254}
              r={8}
              fill="none"
              className="stroke-accent"
              strokeWidth={2.5}
            />
          </g>
        ))}
        <text x={20} y={302} className="fill-foreground text-[12px] font-bold">
          ৫. ইনসুলিন সংগ্রহ ও বিশুদ্ধকরণ → ওষুধ
        </text>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <circle
            key={k}
            cx={60 + k * 46}
            cy={330}
            r={6}
            className="fill-primary"
          >
            <animate
              attributeName="cy"
              values="324;336;324"
              dur="2s"
              begin={`${k * 0.2}s`}
              repeatCount="indefinite"
            />
          </circle>
        ))}
      </svg>
    </FigFrame>
  );
}

/** The three hats of hacking. */
export function HackerHats() {
  const hats = [
    {
      x: 60,
      c: "fill-card stroke-foreground",
      t: "হোয়াইট হ্যাট",
      s: ["অনুমতি নিয়ে", "দুর্বলতা খোঁজে", "বৈধ ✓"],
    },
    {
      x: 180,
      c: "fill-muted-foreground",
      t: "গ্রে হ্যাট",
      s: ["অনুমতি ছাড়া ঢোকে", "জানিয়ে দেয়", "বেআইনি"],
    },
    {
      x: 300,
      c: "fill-foreground",
      t: "ব্ল্যাক হ্যাট",
      s: ["ক্ষতি ও চুরির", "উদ্দেশ্যে ঢোকে", "অপরাধী ✗"],
    },
  ];
  return (
    <FigFrame caption="হ্যাকারের তিন ধরন — উদ্দেশ্য আর অনুমতিই পার্থক্য গড়ে">
      <svg
        viewBox="0 0 360 220"
        className={svg}
        role="img"
        aria-label="হ্যাকারের প্রকারভেদ"
      >
        {hats.map((h) => (
          <g key={h.t}>
            <path
              d={`M ${h.x - 40} 80 h 80 q -6 -8 -18 -8 l -6 -40 q -16 -8 -32 0 l -6 40 q -12 0 -18 8 z`}
              className={h.c}
              strokeWidth={2}
            />
            <rect
              x={h.x - 24}
              y={64}
              width={48}
              height={8}
              className="fill-accent"
            />
            <text
              x={h.x}
              y={108}
              textAnchor="middle"
              className="fill-foreground text-[13px] font-bold"
            >
              {h.t}
            </text>
            {h.s.map((line, k) => (
              <text
                key={line}
                x={h.x}
                y={130 + k * 18}
                textAnchor="middle"
                className={
                  k === 2
                    ? h.x === 60
                      ? "fill-success text-[12px] font-bold"
                      : "fill-danger text-[12px] font-bold"
                    : "fill-muted-foreground text-[11px]"
                }
              >
                {line}
              </text>
            ))}
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** Malware: how each kind spreads and harms. */
export function MalwareTypes() {
  const rows = [
    {
      t: "ভাইরাস",
      s: "অন্য ফাইলের সঙ্গে লেগে ছড়ায়",
      d: (
        <g>
          <rect
            x={-10}
            y={-12}
            width={20}
            height={24}
            rx={2}
            className="fill-card stroke-foreground"
            strokeWidth={1.5}
          />
          <circle cx={8} cy={8} r={6} className="fill-danger" />
        </g>
      ),
    },
    {
      t: "ওয়ার্ম",
      s: "নিজে নিজে কপি হয়ে নেটওয়ার্কে",
      d: (
        <path
          d="M -14 4 q 7 -12 14 0 t 14 0"
          fill="none"
          className="stroke-danger"
          strokeWidth={5}
          strokeLinecap="round"
        />
      ),
    },
    {
      t: "ট্রোজান হর্স",
      s: "উপকারী সেজে ঢোকে",
      d: (
        <g>
          <rect
            x={-12}
            y={-6}
            width={22}
            height={12}
            rx={3}
            className="fill-warning"
          />
          <rect
            x={8}
            y={-14}
            width={6}
            height={10}
            rx={2}
            className="fill-warning"
          />
          <path
            d="M -10 6 v 8 M 6 6 v 8"
            className="stroke-foreground"
            strokeWidth={2}
          />
        </g>
      ),
    },
    {
      t: "স্পাইওয়্যার",
      s: "গোপনে তথ্য চুরি",
      d: (
        <g>
          <circle
            r={8}
            fill="none"
            className="stroke-foreground"
            strokeWidth={2}
          />
          <line
            x1={6}
            y1={6}
            x2={14}
            y2={14}
            className="stroke-foreground"
            strokeWidth={3}
          />
        </g>
      ),
    },
    {
      t: "র‍্যানসমওয়্যার",
      s: "ফাইল তালাবন্ধ, মুক্তিপণ দাবি",
      d: (
        <g>
          <rect
            x={-10}
            y={-2}
            width={20}
            height={16}
            rx={3}
            className="fill-danger"
          />
          <path
            d="M -6 -2 v -6 a 6 6 0 0 1 12 0 v 6"
            fill="none"
            className="stroke-danger"
            strokeWidth={2.5}
          />
        </g>
      ),
    },
  ];
  return (
    <FigFrame caption="ম্যালওয়্যারের ধরন — ছড়ানো ও ক্ষতির ধরনে পার্থক্য">
      <svg
        viewBox="0 0 360 300"
        className={svg}
        role="img"
        aria-label="ম্যালওয়্যারের ধরন"
      >
        {rows.map((r, i) => {
          const y = 14 + i * 56;
          return (
            <g key={r.t}>
              <rect
                x={14}
                y={y}
                width={332}
                height={48}
                rx={12}
                className="fill-card stroke-border"
                strokeWidth={1.5}
              />
              <circle cx={44} cy={y + 24} r={18} className="fill-muted" />
              <g transform={`translate(44 ${y + 24})`}>{r.d}</g>
              <text
                x={74}
                y={y + 21}
                className="fill-foreground text-[13px] font-bold"
              >
                {r.t}
              </text>
              <text
                x={74}
                y={y + 38}
                className="fill-muted-foreground text-[11px]"
              >
                {r.s}
              </text>
            </g>
          );
        })}
      </svg>
    </FigFrame>
  );
}

/** The digital divide: one side connected, the other cut off, and the bridge between. */
export function DigitalDivide() {
  return (
    <FigFrame caption="ডিজিটাল বৈষম্য — যন্ত্র, ইন্টারনেট ও দক্ষতা থাকা আর না থাকার ব্যবধান; সেতু হলো সাশ্রয়ী সংযোগ ও প্রশিক্ষণ">
      <svg
        viewBox="0 0 360 260"
        className={svg}
        role="img"
        aria-label="ডিজিটাল বৈষম্য"
      >
        <rect
          x={14}
          y={60}
          width={140}
          height={150}
          rx={16}
          className="fill-success/15 stroke-success"
          strokeWidth={1.5}
        />
        <rect
          x={206}
          y={60}
          width={140}
          height={150}
          rx={16}
          className="fill-muted stroke-border"
          strokeWidth={1.5}
        />
        <text
          x={84}
          y={50}
          textAnchor="middle"
          className="fill-foreground text-[12px] font-bold"
        >
          সংযুক্ত
        </text>
        <text
          x={276}
          y={50}
          textAnchor="middle"
          className="fill-foreground text-[12px] font-bold"
        >
          বঞ্চিত
        </text>
        {["ই-সেবা", "অনলাইন শিক্ষা", "ফ্রিল্যান্সিং", "মোবাইল ব্যাংকিং"].map(
          (t, k) => (
            <text
              key={t}
              x={84}
              y={92 + k * 28}
              textAnchor="middle"
              className="fill-success text-[12px] font-bold"
            >
              ✓ {t}
            </text>
          ),
        )}
        {["ইন্টারনেট নেই", "যন্ত্রের দাম বেশি", "দক্ষতা নেই", "সেবা থেকে দূরে"].map(
          (t, k) => (
            <text
              key={t}
              x={276}
              y={92 + k * 28}
              textAnchor="middle"
              className="fill-muted-foreground text-[12px] font-bold"
            >
              ✗ {t}
            </text>
          ),
        )}
        <path
          d="M 154 150 Q 180 120 206 150"
          fill="none"
          className="stroke-accent"
          strokeWidth={4}
          strokeDasharray="8 6"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="28"
            to="0"
            dur="1.2s"
            repeatCount="indefinite"
          />
        </path>
        <text
          x={180}
          y={236}
          textAnchor="middle"
          className="fill-foreground text-[12px] font-bold"
        >
          সেতু: সাশ্রয়ী ইন্টারনেট · ডিজিটাল সাক্ষরতা · সেবাকেন্দ্র
        </text>
      </svg>
    </FigFrame>
  );
}
