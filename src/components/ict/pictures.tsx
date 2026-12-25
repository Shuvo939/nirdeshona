import type { ReactNode } from "react";

/*
 * The course's picture library: small illustrated drawings of the real things a lesson talks about
 * (a phone, a VR headset, a data glove, a router…). Inline SVG on a 96×96 canvas in the theme's
 * colours — sharp at any size, light and dark aware, and only a few hundred bytes each, so a lesson can
 * carry many of them without slowing the page. Used by the `pics` lesson block.
 */

const ink = "fill-foreground";
const body = "fill-card stroke-foreground";
const soft = "fill-muted";
const glass = "fill-primary/15";
const sw = { strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const P: Record<string, ReactNode> = {
  smartphone: (
    <>
      <rect x={28} y={8} width={40} height={80} rx={8} className={ink} />
      <rect x={32} y={16} width={32} height={60} rx={3} className={glass} />
      <rect x={36} y={22} width={24} height={6} rx={2} className="fill-accent/70" />
      <rect x={36} y={32} width={10} height={10} rx={2} className="fill-success/70" />
      <rect x={50} y={32} width={10} height={10} rx={2} className="fill-warning/80" />
      <rect x={36} y={46} width={10} height={10} rx={2} className="fill-primary/60" />
      <rect x={50} y={46} width={10} height={10} rx={2} className="fill-danger/60" />
      <rect x={42} y={80} width={12} height={3} rx={1.5} className="fill-background/60" />
      <rect x={44} y={11} width={8} height={2} rx={1} className="fill-background/50" />
    </>
  ),
  laptop: (
    <>
      <rect x={18} y={20} width={60} height={42} rx={4} className={ink} />
      <rect x={22} y={24} width={52} height={34} rx={2} className={glass} />
      <path d="M 26 50 L 38 38 L 46 46 L 56 34 L 70 50" fill="none" className="stroke-accent" {...sw} />
      <path d="M 8 66 H 88 L 82 76 H 14 Z" className={ink} />
      <rect x={40} y={68} width={16} height={3} rx={1.5} className="fill-background/50" />
    </>
  ),
  desktop: (
    <>
      <rect x={12} y={14} width={56} height={42} rx={4} className={ink} />
      <rect x={16} y={18} width={48} height={32} rx={2} className={glass} />
      <rect x={34} y={56} width={12} height={10} className={ink} />
      <rect x={24} y={66} width={32} height={5} rx={2.5} className={ink} />
      <rect x={72} y={16} width={16} height={56} rx={3} className={body} {...sw} />
      <circle cx={80} cy={26} r={3} className="fill-success" />
      <rect x={76} y={36} width={8} height={2} className={ink} />
      <rect x={14} y={76} width={52} height={10} rx={3} className={body} {...sw} />
      <rect x={70} y={76} width={10} height={14} rx={5} className={body} {...sw} />
    </>
  ),
  tablet: (
    <>
      <rect x={14} y={14} width={68} height={68} rx={8} className={ink} />
      <rect x={20} y={20} width={56} height={56} rx={3} className={glass} />
      <circle cx={48} cy={44} r={12} className="fill-accent/40" />
      <path d="M 44 38 l 10 6 -10 6 z" className="fill-accent" />
    </>
  ),
  server: (
    <>
      {[12, 38, 64].map((y) => (
        <g key={y}>
          <rect x={18} y={y} width={60} height={22} rx={4} className={ink} />
          <circle cx={28} cy={y + 11} r={3} className="fill-success" />
          <circle cx={37} cy={y + 11} r={3} className="fill-warning" />
          {[50, 56, 62, 68].map((x) => (
            <rect key={x} x={x} y={y + 6} width={3} height={10} rx={1} className="fill-background/40" />
          ))}
        </g>
      ))}
    </>
  ),
  router: (
    <>
      <path d="M 30 44 L 24 14 M 66 44 L 72 14" className="stroke-foreground" {...sw} strokeWidth={4} />
      <rect x={12} y={44} width={72} height={26} rx={8} className={ink} />
      {[24, 34, 44].map((x, k) => (
        <circle key={x} cx={x} cy={57} r={3} className={k === 0 ? "fill-success" : "fill-primary"} />
      ))}
      {[58, 66, 74].map((x) => (
        <rect key={x} x={x - 3} y={53} width={6} height={8} rx={1} className="fill-background/50" />
      ))}
      <path d="M 40 30 a 12 12 0 0 1 16 0 M 34 24 a 20 20 0 0 1 28 0" fill="none" className="stroke-accent" {...sw} />
      <rect x={20} y={70} width={8} height={6} className={ink} />
      <rect x={68} y={70} width={8} height={6} className={ink} />
    </>
  ),
  switch: (
    <>
      <rect x={6} y={32} width={84} height={32} rx={6} className={ink} />
      {[14, 26, 38, 50, 62].map((x) => (
        <g key={x}>
          <rect x={x} y={44} width={9} height={10} rx={1.5} className="fill-background/70" />
          <circle cx={x + 4.5} cy={39} r={1.8} className="fill-success" />
        </g>
      ))}
      <rect x={76} y={40} width={8} height={16} rx={2} className="fill-primary/60" />
    </>
  ),
  hub: (
    <>
      <rect x={10} y={36} width={76} height={26} rx={6} className="fill-muted-foreground" />
      {[18, 30, 42, 54].map((x) => (
        <rect key={x} x={x} y={46} width={9} height={10} rx={1.5} className="fill-background/70" />
      ))}
      <circle cx={74} cy={49} r={4} className="fill-warning" />
      <path d="M 48 36 V 22 M 30 26 L 48 22 L 66 26" fill="none" className="stroke-foreground" {...sw} />
    </>
  ),
  modem: (
    <>
      <path d="M 14 64 L 22 34 H 74 L 82 64 Z" className={ink} />
      {[30, 40, 50, 60].map((x, k) => (
        <circle key={x} cx={x} cy={50} r={3} className={k < 3 ? "fill-success" : "fill-muted"} />
      ))}
      <rect x={14} y={64} width={68} height={6} rx={2} className="fill-muted-foreground" />
      <path d="M 82 52 C 90 52, 90 76, 76 80" fill="none" className="stroke-muted-foreground" {...sw} />
    </>
  ),
  nic: (
    <>
      <rect x={10} y={22} width={64} height={44} rx={3} className="fill-success/70 stroke-success" {...sw} />
      <rect x={18} y={30} width={18} height={18} rx={2} className={ink} />
      <rect x={42} y={30} width={10} height={6} className="fill-warning" />
      <rect x={42} y={40} width={10} height={6} className="fill-warning" />
      <rect x={74} y={26} width={14} height={36} rx={2} className="fill-muted-foreground" />
      <rect x={77} y={38} width={8} height={10} rx={1} className="fill-background" />
      {[16, 24, 32, 40, 48, 56, 64].map((x) => (
        <rect key={x} x={x} y={66} width={4} height={8} className="fill-warning" />
      ))}
    </>
  ),
  satellite: (
    <>
      <rect x={6} y={38} width={28} height={20} rx={2} className="fill-primary/60 stroke-primary" {...sw} />
      <rect x={62} y={38} width={28} height={20} rx={2} className="fill-primary/60 stroke-primary" {...sw} />
      <path d="M 13 38 V 58 M 20 38 V 58 M 27 38 V 58 M 69 38 V 58 M 76 38 V 58 M 83 38 V 58" className="stroke-background/50" strokeWidth={1.5} />
      <rect x={36} y={34} width={24} height={28} rx={4} className={ink} />
      <path d="M 48 34 V 22" className="stroke-foreground" {...sw} />
      <path d="M 38 22 a 10 10 0 0 0 20 0 z" className="fill-muted-foreground" />
      <circle cx={48} cy={48} r={4} className="fill-warning" />
    </>
  ),
  tower: (
    <>
      <path d="M 48 14 L 32 88 M 48 14 L 64 88 M 38 60 H 58 M 36 72 H 60 M 41 44 H 55 M 38 60 L 60 72 M 58 60 L 36 72" fill="none" className="stroke-foreground" {...sw} />
      <rect x={42} y={18} width={5} height={14} rx={1} className={ink} />
      <rect x={50} y={18} width={5} height={14} rx={1} className={ink} />
      <path d="M 30 18 a 22 22 0 0 0 0 20 M 66 18 a 22 22 0 0 1 0 20 M 22 12 a 32 32 0 0 0 0 32 M 74 12 a 32 32 0 0 1 0 32" fill="none" className="stroke-accent" {...sw} />
    </>
  ),
  dish: (
    <>
      <path d="M 18 30 C 18 62, 54 78, 74 58 Z" className="fill-muted stroke-foreground" {...sw} />
      <path d="M 40 54 L 62 30" className="stroke-foreground" {...sw} />
      <circle cx={63} cy={29} r={4} className="fill-accent" />
      <path d="M 44 62 L 40 86 H 64 L 56 66" className={ink} />
      <path d="M 70 18 a 10 10 0 0 1 8 8 M 72 10 a 18 18 0 0 1 14 14" fill="none" className="stroke-accent" {...sw} />
    </>
  ),
  fiber: (
    <>
      <path d="M 8 70 C 30 70, 30 30, 56 30 S 80 50, 88 46" fill="none" className="stroke-foreground" strokeWidth={10} strokeLinecap="round" />
      <path d="M 8 70 C 30 70, 30 30, 56 30 S 80 50, 88 46" fill="none" className="stroke-warning" strokeWidth={3} strokeLinecap="round" />
      <circle cx={88} cy={46} r={7} className="fill-warning/40" />
      <circle cx={88} cy={46} r={3.5} className="fill-warning" />
      <rect x={4} y={62} width={14} height={16} rx={3} className="fill-primary" />
    </>
  ),
  utp: (
    <>
      <path d="M 6 54 C 24 54, 30 40, 46 40" fill="none" className="stroke-primary" strokeWidth={9} strokeLinecap="round" />
      <rect x={44} y={28} width={30} height={24} rx={3} className="fill-card stroke-foreground" {...sw} />
      {[48, 54, 60, 66].map((x) => (
        <rect key={x} x={x} y={32} width={4} height={8} className="fill-warning" />
      ))}
      <path d="M 52 52 v 6 h 14 v -6" className="fill-muted stroke-foreground" {...sw} />
      <rect x={74} y={32} width={14} height={16} rx={2} className="fill-primary/40" />
    </>
  ),
  coax: (
    <>
      <circle cx={48} cy={48} r={34} className={ink} />
      <circle cx={48} cy={48} r={27} className="fill-muted-foreground/70" />
      <circle cx={48} cy={48} r={21} className="fill-card" />
      <circle cx={48} cy={48} r={7} className="fill-warning" />
    </>
  ),
  headphone: (
    <>
      <path d="M 20 56 V 46 a 28 28 0 0 1 56 0 V 56" fill="none" className="stroke-foreground" strokeWidth={6} strokeLinecap="round" />
      <rect x={12} y={50} width={18} height={30} rx={8} className={ink} />
      <rect x={66} y={50} width={18} height={30} rx={8} className={ink} />
      <rect x={16} y={56} width={10} height={18} rx={4} className="fill-accent/60" />
      <rect x={70} y={56} width={10} height={18} rx={4} className="fill-accent/60" />
    </>
  ),
  earbuds: (
    <>
      <rect x={24} y={40} width={48} height={34} rx={16} className="fill-card stroke-foreground" {...sw} />
      <path d="M 24 54 H 72" className="stroke-foreground" strokeWidth={1.5} />
      <circle cx={40} cy={30} r={8} className={ink} />
      <rect x={38} y={30} width={4} height={14} rx={2} className={ink} />
      <circle cx={58} cy={30} r={8} className={ink} />
      <rect x={56} y={30} width={4} height={14} rx={2} className={ink} />
      <path d="M 70 14 l 4 4 -4 4 4 4 -4 4 M 70 22 h 0" fill="none" className="stroke-primary" {...sw} />
    </>
  ),
  smartwatch: (
    <>
      <rect x={34} y={6} width={28} height={18} rx={4} className="fill-muted-foreground" />
      <rect x={34} y={72} width={28} height={18} rx={4} className="fill-muted-foreground" />
      <rect x={26} y={22} width={44} height={52} rx={12} className={ink} />
      <rect x={31} y={27} width={34} height={42} rx={8} className={glass} />
      <path d="M 34 50 h 7 l 4 -10 5 18 4 -8 h 8" fill="none" className="stroke-danger" {...sw} />
      <rect x={70} y={40} width={4} height={10} rx={2} className={ink} />
    </>
  ),
  cctv: (
    <>
      <path d="M 70 20 V 34 H 58" fill="none" className="stroke-foreground" {...sw} strokeWidth={4} />
      <rect x={60} y={14} width={22} height={6} rx={2} className={ink} />
      <path d="M 10 40 L 60 28 L 66 52 L 16 64 Z" className="fill-card stroke-foreground" {...sw} />
      <circle cx={20} cy={52} r={6} className={ink} />
      <circle cx={20} cy={52} r={2.5} className="fill-accent" />
      <circle cx={58} cy={38} r={2.5} className="fill-danger" />
      <path d="M 14 64 L 8 86 M 8 86 H 24" fill="none" className="stroke-accent/50" {...sw} strokeDasharray="3 4" />
    </>
  ),
  "temp-sensor": (
    <>
      <rect x={38} y={10} width={20} height={58} rx={10} className="fill-card stroke-foreground" {...sw} />
      <circle cx={48} cy={74} r={14} className="fill-danger stroke-foreground" {...sw} />
      <rect x={44} y={34} width={8} height={36} rx={4} className="fill-danger" />
      {[22, 32, 42, 52].map((y) => (
        <path key={y} d={`M 62 ${y} h 8`} className="stroke-foreground" strokeWidth={2} />
      ))}
    </>
  ),
  "motion-sensor": (
    <>
      <rect x={30} y={14} width={36} height={52} rx={10} className={body} {...sw} />
      <circle cx={48} cy={36} r={11} className="fill-danger/30 stroke-foreground" {...sw} />
      <circle cx={48} cy={36} r={4} className="fill-danger" />
      <circle cx={48} cy={56} r={3} className="fill-success" />
      <path d="M 20 72 a 40 40 0 0 0 56 0 M 26 80 a 32 32 0 0 0 44 0" fill="none" className="stroke-accent" {...sw} />
    </>
  ),
  hmd: (
    <>
      <path d="M 14 44 C 14 30, 30 26, 48 26 S 82 30, 82 44 V 58 C 82 68, 70 70, 60 66 L 54 60 H 42 L 36 66 C 26 70, 14 68, 14 58 Z" className={ink} />
      <ellipse cx={33} cy={48} rx={11} ry={9} className="fill-primary/50" />
      <ellipse cx={63} cy={48} rx={11} ry={9} className="fill-primary/50" />
      <ellipse cx={30} cy={45} rx={3} ry={2} className="fill-background/70" />
      <ellipse cx={60} cy={45} rx={3} ry={2} className="fill-background/70" />
      <path d="M 14 40 C 4 38, 4 22, 20 18 L 76 18 C 92 22, 92 38, 82 40" fill="none" className="stroke-muted-foreground" strokeWidth={5} strokeLinecap="round" />
    </>
  ),
  "data-glove": (
    <>
      <path d="M 30 88 V 60 L 22 44 C 20 40, 26 36, 30 40 L 34 46 V 18 C 34 13, 41 13, 41 18 V 40 V 12 C 41 7, 48 7, 48 12 V 40 V 15 C 48 10, 55 10, 55 15 V 42 V 22 C 55 17, 62 17, 62 22 V 62 C 62 72, 58 78, 58 88 Z" className="fill-primary/25 stroke-foreground" {...sw} />
      {[[37, 22], [44, 16], [51, 19], [58, 26]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={2.5} className="fill-accent" />
      ))}
      <path d="M 37 30 V 46 M 44 24 V 46 M 51 26 V 46 M 58 32 V 48" className="stroke-accent/60" strokeWidth={1.5} />
      <rect x={36} y={56} width={18} height={12} rx={2} className={ink} />
      <circle cx={45} cy={62} r={2} className="fill-success" />
    </>
  ),
  "vr-controller": (
    <>
      <circle cx={48} cy={30} r={20} fill="none" className="stroke-foreground" strokeWidth={6} />
      <path d="M 40 44 L 36 86 C 36 90, 46 90, 46 86 L 52 46" className={ink} />
      <circle cx={48} cy={30} r={7} className="fill-muted-foreground" />
      <circle cx={48} cy={30} r={3} className="fill-accent" />
      <circle cx={32} cy={22} r={2} className="fill-success" />
      <circle cx={64} cy={22} r={2} className="fill-success" />
    </>
  ),
  "robot-arm": (
    <>
      <rect x={12} y={78} width={44} height={10} rx={3} className={ink} />
      <rect x={24} y={68} width={20} height={10} rx={2} className="fill-muted-foreground" />
      <path d="M 34 68 L 30 40 L 64 22" fill="none" className="stroke-warning" strokeWidth={10} strokeLinecap="round" />
      <circle cx={34} cy={68} r={6} className={ink} />
      <circle cx={30} cy={40} r={6} className={ink} />
      <circle cx={64} cy={22} r={5} className={ink} />
      <path d="M 68 18 l 12 -6 M 68 26 l 12 6" className="stroke-foreground" strokeWidth={4} strokeLinecap="round" />
    </>
  ),
  robot: (
    <>
      <path d="M 48 10 V 18" className="stroke-foreground" {...sw} />
      <circle cx={48} cy={9} r={3} className="fill-danger" />
      <rect x={28} y={18} width={40} height={28} rx={8} className={ink} />
      <circle cx={39} cy={31} r={5} className="fill-primary/70" />
      <circle cx={57} cy={31} r={5} className="fill-primary/70" />
      <rect x={40} y={39} width={16} height={3} rx={1.5} className="fill-background/60" />
      <rect x={30} y={50} width={36} height={30} rx={6} className="fill-muted-foreground" />
      <rect x={40} y={56} width={16} height={10} rx={2} className="fill-success/70" />
      <rect x={16} y={52} width={10} height={24} rx={5} className={ink} />
      <rect x={70} y={52} width={10} height={24} rx={5} className={ink} />
      <rect x={34} y={80} width={10} height={10} rx={2} className={ink} />
      <rect x={52} y={80} width={10} height={10} rx={2} className={ink} />
    </>
  ),
  drone: (
    <>
      <path d="M 26 30 L 70 66 M 70 30 L 26 66" className="stroke-foreground" strokeWidth={5} strokeLinecap="round" />
      {[[22, 26], [74, 26], [22, 70], [74, 70]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <ellipse cx={x} cy={y} rx={16} ry={4} className="fill-muted-foreground/60" />
          <circle cx={x} cy={y} r={4} className={ink} />
        </g>
      ))}
      <rect x={36} y={38} width={24} height={20} rx={6} className={ink} />
      <circle cx={48} cy={60} r={4} className="fill-primary" />
    </>
  ),
  fingerprint: (
    <>
      <rect x={18} y={12} width={60} height={72} rx={14} className="fill-muted stroke-foreground" {...sw} />
      {[8, 13, 18, 23].map((r) => (
        <path key={r} d={`M ${48 - r} 54 a ${r} ${r + 4} 0 0 1 ${2 * r} 0`} fill="none" className="stroke-primary" strokeWidth={2.5} strokeLinecap="round" />
      ))}
      <path d="M 48 54 V 66 M 40 56 C 40 64, 44 68, 48 72 M 56 56 C 56 66, 52 70, 50 74" fill="none" className="stroke-primary" strokeWidth={2.5} strokeLinecap="round" />
      <rect x={18} y={40} width={60} height={3} className="fill-success/70">
        <animate attributeName="y" values="24;72;24" dur="2.4s" repeatCount="indefinite" />
      </rect>
    </>
  ),
  "iris-scan": (
    <>
      <path d="M 6 48 C 22 22, 74 22, 90 48 C 74 74, 22 74, 6 48 Z" className="fill-card stroke-foreground" {...sw} />
      <circle cx={48} cy={48} r={16} className="fill-primary/60" />
      <circle cx={48} cy={48} r={7} className={ink} />
      <circle cx={44} cy={44} r={2.5} className="fill-background" />
      <path d="M 14 14 h 10 M 14 14 v 10 M 82 14 h -10 M 82 14 v 10 M 14 82 h 10 M 14 82 v -10 M 82 82 h -10 M 82 82 v -10" className="stroke-success" {...sw} />
    </>
  ),
  "face-scan": (
    <>
      <circle cx={48} cy={46} r={24} className="fill-warning/40 stroke-foreground" {...sw} />
      <circle cx={40} cy={42} r={3} className={ink} />
      <circle cx={56} cy={42} r={3} className={ink} />
      <path d="M 40 56 q 8 6 16 0" fill="none" className="stroke-foreground" {...sw} />
      <path d="M 12 12 h 12 M 12 12 v 12 M 84 12 h -12 M 84 12 v 12 M 12 84 h 12 M 12 84 v -12 M 84 84 h -12 M 84 84 v -12" className="stroke-success" {...sw} />
      {[[30, 30], [66, 30], [48, 60], [34, 52], [62, 52]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={1.8} className="fill-success" />
      ))}
    </>
  ),
  dna: (
    <>
      <path d="M 30 8 C 66 30, 30 66, 66 88 M 66 8 C 30 30, 66 66, 30 88" fill="none" className="stroke-foreground" strokeWidth={4} strokeLinecap="round" />
      {[18, 28, 38, 58, 68, 78].map((y, k) => (
        <path key={y} d={`M ${36 + (k % 3) * 4} ${y} H ${60 - (k % 3) * 4}`} className={k % 2 ? "stroke-accent" : "stroke-success"} strokeWidth={4} strokeLinecap="round" />
      ))}
    </>
  ),
  microscope: (
    <>
      <rect x={18} y={80} width={60} height={8} rx={3} className={ink} />
      <path d="M 62 80 C 74 70, 74 50, 60 40" fill="none" className="stroke-foreground" strokeWidth={6} strokeLinecap="round" />
      <rect x={34} y={10} width={14} height={40} rx={4} transform="rotate(-20 41 30)" className={ink} />
      <rect x={30} y={60} width={34} height={6} rx={2} className="fill-muted-foreground" />
      <circle cx={48} cy={58} r={4} className="fill-primary" />
    </>
  ),
  printer: (
    <>
      <rect x={28} y={10} width={40} height={24} rx={2} className="fill-card stroke-foreground" {...sw} />
      <rect x={10} y={32} width={76} height={36} rx={8} className={ink} />
      <circle cx={74} cy={44} r={3} className="fill-success" />
      <rect x={26} y={56} width={44} height={28} rx={2} className="fill-card stroke-foreground" {...sw} />
      <path d="M 32 64 H 62 M 32 72 H 54" className="stroke-muted-foreground" strokeWidth={2.5} strokeLinecap="round" />
    </>
  ),
  cloud: (
    <>
      <path d="M 26 70 a 16 16 0 0 1 -2 -32 a 22 22 0 0 1 42 -6 a 16 16 0 0 1 8 38 Z" className="fill-primary/25 stroke-primary" {...sw} />
      <path d="M 48 44 V 64 M 40 52 L 48 44 L 56 52" fill="none" className="stroke-primary" {...sw} />
    </>
  ),
  webcam: (
    <>
      <circle cx={48} cy={38} r={26} className={ink} />
      <circle cx={48} cy={38} r={14} className="fill-muted-foreground" />
      <circle cx={48} cy={38} r={7} className="fill-primary/70" />
      <circle cx={44} cy={34} r={2.5} className="fill-background/80" />
      <circle cx={66} cy={22} r={2.5} className="fill-success" />
      <path d="M 40 64 L 34 84 H 62 L 56 64" className="fill-muted-foreground" />
    </>
  ),
  microphone: (
    <>
      <rect x={36} y={10} width={24} height={44} rx={12} className={ink} />
      <path d="M 40 22 H 56 M 40 30 H 56 M 40 38 H 56" className="stroke-background/40" strokeWidth={2} />
      <path d="M 26 44 a 22 22 0 0 0 44 0" fill="none" className="stroke-foreground" {...sw} />
      <path d="M 48 66 V 82 M 36 84 H 60" className="stroke-foreground" {...sw} />
    </>
  ),
  "smart-bulb": (
    <>
      <path d="M 48 10 a 24 24 0 0 0 -14 43 c 3 3, 4 6, 4 10 h 20 c 0 -4, 1 -7, 4 -10 A 24 24 0 0 0 48 10 Z" className="fill-warning stroke-foreground" {...sw} />
      <rect x={38} y={66} width={20} height={14} rx={3} className="fill-muted-foreground" />
      <path d="M 44 86 H 52" className="stroke-foreground" {...sw} />
      <path d="M 40 44 l 8 -12 8 12" fill="none" className="stroke-foreground/50" {...sw} />
      <path d="M 78 18 a 10 10 0 0 1 6 6 M 80 10 a 18 18 0 0 1 10 10" fill="none" className="stroke-accent" {...sw} />
    </>
  ),
  "smart-lock": (
    <>
      <rect x={22} y={10} width={52} height={76} rx={10} className={ink} />
      <rect x={30} y={18} width={36} height={24} rx={4} className={glass} />
      <text x={48} y={35} textAnchor="middle" className="fill-success font-mono text-[11px] font-bold">
        ****
      </text>
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={36 + c * 12} cy={52 + r * 10} r={3} className="fill-background/60" />),
      )}
    </>
  ),
  keyboard: (
    <>
      <rect x={6} y={26} width={84} height={44} rx={6} className={ink} />
      {[0, 1, 2].map((r) =>
        Array.from({ length: 8 }).map((_, c) => <rect key={`${r}${c}`} x={12 + c * 9.6} y={32 + r * 10} width={7} height={7} rx={1.5} className="fill-background/70" />),
      )}
      <rect x={26} y={62} width={44} height={5} rx={2} className="fill-background/70" />
    </>
  ),
  mouse: (
    <>
      <rect x={28} y={16} width={40} height={66} rx={20} className={body} {...sw} />
      <path d="M 48 16 V 40 M 28 40 H 68" className="stroke-foreground" strokeWidth={2} />
      <rect x={45} y={22} width={6} height={12} rx={3} className="fill-primary" />
      <path d="M 48 16 C 48 8, 60 6, 64 2" fill="none" className="stroke-foreground" strokeWidth={2} />
    </>
  ),
  atm: (
    <>
      <rect x={16} y={8} width={64} height={80} rx={6} className="fill-muted-foreground" />
      <rect x={24} y={16} width={48} height={28} rx={3} className={glass} />
      <text x={48} y={34} textAnchor="middle" className="fill-foreground text-[11px] font-bold">
        ATM
      </text>
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={26 + c * 10} y={50 + r * 9} width={7} height={6} rx={1} className="fill-background/70" />))}
      <rect x={60} y={52} width={12} height={4} rx={1} className={ink} />
      <rect x={56} y={72} width={18} height={6} rx={2} className={ink} />
      <rect x={60} y={76} width={10} height={10} rx={1} className="fill-success" />
    </>
  ),
  barcode: (
    <>
      <rect x={10} y={20} width={76} height={56} rx={6} className="fill-card stroke-foreground" {...sw} />
      {[16, 20, 23, 28, 31, 36, 40, 42, 47, 52, 55, 60, 63, 68, 72, 76].map((x, k) => (
        <rect key={x} x={x} y={28} width={k % 3 ? 2 : 3.5} height={34} className={ink} />
      ))}
      <rect x={10} y={44} width={76} height={2.5} className="fill-danger">
        <animate attributeName="opacity" values="1;0.2;1" dur="1.2s" repeatCount="indefinite" />
      </rect>
    </>
  ),
  gps: (
    <>
      <path d="M 48 88 C 48 88, 18 56, 18 36 a 30 30 0 0 1 60 0 C 78 56, 48 88, 48 88 Z" className="fill-danger stroke-foreground" {...sw} />
      <circle cx={48} cy={36} r={11} className="fill-card" />
      <circle cx={48} cy={36} r={4} className="fill-danger" />
    </>
  ),
  car: (
    <>
      <path d="M 10 62 V 50 L 22 34 H 66 L 80 50 H 86 V 62 Z" className="fill-primary/70 stroke-foreground" {...sw} />
      <path d="M 28 38 H 46 V 50 H 20 Z M 50 38 H 64 L 74 50 H 50 Z" className="fill-primary/20" />
      <circle cx={28} cy={64} r={8} className={ink} />
      <circle cx={68} cy={64} r={8} className={ink} />
      <circle cx={28} cy={64} r={3} className="fill-muted" />
      <circle cx={68} cy={64} r={3} className="fill-muted" />
    </>
  ),
  "cnc-machine": (
    <>
      <rect x={8} y={14} width={80} height={70} rx={6} className="fill-muted stroke-foreground" {...sw} />
      <rect x={14} y={22} width={68} height={6} rx={2} className={ink} />
      <rect x={42} y={28} width={12} height={22} rx={2} className="fill-muted-foreground" />
      <path d="M 48 50 l -3 8 h 6 z" className="fill-accent" />
      <rect x={20} y={62} width={56} height={10} rx={2} className="fill-warning/70" />
      <rect x={64} y={32} width={14} height={20} rx={2} className={glass} />
    </>
  ),
  "ecg-monitor": (
    <>
      <rect x={10} y={14} width={76} height={56} rx={6} className={ink} />
      <rect x={16} y={20} width={64} height={44} rx={3} className="fill-success/10" />
      <path d="M 18 44 H 32 L 38 28 L 46 58 L 52 40 L 56 44 H 78" fill="none" className="stroke-success" {...sw} />
      <rect x={40} y={70} width={16} height={10} className="fill-muted-foreground" />
      <rect x={28} y={80} width={40} height={6} rx={3} className="fill-muted-foreground" />
    </>
  ),
  "wifi-signal": (
    <>
      <path d="M 12 40 a 50 50 0 0 1 72 0 M 24 52 a 34 34 0 0 1 48 0 M 36 64 a 18 18 0 0 1 24 0" fill="none" className="stroke-primary" strokeWidth={6} strokeLinecap="round" />
      <circle cx={48} cy={76} r={6} className="fill-primary" />
    </>
  ),
  bluetooth: (
    <>
      <circle cx={48} cy={48} r={38} className="fill-primary" />
      <path d="M 36 34 L 60 58 L 48 70 V 26 L 60 38 L 36 62" fill="none" className="stroke-background" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
    </>
  ),
  "solar-panel": (
    <>
      <path d="M 10 60 L 24 20 H 86 L 72 60 Z" className="fill-primary/60 stroke-foreground" {...sw} />
      <path d="M 30 20 L 18 60 M 50 20 L 38 60 M 70 20 L 58 60 M 15 46 H 77 M 20 33 H 82" className="stroke-background/60" strokeWidth={1.5} />
      <path d="M 44 60 V 84 M 32 84 H 56" className="stroke-foreground" {...sw} />
    </>
  ),
  calculator: (
    <>
      <rect x={22} y={8} width={52} height={80} rx={8} className={ink} />
      <rect x={28} y={14} width={40} height={18} rx={3} className="fill-success/20" />
      <text x={64} y={28} textAnchor="end" className="fill-success font-mono text-[12px] font-bold">
        1011
      </text>
      {[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={30 + c * 13} y={38 + r * 12} width={10} height={9} rx={2} className={c === 2 && r === 3 ? "fill-accent" : "fill-background/70"} />))}
    </>
  ),
  chip: (
    <>
      <rect x={22} y={22} width={52} height={52} rx={6} className={ink} />
      <rect x={34} y={34} width={28} height={28} rx={3} className="fill-muted-foreground" />
      {[28, 38, 48, 58, 68].map((p) => (
        <g key={p}>
          <rect x={p - 2} y={12} width={4} height={10} className="fill-warning" />
          <rect x={p - 2} y={74} width={4} height={10} className="fill-warning" />
          <rect x={12} y={p - 2} width={10} height={4} className="fill-warning" />
          <rect x={74} y={p - 2} width={10} height={4} className="fill-warning" />
        </g>
      ))}
    </>
  ),
  "led-display": (
    <>
      <rect x={8} y={22} width={80} height={52} rx={8} className={ink} />
      {["8", "4", "2", "1"].map((d, k) => (
        <text key={k} x={22 + k * 18} y={58} textAnchor="middle" className="fill-danger font-mono text-[26px] font-bold">
          {[1, 2, 7, 5][k]}
        </text>
      ))}
    </>
  ),
};

export const PICTURE_IDS = Object.keys(P);

/** One drawing from the library, square, sized by its container (className). */
export function Picture({ id, className }: { id: string; className?: string }) {
  const node = P[id];
  if (!node) return null;
  return (
    <svg viewBox="0 0 96 96" className={className} role="img" aria-hidden>
      {node}
    </svg>
  );
}
