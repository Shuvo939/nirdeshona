import { Device, FigFrame } from "./frame";

type Pt = [number, number];

function Topo({ title, nodes, links, hub, ox }: { title: string; nodes: Pt[]; links: [number, number][]; hub?: Pt; ox: number }) {
  return (
    <g transform={`translate(${ox} 0)`}>
      <rect x={4} y={4} width={196} height={190} rx={16} className="fill-card stroke-border" strokeWidth={1} />
      <text x={102} y={28} textAnchor="middle" className="fill-foreground text-[13px] font-bold">{title}</text>
      {links.map(([a, b], i) => {
        const A = a < 0 ? hub! : nodes[a];
        const B = b < 0 ? hub! : nodes[b];
        return <line key={i} x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} className="stroke-muted-foreground" strokeWidth={2} />;
      })}
      {hub && <rect x={hub[0] - 15} y={hub[1] - 11} width={30} height={22} rx={6} className="fill-foreground" />}
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 12} y={y - 9} width={24} height={18} rx={4} className="fill-background stroke-foreground" strokeWidth={1.8} />
          <line x1={x - 5} y1={y + 12} x2={x + 5} y2={y + 12} className="stroke-foreground" strokeWidth={2} />
        </g>
      ))}
    </g>
  );
}

/** Bus, star, ring, mesh and tree side by side. */
export function Topologies() {
  const ring: Pt[] = [0, 1, 2, 3, 4].map((i) => [102 + 58 * Math.cos((i / 5) * 2 * Math.PI - Math.PI / 2), 112 + 58 * Math.sin((i / 5) * 2 * Math.PI - Math.PI / 2)]);
  const mesh: Pt[] = [0, 1, 2, 3].map((i) => [102 + 56 * Math.cos((i / 4) * 2 * Math.PI + Math.PI / 4), 112 + 56 * Math.sin((i / 4) * 2 * Math.PI + Math.PI / 4)]);
  return (
    <FigFrame caption="নেটওয়ার্ক টপোলজি — কম্পিউটারগুলো কীভাবে জোড়া" legend={[["bg-foreground", "হাব/সুইচ বা মূল সংযোগ"]]}>
      <div className="nd-scroll-thin overflow-x-auto">
        <svg viewBox="0 0 1040 200" className="h-auto w-full min-w-[720px]" role="img" aria-label="বাস, স্টার, রিং, মেশ ও ট্রি টপোলজি">
          <g>
            <Topo title="বাস" ox={0} nodes={[[40, 80], [90, 150], [140, 80], [175, 150]]} links={[]} />
            <line x1={20} y1={115} x2={190} y2={115} className="stroke-foreground" strokeWidth={4} strokeLinecap="round" />
            {[[40, 89], [90, 141], [140, 89], [175, 141]].map(([x, y], i) => (
              <line key={i} x1={x} y1={y} x2={x} y2={115} className="stroke-muted-foreground" strokeWidth={2} />
            ))}
          </g>
          <Topo title="স্টার" ox={208} hub={[102, 112]} nodes={[[40, 62], [164, 62], [40, 166], [164, 166], [102, 172]]} links={[[0, -1], [1, -1], [2, -1], [3, -1], [4, -1]]} />
          <Topo title="রিং" ox={416} nodes={ring} links={[[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]} />
          <Topo title="মেশ" ox={624} nodes={mesh} links={[[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]]} />
          <Topo title="ট্রি" ox={832} nodes={[[102, 54], [52, 110], [152, 110], [30, 166], [74, 166], [152, 166]]} links={[[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]]} />
        </svg>
      </div>
    </FigFrame>
  );
}

/** Hub, switch and router: who gets a message. */
export function NetDevices() {
  return (
    <FigFrame caption="হাব, সুইচ ও রাউটার — একটি বার্তা কার কাছে যায়" legend={[["bg-foreground", "বার্তা যার কাছে যায়"], ["bg-muted-foreground", "যে পায় না"]]}>
      <svg viewBox="0 0 660 260" className="h-auto w-full min-w-[600px]" role="img" aria-label="হাব, সুইচ ও রাউটারের পার্থক্য">
        {[
          { x: 10, name: "হাব", sub: "সবাইকে পাঠায়", to: [true, true, true] },
          { x: 230, name: "সুইচ", sub: "MAC দেখে শুধু প্রাপককে", to: [false, true, false] },
          { x: 450, name: "রাউটার", sub: "IP দেখে অন্য নেটওয়ার্কে", to: [false, false, true] },
        ].map((d) => (
          <g key={d.name}>
            <Device x={d.x + 60} y={20} w={80} h={44} label="A" sub="প্রেরক" />
            <line x1={d.x + 100} y1={64} x2={d.x + 100} y2={104} className="stroke-foreground" strokeWidth={3} />
            <Device x={d.x + 40} y={104} w={120} h={48} label={d.name} dark />
            {[0, 1, 2].map((k) => {
              const tx = d.x + 20 + k * 80;
              const on = d.to[k];
              return (
                <g key={k}>
                  <line x1={d.x + 100} y1={152} x2={tx + 20} y2={194} className={on ? "stroke-foreground" : "stroke-muted-foreground"} strokeWidth={on ? 3 : 1.5} strokeDasharray={on ? "" : "4 4"} />
                  <rect x={tx} y={194} width={40} height={30} rx={6} className={on ? "fill-foreground" : "fill-muted"} />
                  <text x={tx + 20} y={214} textAnchor="middle" className={on ? "fill-background text-[12px] font-bold" : "fill-muted-foreground text-[12px] font-bold"}>
                    {d.name === "রাউটার" && k === 2 ? "Net2" : ["B", "C", "D"][k]}
                  </text>
                  {on && (
                    <circle r={5} className="fill-success">
                      <animateMotion dur="1.6s" repeatCount="indefinite" path={`M ${d.x + 100} 64 L ${d.x + 100} 152 L ${tx + 20} 194`} />
                    </circle>
                  )}
                </g>
              );
            })}
            <text x={d.x + 100} y={248} textAnchor="middle" className="fill-muted-foreground text-[11px]">{d.sub}</text>
          </g>
        ))}
      </svg>
    </FigFrame>
  );
}

/** IaaS, PaaS, SaaS: who manages which layer. */
export function CloudModels() {
  const layers = ["অ্যাপ্লিকেশন", "ডেটা", "রানটাইম", "অপারেটিং সিস্টেম", "সার্ভার ও স্টোরেজ", "নেটওয়ার্ক"];
  const cols = [
    { name: "IaaS", ex: "উদাহরণ: AWS EC2", you: 4 },
    { name: "PaaS", ex: "উদাহরণ: Google App Engine", you: 2 },
    { name: "SaaS", ex: "উদাহরণ: Gmail, Google Docs", you: 0 },
  ];
  return (
    <FigFrame caption="ক্লাউড সেবার ধরন — কোন অংশ তুমি সামলাও, কোনটা সেবাদাতা" legend={[["bg-foreground", "তুমি সামলাও"], ["bg-success", "সেবাদাতা সামলায়"]]}>
      <svg viewBox="0 0 640 330" className="h-auto w-full min-w-[600px]" role="img" aria-label="IaaS, PaaS ও SaaS">
        {cols.map((c, ci) => (
          <g key={c.name} transform={`translate(${16 + ci * 208} 0)`}>
            <text x={92} y={22} textAnchor="middle" className="fill-foreground text-[16px] font-bold">{c.name}</text>
            {layers.map((l, li) => {
              const mine = li < c.you;
              return (
                <g key={l}>
                  <rect x={0} y={36 + li * 44} width={184} height={38} rx={9} className={mine ? "fill-foreground" : "fill-success"} />
                  <text x={92} y={60 + li * 44} textAnchor="middle" className="fill-background text-[12px] font-semibold">{l}</text>
                </g>
              );
            })}
            <text x={92} y={318} textAnchor="middle" className="fill-muted-foreground text-[11px]">{c.ex}</text>
          </g>
        ))}
      </svg>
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
              <text x={c.cx} y={c.cy + 30} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">{c.f}</text>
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
        <svg viewBox="0 0 300 240" className="h-auto w-full" role="img" aria-label="পিয়ার-টু-পিয়ার নেটওয়ার্ক">
          <text x={150} y={18} textAnchor="middle" className="fill-foreground text-[14px] font-bold">পিয়ার-টু-পিয়ার</text>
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
