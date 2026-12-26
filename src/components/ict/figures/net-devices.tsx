"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import { pick, Row } from "./ch4";
import { FigFrame } from "./frame";

const KINDS = [
  { name: "হাব", to: [true, true, true], say: "ঠিকানা দেখে না, তাই B, C, D সবাই বার্তাটি পায়।" },
  { name: "সুইচ", to: [false, true, false], say: "MAC ঠিকানা দেখে শুধু প্রাপক C-কে পাঠায়।" },
  { name: "রাউটার", to: [false, false, true], say: "IP ঠিকানা দেখে অন্য নেটওয়ার্কের দিকে পাঠায়।" },
];

/** Hub, switch or router: press one and see who gets the message A sends. */
export function NetDevices() {
  const [k, setK] = useState(0);
  const d = KINDS[k];
  const ends = ["B", "C", k === 2 ? "অন্য নেটওয়ার্ক" : "D"];
  return (
    <FigFrame caption="হাব, সুইচ ও রাউটার: একটি বার্তা কার কাছে যায়" legend={[["bg-foreground", "বার্তা পায়"], ["bg-muted-foreground", "পায় না"]]}>
      <div className="mx-auto max-w-lg">
        <Row>
          {KINDS.map((x, i) => (
            <button key={x.name} type="button" aria-pressed={i === k} className={pick(i === k)} onClick={() => setK(i)}>
              {x.name}
            </button>
          ))}
        </Row>
        <svg viewBox="0 0 340 226" className="mt-3 h-auto w-full" role="img" aria-label={`${d.name}: ${d.say}`}>
          <rect x={120} y={4} width={100} height={42} rx={12} className="fill-card stroke-border" strokeWidth={1.5} />
          <text x={170} y={30} textAnchor="middle" className="fill-foreground text-[14px] font-bold">A (প্রেরক)</text>
          <line x1={170} y1={46} x2={170} y2={84} className="stroke-foreground" strokeWidth={2.5} />
          {ends.map((n, i) => {
            const x = 56 + i * 114;
            const on = d.to[i];
            return (
              <g key={i}>
                <line x1={170} y1={128} x2={x} y2={178} className={on ? "stroke-foreground" : "stroke-muted-foreground"} strokeWidth={on ? 2.5 : 1.5} strokeDasharray={on ? undefined : "4 5"} />
                <rect x={x - 52} y={178} width={104} height={42} rx={12} className={on ? "fill-foreground" : "fill-muted"} />
                <text x={x} y={204} textAnchor="middle" className={cn("font-bold", n.length > 1 ? "text-[13px]" : "text-[15px]", on ? "fill-background" : "fill-muted-foreground")}>{n}</text>
                {on && (
                  <circle key={`${k}${i}`} r={5.5} className="fill-success">
                    <animateMotion dur="1.8s" repeatCount="indefinite" path={`M 170 46 L 170 128 L ${x} 178`} />
                  </circle>
                )}
              </g>
            );
          })}
          <rect x={104} y={84} width={132} height={44} rx={12} className="fill-foreground" />
          <text x={170} y={111} textAnchor="middle" className="fill-background text-[15px] font-bold">{d.name}</text>
        </svg>
        <p className="mt-3 text-center text-[15px] leading-relaxed text-muted-foreground" aria-live="polite">{d.say}</p>
      </div>
    </FigFrame>
  );
}
