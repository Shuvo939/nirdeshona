/*
 * Networking for the HSC ICT labs (chapter 2): IPv4 addresses and subnets, and the properties of
 * the five textbook topologies — how many links they need and who can still talk when one link or
 * device fails. Pure — tested in net.test.ts.
 */

export function parseIp(s: string): number | null {
  const p = s.trim().split(".");
  if (p.length !== 4) return null;
  let n = 0;
  for (const x of p) {
    if (!/^\d{1,3}$/.test(x) || Number(x) > 255) return null;
    n = n * 256 + Number(x);
  }
  return n >>> 0;
}

export const ipStr = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
export const ipBits = (n: number) => [24, 16, 8, 0].map((s) => ((n >>> s) & 255).toString(2).padStart(8, "0")).join(".");

/** Class of an address as the textbook lists them (classful view, for learning). */
export function ipClass(n: number): "A" | "B" | "C" | "D" | "E" {
  const a = n >>> 24;
  return a < 128 ? "A" : a < 192 ? "B" : a < 224 ? "C" : a < 240 ? "D" : "E";
}

export function isPrivate(n: number): boolean {
  const a = n >>> 24;
  const b = (n >>> 16) & 255;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

export type Subnet = { network: string; broadcast: string; mask: string; first: string; last: string; hosts: number; prefix: number; cls: string; private: boolean; ipBits: string; maskBits: string };

/** Everything about ip/prefix (e.g. 192.168.1.10/24). */
export function subnet(ip: string, prefix: number): Subnet | null {
  const n = parseIp(ip);
  if (n === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (n & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const hosts = prefix >= 31 ? (prefix === 31 ? 2 : 1) : 2 ** (32 - prefix) - 2;
  return {
    network: ipStr(network),
    broadcast: ipStr(broadcast),
    mask: ipStr(mask),
    first: ipStr(prefix >= 31 ? network : network + 1),
    last: ipStr(prefix >= 31 ? broadcast : broadcast - 1),
    hosts,
    prefix,
    cls: ipClass(n),
    private: isPrivate(n),
    ipBits: ipBits(n),
    maskBits: ipBits(mask),
  };
}

/** Same network? (two devices talk directly only when this is true) */
export function sameNetwork(a: string, b: string, prefix: number): boolean {
  const x = subnet(a, prefix);
  const y = subnet(b, prefix);
  return !!x && !!y && x.network === y.network;
}

/* ---------- topologies ---------- */

export type Topology = "bus" | "star" | "ring" | "mesh" | "tree";
export const TOPOLOGIES: Topology[] = ["bus", "star", "ring", "mesh", "tree"];

export const TOPOLOGY_INFO: Record<Topology, { bn: string; pros: string[]; cons: string[] }> = {
  bus: { bn: "বাস টপোলজি", pros: ["কম তার লাগে, খরচ কম", "নতুন কম্পিউটার যোগ করা সহজ"], cons: ["মূল তার (ব্যাকবোন) নষ্ট হলে পুরো নেটওয়ার্ক বন্ধ", "কম্পিউটার বাড়লে গতি কমে, সমস্যা খোঁজা কঠিন"] },
  star: { bn: "স্টার টপোলজি", pros: ["একটি কম্পিউটার বা তার নষ্ট হলে বাকিরা চলে", "সমস্যা খোঁজা ও নতুন কম্পিউটার যোগ সহজ"], cons: ["কেন্দ্রের হাব/সুইচ নষ্ট হলে পুরো নেটওয়ার্ক বন্ধ", "বাসের চেয়ে বেশি তার লাগে"] },
  ring: { bn: "রিং টপোলজি", pros: ["ডেটা একদিকে ঘোরে, সংঘর্ষ (collision) কম", "সব কম্পিউটার সমান সুযোগ পায়"], cons: ["একটি সংযোগ বা কম্পিউটার নষ্ট হলে (একমুখী রিংয়ে) পুরো নেটওয়ার্ক বিঘ্নিত", "নতুন কম্পিউটার যোগ করতে রিং ভাঙতে হয়"] },
  mesh: { bn: "মেশ টপোলজি", pros: ["প্রতিটি কম্পিউটার সরাসরি যুক্ত — একটি পথ নষ্ট হলেও বিকল্প পথ থাকে", "খুব নির্ভরযোগ্য ও নিরাপদ"], cons: ["অনেক তার ও পোর্ট লাগে — n(n−1)/2টি সংযোগ", "খরচ ও স্থাপন জটিলতা বেশি"] },
  tree: { bn: "ট্রি টপোলজি", pros: ["স্তরে স্তরে সাজানো — বড় প্রতিষ্ঠানে বিভাগ অনুযায়ী ভাগ করা সহজ", "নেটওয়ার্ক বাড়ানো সহজ"], cons: ["মূল (রুট) সংযোগ নষ্ট হলে নিচের সব শাখা বিচ্ছিন্ন", "বেশি তার লাগে, ব্যবস্থাপনা জটিল"] },
};

/** `fragile`: a bus — a break anywhere on the backbone stops the whole network (no termination, signals reflect). */
export type Graph = { nodes: string[]; links: [string, string][]; hub?: string; fragile?: boolean };

/** The topology with n computers (plus the hub/switch, or the bus backbone treated as one link set). */
export function build(t: Topology, n: number): Graph {
  const pcs = Array.from({ length: n }, (_, i) => `PC${i + 1}`);
  switch (t) {
    case "bus":
      // A backbone: each PC taps it; modelled as a chain of backbone segments B1..Bn.
      return {
        nodes: [...pcs, ...pcs.map((_, i) => `B${i + 1}`)],
        links: [...pcs.map((p, i) => [p, `B${i + 1}`] as [string, string]), ...pcs.slice(1).map((_, i) => [`B${i + 1}`, `B${i + 2}`] as [string, string])],
        fragile: true,
      };
    case "star":
      return { nodes: ["SW", ...pcs], links: pcs.map((p) => ["SW", p]), hub: "SW" };
    case "ring":
      return { nodes: pcs, links: pcs.map((p, i) => [p, pcs[(i + 1) % n]] as [string, string]) };
    case "mesh": {
      const links: [string, string][] = [];
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) links.push([pcs[i], pcs[j]]);
      return { nodes: pcs, links };
    }
    case "tree": {
      // Root switch → two branch switches → PCs split between them.
      const half = Math.ceil(n / 2);
      return {
        nodes: ["ROOT", "S1", "S2", ...pcs],
        links: [["ROOT", "S1"], ["ROOT", "S2"], ...pcs.map((p, i) => [i < half ? "S1" : "S2", p] as [string, string])],
        hub: "ROOT",
      };
    }
  }
}

/** Number of PC pairs that can still reach each other, with some links or nodes removed. */
export function reachablePairs(g: Graph, cut: { links?: number[]; nodes?: string[] } = {}, oneWayRing = false): { ok: number; total: number } {
  const dead = new Set(cut.nodes ?? []);
  const all = g.nodes.filter((x) => x.startsWith("PC")).length;
  const backboneCut = (cut.links ?? []).some((i) => g.links[i]?.every((x) => x.startsWith("B"))) || [...dead].some((x) => x.startsWith("B"));
  if (g.fragile && backboneCut) return { ok: 0, total: (all * (all - 1)) / 2 };
  const links = g.links.filter((_, i) => !(cut.links ?? []).includes(i)).filter(([a, b]) => !dead.has(a) && !dead.has(b));
  const pcs = g.nodes.filter((x) => x.startsWith("PC") && !dead.has(x));
  const adj = new Map<string, string[]>();
  for (const [a, b] of links) {
    adj.set(a, [...(adj.get(a) ?? []), b]);
    if (!oneWayRing) adj.set(b, [...(adj.get(b) ?? []), a]);
  }
  let ok = 0;
  for (const s of pcs) {
    const seen = new Set([s]);
    const q = [s];
    while (q.length) for (const y of adj.get(q.shift()!) ?? []) if (!seen.has(y)) seen.add(y), q.push(y);
    for (const t of pcs) if (t !== s && seen.has(t)) ok++;
  }
  return { ok: oneWayRing ? ok : ok / 2, total: oneWayRing ? all * (all - 1) : (all * (all - 1)) / 2 };
}

/** Links a topology needs for n computers (mesh: n(n−1)/2). */
export const linksNeeded = (t: Topology, n: number) => (t === "mesh" ? (n * (n - 1)) / 2 : t === "ring" ? n : t === "star" ? n : t === "tree" ? n + 2 : n);

/* ---------- transmission ---------- */

/** Time to send `bytes` over `bps` (bits per second), ignoring delay. */
export const transferSeconds = (bytes: number, bps: number) => (bytes * 8) / bps;

/** Splits a network into 2^extra equal smaller ones (at most `max` listed). */
export function splitSubnet(ip: string, prefix: number, extra: number, max = 16): Subnet[] {
  const s = subnet(ip, prefix);
  if (!s || extra < 0 || prefix + extra > 30) return [];
  const base = parseIp(s.network)!;
  const size = 2 ** (32 - prefix - extra);
  return Array.from({ length: Math.min(max, 2 ** extra) }, (_, i) => subnet(ipStr(base + i * size), prefix + extra)!);
}

/** The same fault tried on a topology with n computers: links needed, and the share of pairs still talking after the worst single break. */
export function resilience(t: Topology, n: number, oneWayRing = false): { links: number; cable: number; node: number } {
  const g = build(t, n);
  const one = oneWayRing && t === "ring";
  const pct = (r: { ok: number; total: number }) => Math.round((r.ok / r.total) * 100);
  const cable = Math.min(...g.links.map((_, i) => pct(reachablePairs(g, { links: [i] }, one))));
  const node = Math.min(...g.nodes.filter((x) => !x.startsWith("B")).map((x) => pct(reachablePairs(g, { nodes: [x] }, one))));
  return { links: linksNeeded(t, n), cable, node };
}

/** Shortest way from one device to another over working links (`oneWay`: only in the direction each link is drawn). */
export function route(links: [string, string][], from: string, to: string, oneWay = false): string[] | null {
  const adj = new Map<string, string[]>();
  for (const [a, b] of links) {
    adj.set(a, [...(adj.get(a) ?? []), b]);
    if (!oneWay) adj.set(b, [...(adj.get(b) ?? []), a]);
  }
  const prev = new Map<string, string>([[from, ""]]);
  const q = [from];
  while (q.length) {
    const x = q.shift()!;
    if (x === to) break;
    for (const y of adj.get(x) ?? []) if (!prev.has(y)) prev.set(y, x), q.push(y);
  }
  if (!prev.has(to)) return null;
  const out = [to];
  while (out[0] !== from) out.unshift(prev.get(out[0])!);
  return out;
}

/** How many of all PC-to-PC messages cross each link ("a|b" as drawn), so the busiest one stands out. */
export function linkLoad(links: [string, string][], pcs: string[], oneWay = false): Record<string, number> {
  const load: Record<string, number> = {};
  for (const a of pcs)
    for (const b of pcs) {
      const r = a === b ? null : route(links, a, b, oneWay);
      r?.slice(1).forEach((y, i) => {
        const k = links.some(([p, q]) => p === r[i] && q === y) ? `${r[i]}|${y}` : `${y}|${r[i]}`;
        load[k] = (load[k] ?? 0) + 1;
      });
    }
  return load;
}
