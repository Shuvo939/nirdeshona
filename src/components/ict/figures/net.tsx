import { Device, FigFrame } from "./frame";

type Pt = [number, number];

function Topo({ title, nodes, links, hub, bus }: { title: string; nodes: Pt[]; links: [number, number][]; hub?: Pt; bus?: boolean }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-2">
      <p className="text-center text-[15px] font-bold">{title}</p>
      <svg viewBox="14 36 176 152" className="h-auto w-full" role="img" aria-label={`${title} টপোলজি`}>
        {bus && <line x1={20} y1={115} x2={184} y2={115} className="stroke-foreground" strokeWidth={4} strokeLinecap="round" />}
        {bus && nodes.map(([x, y], i) => <line key={i} x1={x} y1={y} x2={x} y2={115} className="stroke-muted-foreground" strokeWidth={2} />)}
        {links.map(([a, b], i) => {
          const A = a < 0 ? hub! : nodes[a];
          const B = b < 0 ? hub! : nodes[b];
          return <line key={i} x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} className="stroke-muted-foreground" strokeWidth={2} />;
        })}
        {hub && <rect x={hub[0] - 17} y={hub[1] - 12} width={34} height={24} rx={7} className="fill-foreground" />}
        {nodes.map(([x, y], i) => (
          <g key={i}>
            <rect x={x - 14} y={y - 10} width={28} height={20} rx={5} className="fill-background stroke-foreground" strokeWidth={2} />
            <line x1={x - 6} y1={y + 13} x2={x + 6} y2={y + 13} className="stroke-foreground" strokeWidth={2.5} />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Bus, star, ring, mesh and tree: small drawings, two to a row on phones. */
export function Topologies() {
  const around = (n: number, r: number, from: number): Pt[] => Array.from({ length: n }, (_, i) => [102 + r * Math.cos((i / n) * 2 * Math.PI + from), 112 + r * Math.sin((i / n) * 2 * Math.PI + from)].map((v) => Math.round(v * 10) / 10) as Pt);
  return (
    <FigFrame caption="নেটওয়ার্ক টপোলজি: কম্পিউটারগুলো কীভাবে জোড়া" legend={[["bg-foreground", "হাব, সুইচ বা মূল তার"]]}>
      <div className="mx-auto grid max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-3">
        <Topo title="বাস" bus nodes={[[40, 70], [85, 158], [125, 70], [168, 158]]} links={[]} />
        <Topo title="স্টার" hub={[102, 112]} nodes={[[38, 62], [166, 62], [38, 162], [166, 162], [102, 166]]} links={[[0, -1], [1, -1], [2, -1], [3, -1], [4, -1]]} />
        <Topo title="রিং" nodes={around(5, 60, -Math.PI / 2)} links={[[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]} />
        <Topo title="মেশ" nodes={around(4, 72, Math.PI / 4)} links={[[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]]} />
        <Topo title="ট্রি" nodes={[[102, 54], [58, 110], [146, 110], [32, 166], [84, 166], [146, 166]]} links={[[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]]} />
      </div>
    </FigFrame>
  );
}

/** IaaS, PaaS, SaaS: who manages which layer. */
export function CloudModels() {
  const layers = ["অ্যাপ্লিকেশন", "ডেটা", "রানটাইম", "অপারেটিং সিস্টেম", "সার্ভার ও স্টোরেজ", "নেটওয়ার্ক"];
  const cols = [
    { name: "IaaS", ex: "AWS EC2", you: 4 },
    { name: "PaaS", ex: "Google App Engine", you: 2 },
    { name: "SaaS", ex: "Gmail, Google Docs", you: 0 },
  ];
  return (
    <FigFrame caption="ক্লাউড সেবার ধরন: কোন অংশ তুমি সামলাও, কোনটা সেবাদাতা" legend={[["bg-foreground", "তুমি সামলাও"], ["bg-success", "সেবাদাতা সামলায়"]]}>
      <div className="mx-auto grid max-w-2xl grid-cols-3 gap-1.5 sm:gap-3">
        {cols.map((c) => (
          <div key={c.name} className="flex flex-col gap-1.5">
            <p className="text-center text-base font-bold">{c.name}</p>
            {layers.map((l, i) => (
              <p key={l} className={`grid min-h-11 place-items-center rounded-xl px-1 text-center text-[12.5px] font-semibold leading-tight text-background sm:text-sm ${i < c.you ? "bg-foreground" : "bg-success"}`}>{l}</p>
            ))}
            <p className="text-center text-[12.5px] leading-snug text-muted-foreground">যেমন {c.ex}</p>
          </div>
        ))}
      </div>
    </FigFrame>
  );
}

/** A cellular network: hexagon cells, a tower in each, a phone travelling through with handover. */
export function CellNetwork() {
  const R = 52;
  const hex = (cx: number, cy: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const a = (Math.PI / 3) * k;
      return `${(cx + R * Math.cos(a)).toFixed(1)},${(cy + R * Math.sin(a)).toFixed(1)}`;
    }).join(" ");
  const cells = [
    { cx: 70, cy: 120, f: "f1" },
    { cx: 148, cy: 75, f: "f2" },
    { cx: 148, cy: 165, f: "f3" },
    { cx: 226, cy: 120, f: "f1" },
    { cx: 304, cy: 75, f: "f2" },
    { cx: 304, cy: 165, f: "f3" },
  ];
  const route = "M 30 100 L 340 100";
  // The phone moves along y=100 through cells 0 → 1 → 3 → 4; these are the time windows it spends in each.
  const active = [
    [0, 0.255],
    [0.255, 0.506],
    [-1, -1],
    [0.506, 0.758],
    [0.758, 0.999],
    [-1, -1],
  ];
  return (
    <FigFrame caption="সেলুলার নেটওয়ার্ক — প্রতিটি সেলে একটি টাওয়ার (BTS); চলতে চলতে কল এক সেল থেকে আরেক সেলে যায় (হ্যান্ডওভার)। একই রঙের সেল একই ফ্রিকোয়েন্সি আবার ব্যবহার করে।">
      <svg viewBox="0 0 370 250" className="mx-auto h-auto w-full max-w-xl" role="img" aria-label="সেলুলার নেটওয়ার্ক ও হ্যান্ডওভার">
        {cells.map((c, i) => {
          const [a, b] = active[i];
          return (
            <g key={i}>
              <polygon points={hex(c.cx, c.cy)} className={c.f === "f1" ? "fill-success/15 stroke-border" : c.f === "f2" ? "fill-accent/10 stroke-border" : "fill-muted stroke-border"} strokeWidth={1.5} />
              {a >= 0 && (
                <polygon points={hex(c.cx, c.cy)} fill="none" className="stroke-foreground" strokeWidth={3} opacity={0}>
                  <animate attributeName="opacity" dur="8s" repeatCount="indefinite" calcMode="discrete" keyTimes={a === 0 ? `0;${b};1` : `0;${a};${b};1`} values={a === 0 ? "1;0;0" : "0;1;0;0"} />
                </polygon>
              )}
              <path d={`M ${c.cx} ${c.cy - 4} l -6 18 h 12 z`} className="fill-foreground" />
              <circle cx={c.cx} cy={c.cy - 8} r={3} className="fill-foreground" />
              <text x={c.cx} y={c.cy + 30} textAnchor="middle" className="fill-muted-foreground text-[12px] font-bold">{c.f}</text>
            </g>
          );
        })}
        <g>
          <rect x={-8} y={-13} width={16} height={26} rx={4} className="fill-foreground stroke-background" strokeWidth={1.5} />
          <rect x={-5} y={-9} width={10} height={14} rx={1.5} className="fill-success" />
          <animateMotion dur="8s" repeatCount="indefinite" path={route} />
        </g>
        <text x={185} y={240} textAnchor="middle" className="fill-foreground text-[12px] font-bold">মোটা দাগের সেল = এখন যে টাওয়ার কল সামলাচ্ছে</text>
      </svg>
    </FigFrame>
  );
}

/** Peer-to-peer beside client-server. */
export function P2pCs() {
  const ring = [0, 1, 2, 3, 4].map((k) => {
    const a = (Math.PI * 2 * k) / 5 - Math.PI / 2;
    return [150 + 85 * Math.cos(a), 115 + 80 * Math.sin(a)] as const;
  });
  return (
    <FigFrame caption="পিয়ার-টু-পিয়ারে সবাই সমান; ক্লায়েন্ট-সার্ভারে একটি সার্ভার সবাইকে সেবা দেয়">
      <div className="grid gap-3 sm:grid-cols-2">
        <svg viewBox="0 -10 300 240" className="h-auto w-full" role="img" aria-label="পিয়ার-টু-পিয়ার নেটওয়ার্ক">
          <text x={150} y={6} textAnchor="middle" className="fill-foreground text-[14px] font-bold">পিয়ার-টু-পিয়ার</text>
          {ring.flatMap(([x1, y1], i) => ring.slice(i + 1).map(([x2, y2], j) => <line key={`${i}-${j}`} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-border" strokeWidth={1.5} />))}
          <circle r={4} className="fill-accent">
            <animateMotion dur="2.4s" repeatCount="indefinite" path={`M ${ring[0][0]} ${ring[0][1]} L ${ring[2][0]} ${ring[2][1]}`} />
          </circle>
          <circle r={4} className="fill-success">
            <animateMotion dur="2.4s" begin="-1.2s" repeatCount="indefinite" path={`M ${ring[3][0]} ${ring[3][1]} L ${ring[1][0]} ${ring[1][1]}`} />
          </circle>
          {ring.map(([x, y], i) => (
            <Device key={i} x={x - 26} y={y - 16} w={52} h={32} label={`PC${i + 1}`} />
          ))}
        </svg>
        <svg viewBox="0 0 300 240" className="h-auto w-full" role="img" aria-label="ক্লায়েন্ট-সার্ভার নেটওয়ার্ক">
          <text x={150} y={18} textAnchor="middle" className="fill-foreground text-[14px] font-bold">ক্লায়েন্ট-সার্ভার</text>
          {[0, 1, 2, 3].map((k) => {
            const x = 40 + k * 73;
            const d = `M 150 92 L ${x} 175`;
            return (
              <g key={k}>
                <path d={d} className="stroke-border" strokeWidth={1.5} />
                <circle r={4} className="fill-success">
                  <animateMotion dur="2s" begin={`-${k * 0.5}s`} repeatCount="indefinite" path={d} />
                </circle>
              </g>
            );
          })}
          <Device x={100} y={44} w={100} h={48} label="সার্ভার" sub="সেবা দেয়" dark />
          {[0, 1, 2, 3].map((k) => (
            <Device key={k} x={40 + k * 73 - 30} y={175} w={60} h={40} label="ক্লায়েন্ট" />
          ))}
        </svg>
      </div>
    </FigFrame>
  );
}
