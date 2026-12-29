"use client";

import { ArrowLeftRight, Pause, Play, Plus, X } from "@/components/icons";
import { useEffect, useMemo, useState } from "react";

import { ipBits, parseIp, sameNetwork, splitSubnet, subnet, transferSeconds } from "@/lib/ict/net";
import { cn } from "@/lib/utils";

import { Bench, label, PlayerBar, Seg, Slider, Tile, useBench, usePlayer, type Experiment } from "@/components/course-kit/bench";
import { chip, chipRow, field } from "./shared";

/* ---------- IP addresses ---------- */

type Ip = { ip: string; prefix: number; other: string; extra: number };
const IP_EXPERIMENTS: Experiment<Ip>[] = [
  { title: "প্রিফিক্স বাড়ালে", ask: "প্রিফিক্স ২৪ থেকে ২৫, ২৬, ২৭ করো। হোস্টের সংখ্যা কীভাবে বদলায়?", see: "প্রতি ১ বাড়ালে হোস্টের জায়গা অর্ধেক হয়: 254 → 126 → 62 → 30। একটি বিট হোস্টের ভাগ থেকে নেটওয়ার্কের ভাগে চলে যায়।", set: { ip: "192.168.1.130", prefix: 24, extra: 0 } },
  { title: "কাছের নাকি দূরের", ask: "192.168.1.20 আর 192.168.1.200 একই নেটওয়ার্কে? প্রিফিক্স ২৫ করে আবার দেখো।", see: "/24-এ দুটি একই নেটওয়ার্কে। /25-এ আলাদা: প্রথমটি 0–127, দ্বিতীয়টি 128–255 ভাগে। তখন কথা বলতে রাউটার লাগবে।", set: { ip: "192.168.1.20", other: "192.168.1.200", prefix: 24, extra: 0 } },
  { title: "নেটওয়ার্ক ভাগ করা", ask: "একটি স্কুলের ৪টি বিভাগের জন্য /24 নেটওয়ার্ক ভাগ করো। ভাগের বিট কত দিতে হয়? প্রতি ভাগে কয়টি যন্ত্র?", see: "২ বিট দিলে 2² = ৪ ভাগ, প্রতিটিতে 62টি যন্ত্র। ভাগ বাড়লে প্রতি ভাগে যন্ত্রের জায়গা কমে।", set: { ip: "192.168.1.0", prefix: 24, extra: 2 } },
];

/** IPv4: network and host bits, two addresses compared, and a network split into smaller ones. */
export function SubnetLab() {
  const bench = useBench<Ip>({ ip: "192.168.1.130", prefix: 24, other: "192.168.1.20", extra: 0 });
  const { ip, prefix, other, extra } = bench.s;
  const set = bench.set;
  const s = subnet(ip, prefix);
  const o = parseIp(other);
  const parts = s && extra ? splitSubnet(ip, prefix, extra) : [];
  const bitLine = (dots: string, name: string) => (
    <p className="nd-scroll-thin overflow-x-auto whitespace-nowrap font-mono text-sm">
      {[...dots.replace(/\./g, "")].map((b, i) => (
        <span key={i} className={cn(i < prefix ? "font-bold text-primary" : "text-muted-foreground", i % 8 === 7 && i < 31 && "mr-2")}>
          {b}
        </span>
      ))}
      <span className="ml-3 font-sans text-xs text-muted-foreground">{name}</span>
    </p>
  );
  return (
    <Bench lab="subnet" bench={bench} experiments={IP_EXPERIMENTS} reading={s ? [["IP", ip], ["প্রিফিক্স", `/${prefix}`], ["নেটওয়ার্ক", s.network], ["ব্রডকাস্ট", s.broadcast], ["হোস্ট", s.hosts]] : undefined}>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className={label}>IP ঠিকানা</span>
          <input value={ip} onChange={(e) => set({ ip: e.target.value.trim() })} inputMode="decimal" className={cn(field, "font-mono", !s && "border-danger")} />
        </label>
        <label className="block">
          <span className={label}>আরেকটি যন্ত্রের IP</span>
          <input value={other} onChange={(e) => set({ other: e.target.value.trim() })} inputMode="decimal" className={cn(field, "font-mono", o === null && "border-danger")} />
        </label>
        <Slider title="প্রিফিক্স (নেটওয়ার্কের বিট)" value={prefix} min={8} max={30} show={`/${prefix}`} onChange={(v) => set({ prefix: v, extra: Math.min(extra, 30 - v) })} />
      </div>
      {!s ? (
        <p className="mt-2 text-sm text-danger">সঠিক IPv4 ঠিকানা লেখো: চারটি অংশ, প্রতিটি 0 থেকে 255।</p>
      ) : (
        <>
          <div className="mt-3 flex flex-col gap-1 rounded-2xl bg-muted/60 p-3">
            {bitLine(s.ipBits, "প্রথম যন্ত্র")}
            {o !== null && bitLine(ipBits(o), "দ্বিতীয় যন্ত্র")}
            {bitLine(s.maskBits, "মাস্ক")}
            <span className="text-xs text-muted-foreground">গাঢ় {prefix} বিট নেটওয়ার্ক, বাকি {32 - prefix} বিট হোস্ট</span>
          </div>
          {o !== null && (
            <p className={cn("mt-2 rounded-xl px-3 py-2 text-sm font-semibold", sameNetwork(ip, other, prefix) ? "bg-success-soft" : "bg-warning-soft")}>
              {sameNetwork(ip, other, prefix) ? "দুটি যন্ত্র একই নেটওয়ার্কে, সরাসরি কথা বলতে পারে।" : `দুটি আলাদা নেটওয়ার্কে (${s.network} আর ${subnet(other, prefix)!.network}), মাঝে রাউটার লাগবে।`}
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Tile name="সাবনেট মাস্ক">{s.mask}</Tile>
            <Tile name="নেটওয়ার্ক ঠিকানা">{s.network}</Tile>
            <Tile name="ব্রডকাস্ট ঠিকানা">{s.broadcast}</Tile>
            <Tile name="মোট হোস্ট" on>{s.hosts.toLocaleString("en-US")}</Tile>
            <Tile name="প্রথম যন্ত্র">{s.first}</Tile>
            <Tile name="শেষ যন্ত্র">{s.last}</Tile>
            <Tile name="ক্লাস (পুরোনো নিয়মে)">{s.cls}</Tile>
            <Tile name="ধরন">{s.private ? "প্রাইভেট" : "পাবলিক"}</Tile>
          </div>
          <div className="mt-4 sm:max-w-sm">
            <Slider title="ছোট নেটওয়ার্কে ভাগ করো" value={extra} min={0} max={Math.min(6, 30 - prefix)} show={extra ? `${2 ** extra} ভাগ` : "ভাগ নেই"} onChange={(v) => set({ extra: v })} />
          </div>
          {parts.length > 0 && (
            <div className="nd-scroll-thin mt-2 max-h-72 overflow-auto rounded-2xl border border-border">
              <table className="w-full min-w-max text-sm">
                <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
                  <tr>{["ভাগ", "নেটওয়ার্ক", "যন্ত্রের ঠিকানা", "ব্রডকাস্ট", "হোস্ট"].map((h) => <th key={h} className="px-3 py-1.5">{h}</th>)}</tr>
                </thead>
                <tbody className="font-mono">
                  {parts.map((x, i) => (
                    <tr key={i} className={cn("border-t border-border/60", sameNetwork(ip, x.network, x.prefix) && "bg-warning-soft")}>
                      <td className="px-3 py-1.5">{i + 1}</td>
                      <td className="px-3 py-1.5">{x.network}/{x.prefix}</td>
                      <td className="px-3 py-1.5">{x.first} – {x.last}</td>
                      <td className="px-3 py-1.5">{x.broadcast}</td>
                      <td className="px-3 py-1.5">{x.hosts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {2 ** extra > parts.length && <p className="px-3 py-1.5 text-xs text-muted-foreground">প্রথম {parts.length}টি দেখানো হলো, মোট {2 ** extra}টি।</p>}
            </div>
          )}
        </>
      )}
    </Bench>
  );
}

/* ---------- transfer time ---------- */

const UNIT = { KB: 1, MB: 2, GB: 3 } as const;
const RATE = { bps: 1, Kbps: 1e3, Mbps: 1e6, Gbps: 1e9 } as const;
type Tx = { size: number; unit: keyof typeof UNIT; kilo: 1000 | 1024; speed: number; rate: keyof typeof RATE; users: number; loss: number };
const LINES = [
  { name: "ভয়েস ব্যান্ড", bps: 9600, show: "9600 bps" },
  { name: "2G", bps: 2e5, show: "200 Kbps" },
  { name: "3G", bps: 2e6, show: "2 Mbps" },
  { name: "4G", bps: 2e7, show: "20 Mbps" },
  { name: "ব্রডব্যান্ড", bps: 1e8, show: "100 Mbps" },
  { name: "5G বা ফাইবার", bps: 1e9, show: "1 Gbps" },
];
const FILES = [
  ["১টি ছবি", 3, "MB"],
  ["১টি গান", 5, "MB"],
  ["১ ঘণ্টার ভিডিও", 700, "MB"],
  ["১টি সিনেমা", 2, "GB"],
] as const;
const TX_EXPERIMENTS: Experiment<Tx>[] = [
  { title: "১০ Mbps-এ ১০ MB", ask: "১০ MB ফাইল, ১০ Mbps গতি। ১ সেকেন্ডেই শেষ হওয়ার কথা মনে হয়। আসলে কত লাগছে?", see: "৮ সেকেন্ড। MB-তে B মানে বাইট, Mbps-এ b মানে বিট। ১ বাইট = ৮ বিট, তাই আগে ৮ দিয়ে গুণ করতে হয়।", set: { size: 10, unit: "MB", kilo: 1000, speed: 10, rate: "Mbps", users: 1, loss: 0 } },
  { title: "একই লাইনে অনেকে", ask: "একা চালালে কত সময় লাগে দেখো। এবার ব্যবহারকারী ১০ জন করো।", see: "সময় ১০ গুণ হয়ে যায়, কারণ ব্যান্ডউইথ সবার মধ্যে ভাগ হয়। সন্ধ্যায় ইন্টারনেট ধীর লাগার একটি কারণ এটি।", set: { size: 100, unit: "MB", kilo: 1000, speed: 20, rate: "Mbps", users: 1, loss: 0 } },
  { title: "১০০০ না ১০২৪", ask: "১ GB-কে ১০০০ আর ১০২৪ দুই হিসাবে দেখো। কত বিটের পার্থক্য?", see: "১০২৪ ধরলে ১ GB প্রায় ৭.৪% বড়। তাই ৫১২ GB লেখা ডিস্ক কম্পিউটারে প্রায় ৪৭৭ GB দেখায়। অঙ্কে যেটি বলা থাকে সেটি ধরবে।", set: { size: 1, unit: "GB", kilo: 1000, speed: 100, rate: "Mbps", users: 1, loss: 0 } },
];
const human = (s: number) => (s < 1 ? `${(s * 1000).toFixed(s < 0.01 ? 2 : 0)} মিলিসেকেন্ড` : s < 120 ? `${Number(s.toFixed(1))} সেকেন্ড` : s < 7200 ? `${Number((s / 60).toFixed(1))} মিনিট` : s < 172800 ? `${Number((s / 3600).toFixed(1))} ঘণ্টা` : `${Number((s / 86400).toFixed(1))} দিন`);
const num = (v: string, max: number) => Math.max(0, Math.min(max, Number(v) || 0));

/** Bandwidth: any file over any speed, shared or lossy, with a race between the usual lines. */
export function TransferLab() {
  const bench = useBench<Tx>({ size: 5, unit: "MB", kilo: 1000, speed: 20, rate: "Mbps", users: 1, loss: 0 });
  const { size, unit, kilo, speed, rate, users, loss } = bench.s;
  const set = bench.set;
  const [race, setRace] = useState(false);
  const [clock, setClock] = useState(0);
  const bytes = size * kilo ** UNIT[unit];
  const mine = speed * RATE[rate];
  const real = (bps: number) => (bps / users) * (1 - loss / 100);
  const time = mine > 0 ? transferSeconds(bytes, real(mine)) : Infinity;
  const lanes = [{ name: "তোমার লাইন", bps: mine, show: `${speed} ${rate}` }, ...LINES].map((l) => ({ ...l, t: l.bps > 0 ? transferSeconds(bytes, real(l.bps)) : Infinity }));
  // The race runs so that your own line takes about five seconds on screen.
  const scale = Number.isFinite(time) && time > 0 ? time / 5 : 1;
  useEffect(() => {
    if (!race) return;
    const id = setInterval(() => setClock((c) => c + 0.1), 100);
    const stop = setTimeout(() => setRace(false), 10000);
    return () => {
      clearInterval(id);
      clearTimeout(stop);
    };
  }, [race]);
  const change = (p: Partial<Tx>) => {
    setRace(false);
    setClock(0);
    set(p);
  };

  return (
    <Bench lab="transfer" bench={bench} experiments={TX_EXPERIMENTS} reading={[["ফাইল", `${size} ${unit}`], ["গতি", `${speed} ${rate}`], ["ব্যবহারকারী", users], ["নষ্ট %", loss], ["সময়", human(time)]]}>
      <div className={chipRow}>
        {FILES.map(([n, v, u]) => (
          <button key={n} type="button" onClick={() => change({ size: v, unit: u })} className={chip(size === v && unit === u)}>{n}</button>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <span className={label}>ফাইলের আকার</span>
          <div className="flex gap-2">
            <input type="number" min={0} value={size} onChange={(e) => change({ size: num(e.target.value, 1e6) })} aria-label="ফাইলের আকার" className={cn(field, "min-w-0 flex-1 font-mono")} />
            <Seg value={unit} options={[["KB", "KB"], ["MB", "MB"], ["GB", "GB"]] as const} onChange={(u) => change({ unit: u })} />
          </div>
        </div>
        <div>
          <span className={label}>লাইনের গতি (ব্যান্ডউইথ)</span>
          <div className="flex gap-2">
            <input type="number" min={0} value={speed} onChange={(e) => change({ speed: num(e.target.value, 1e6) })} aria-label="গতি" className={cn(field, "min-w-0 flex-1 font-mono")} />
            <select value={rate} onChange={(e) => change({ rate: e.target.value as Tx["rate"] })} aria-label="গতির একক" className="h-11 rounded-2xl border border-border bg-card px-3 font-semibold">
              {Object.keys(RATE).map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
        </div>
        <Slider title="একই লাইনে কতজন" value={users} min={1} max={50} show={`${users} জন`} onChange={(v) => change({ users: v })} />
        <Slider title="পথে নষ্ট হয়, আবার পাঠাতে হয়" value={loss} min={0} max={90} step={5} show={`${loss}%`} onChange={(v) => change({ loss: v })} />
        <Seg title="১ KB কত বাইট ধরবে" value={kilo} options={[[1000, "১০০০"], [1024, "১০২৪"]] as const} onChange={(k) => change({ kilo: k })} />
      </div>
      <ol className="mt-4 flex flex-col gap-1.5 text-sm">
        <li className="break-words rounded-xl bg-muted/50 px-3 py-2">১. বাইট থেকে বিট: <span className="font-mono">{bytes.toLocaleString("en-US")} × 8 = <b>{(bytes * 8).toLocaleString("en-US")}</b> বিট</span></li>
        <li className="break-words rounded-xl bg-muted/50 px-3 py-2">
          ২. তোমার ভাগের গতি: <span className="font-mono">{mine.toLocaleString("en-US")}{users > 1 ? ` ÷ ${users}` : ""}{loss ? ` × ${(1 - loss / 100).toFixed(2)}` : ""} = <b>{Math.round(real(mine)).toLocaleString("en-US")}</b> bps</span>
        </li>
        <li className="rounded-xl bg-foreground px-3 py-2 text-background">৩. সময় = বিট ÷ গতি = <b>{Number.isFinite(time) ? human(time) : "কখনো শেষ হবে না"}</b></li>
      </ol>
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-sm font-bold">কোন লাইনে কত সময়</p>
        <button type="button" onClick={() => (race ? setRace(false) : (setClock(0), setRace(true)))} disabled={!Number.isFinite(time) || !bytes} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-40">
          {race ? <Pause className="size-4" /> : <Play className="size-4" />} {race ? "থামাও" : "দৌড় দেখাও"}
        </button>
      </div>
      <ul className="mt-2 flex flex-col gap-1.5">
        {lanes.map((l, i) => {
          const done = clock > 0 ? Math.min(100, ((clock * scale) / l.t) * 100) : 0;
          return (
            <li key={l.name} className={cn("rounded-2xl p-2.5", i ? "bg-muted/50" : "bg-warning-soft")}>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0"><b>{l.name}</b> <span className="text-muted-foreground">{l.show}</span></span>
                <span className="shrink-0 font-mono">{Number.isFinite(l.t) ? human(l.t) : "—"}</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-background">
                <div className={cn("h-2 rounded-full", done >= 100 ? "bg-success" : "bg-foreground")} style={{ width: `${done}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      {clock > 0 && <p className="mt-1.5 text-xs text-muted-foreground">দৌড়ে সময় {scale >= 1 ? `${Math.round(scale).toLocaleString("en-US")} গুণ দ্রুত` : "ধীর করে"} দেখানো হচ্ছে।</p>}
    </Bench>
  );
}

/* ---------- Caesar cipher ---------- */

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const shift = (text: string, k: number) =>
  [...text]
    .map((c) => {
      const i = ABC.indexOf(c.toUpperCase());
      if (i < 0) return c;
      const out = ABC[(((i + k) % 26) + 26) % 26];
      return c === c.toUpperCase() ? out : out.toLowerCase();
    })
    .join("");
type Ci = { text: string; key: number; mode: "enc" | "dec"; view: "steps" | "break" | "count" };
const CI_EXPERIMENTS: Experiment<Ci>[] = [
  { title: "কী ছাড়া খোলা", ask: "এই লেখাটি কেউ লুকিয়ে পাঠিয়েছে, কী জানা নেই। ২৫টি চেষ্টার তালিকায় চোখ বোলাও। আসল লেখা কোনটি?", see: "কী ৭-এ পড়া যায়: MEET ME AT NOON। মাত্র ২৫টি কী বলে সব চেষ্টা করা যায়। আসল ব্যবস্থায় কী এত বেশি যে সব চেষ্টা করা অসম্ভব।", set: { text: "TLLA TL HA UVVU", mode: "dec", key: 1, view: "break" } },
  { title: "বর্ণ গুনে ধরা", ask: "আসল আর লুকানো লেখার বর্ণের সংখ্যা মিলাও। কী বদলালে দাগগুলোর কী হয়?", see: "দাগগুলোর উচ্চতা একই থাকে, শুধু পাশে সরে। ইংরেজিতে E সবচেয়ে বেশি আসে, তাই সবচেয়ে উঁচু দাগ দেখেই কী আন্দাজ করা যায়।", set: { text: "THE SECRET MEETING IS NEAR THE THREE TREES", mode: "enc", key: 4, view: "count" } },
  { title: "কী ১৩", ask: "কী ১৩ দিয়ে লুকাও, তারপর ফলটি আবার **লুকাও**। কী পেলে?", see: "আগের লেখাই ফিরে আসে, কারণ ১৩ + ১৩ = ২৬ ঘর, মানে পুরো এক চক্কর।", set: { text: "HELLO", mode: "enc", key: 13, view: "steps" } },
];

/** Caesar cipher: hide and open with one key, letter by letter; try every key; count letters. */
export function CipherLab() {
  const bench = useBench<Ci>({ text: "HELLO NIRDESHONA", key: 3, mode: "enc", view: "steps" });
  const { text, key, mode, view } = bench.s;
  const set = bench.set;
  const by = mode === "enc" ? key : -key;
  const out = shift(text, by);
  const p = usePlayer([...text].length, `${text}|${view}`, { ms: 800 });
  const ch = [...text][p.i] ?? "";
  const from = ABC.indexOf(ch.toUpperCase());
  const to = from < 0 ? -1 : (((from + by) % 26) + 26) % 26;
  const count = (t: string) => [...ABC].map((c) => [...t.toUpperCase()].filter((x) => x === c).length);
  const [a, b] = [count(text), count(out)];
  const top = Math.max(1, ...a);
  return (
    <Bench lab="cipher" bench={bench} experiments={CI_EXPERIMENTS} reading={[["লেখা", text], ["কী", key], ["কাজ", mode === "enc" ? "এনক্রিপ্ট" : "ডিক্রিপ্ট"], ["ফল", out]]}>
      <div className="grid items-end gap-3 sm:grid-cols-[auto_1fr]">
        <Seg title="কাজ" value={mode} options={[["enc", "লুকাও (এনক্রিপ্ট)"], ["dec", "খোলো (ডিক্রিপ্ট)"]] as const} onChange={(m) => set({ mode: m })} />
        <Slider title="কী (কত ঘর সরবে)" value={key} min={0} max={25} onChange={(k) => set({ key: k })} />
      </div>
      <div className="mt-3 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <label className="block">
          <span className={label}>{mode === "enc" ? "প্লেইনটেক্সট" : "সাইফারটেক্সট"} (ইংরেজি অক্ষর)</span>
          <textarea value={text} onChange={(e) => set({ text: e.target.value.slice(0, 200) })} rows={3} spellCheck={false} className="w-full rounded-2xl border border-border bg-card p-3 font-mono outline-none" />
        </label>
        <button type="button" onClick={() => set({ text: out, mode: mode === "enc" ? "dec" : "enc" })} aria-label="ফলটি নিয়ে উল্টো কাজ করো" title="ফলটি নিয়ে উল্টো কাজ করো" className="mx-auto grid size-10 place-items-center rounded-full bg-muted">
          <ArrowLeftRight className="size-4" />
        </button>
        <div>
          <span className={label}>{mode === "enc" ? "সাইফারটেক্সট" : "প্লেইনটেক্সট"}</span>
          <p className="min-h-[5.5rem] break-all rounded-2xl bg-foreground p-3 font-mono text-background">{out}</p>
        </div>
      </div>
      <div className="mt-4">
        <Seg value={view} options={[["steps", "অক্ষর ধরে ধরে"], ["break", "সব কী চেষ্টা"], ["count", "বর্ণ গোনা"]] as const} onChange={(v) => set({ view: v })} />
      </div>
      {view === "steps" && (
        <div className="mt-3">
          <PlayerBar p={p} name="অক্ষর" />
          <div className="mt-2 grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1 font-mono text-sm sm:grid-cols-[repeat(26,minmax(0,1fr))]">
            {[...ABC].map((c, i) => (
              <span key={c} className={cn("grid h-8 place-items-center rounded-md font-bold", i === from && i === to ? "bg-foreground text-background" : i === from ? "bg-warning-soft" : i === to ? "bg-success text-background" : "bg-muted/60 text-muted-foreground")}>{c}</span>
            ))}
          </div>
          <p className="mt-2 rounded-xl bg-muted/50 px-3 py-2 text-sm">
            {from < 0 ? `“${ch || " "}” ইংরেজি বর্ণ নয়, তাই যেমন আছে তেমনই থাকে।` : <><b className="font-mono">{ch.toUpperCase()}</b> থেকে {key} ঘর {mode === "enc" ? "ডানে" : "বাঁয়ে"} গেলে <b className="font-mono">{ABC[to]}</b>{(mode === "enc" ? to < from : to > from) ? "। শেষ হলে আবার অন্য প্রান্ত থেকে গোনা শুরু হয়।" : "।"}</>}
          </p>
        </div>
      )}
      {view === "break" && (
        <ol className="nd-scroll-thin mt-3 max-h-80 overflow-y-auto rounded-2xl border border-border">
          {Array.from({ length: 25 }, (_, i) => i + 1).map((k) => (
            <li key={k} className="border-b border-border/60 last:border-0">
              <button type="button" onClick={() => set({ mode: "dec", key: k })} className={cn("flex w-full gap-3 px-3 py-2 text-left text-sm hover:bg-muted", mode === "dec" && k === key && "bg-warning-soft")}>
                <span className="w-12 shrink-0 text-muted-foreground">কী {k}</span>
                <span className="min-w-0 break-all font-mono">{shift(text, -k)}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {view === "count" && (
        <div className="mt-3 flex flex-col gap-3">
          {([["আগে", a], ["পরে", b]] as const).map(([n, xs]) => (
            <div key={n}>
              <span className={label}>{n}</span>
              <div className="grid h-24 grid-cols-[repeat(26,minmax(0,1fr))] items-end gap-px">
                {xs.map((v, i) => (
                  <span key={i} className="flex h-full flex-col justify-end text-center font-mono text-[11px]" title={`${ABC[i]}: ${v}`}>
                    <span className="rounded-t bg-foreground" style={{ height: `${(v / top) * 75}%` }} />
                    {ABC[i]}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">একই কী দিয়ে লুকানো ও খোলা যায়, তাই এটি সিমেট্রিক এনক্রিপশন। ধারণা বোঝার জন্য, আসল কাজে নিরাপদ নয়।</p>
    </Bench>
  );
}

/* ---------- related tables ---------- */

type Dept = { id: number; name: string };
type Student = { roll: number; name: string; dept: number | null };
type Db = { depts: Dept[]; students: Student[]; rule: "restrict" | "cascade" | "setnull"; pick: number | null };
const DEPTS: Dept[] = [{ id: 1, name: "বিজ্ঞান" }, { id: 2, name: "মানবিক" }, { id: 3, name: "ব্যবসায় শিক্ষা" }];
const STUDENTS: Student[] = [
  { roll: 101, name: "রাফি", dept: 1 },
  { roll: 102, name: "মিতু", dept: 1 },
  { roll: 103, name: "রহিম", dept: 2 },
  { roll: 104, name: "সাদিয়া", dept: 3 },
  { roll: 105, name: "তানভীর", dept: 2 },
];
const DB_EXPERIMENTS: Experiment<Db>[] = [
  { title: "একই রোল দুবার", ask: "নতুন শিক্ষার্থী যোগ করো, রোল দাও **101**। ডেটাবেজ কী বলে?", see: "নেয় না। roll প্রাইমারি কী, তাই একই মান দুবার থাকতে পারে না। এভাবেই প্রতিটি শিক্ষার্থীকে আলাদা করে চেনা যায়।", set: { depts: DEPTS, students: STUDENTS, rule: "restrict", pick: null } },
  { title: "যে বিভাগ নেই", ask: "নতুন শিক্ষার্থীর dept_id দাও **9**। এবার?", see: "নেয় না। dept_id ফরেন কী, তাই এর মান department টেবিলে থাকতেই হবে। নাহলে শিক্ষার্থীটি এমন বিভাগে পড়ত যার অস্তিত্ব নেই।", set: { depts: DEPTS, students: STUDENTS, rule: "restrict", pick: null } },
  { title: "বিভাগ মুছলে কী হয়", ask: "‘মানবিক’ বিভাগটি মোছো, তিনটি নিয়মেই। শিক্ষার্থী রহিম আর তানভীরের কী হলো? প্রতিবার আগের অবস্থায় ফিরে নাও।", see: "**আটকাও:** মুছতে দেয় না। **সঙ্গে মোছো:** বিভাগের সঙ্গে দুজনও মুছে যায়। **খালি করো:** দুজন থাকে, কিন্তু dept_id খালি (NULL) হয়ে যায়।", set: { depts: DEPTS, students: STUDENTS, rule: "restrict", pick: 2 } },
];

/** Two related tables to edit: the keys refuse what they must, and deleting a parent follows the chosen rule. */
export function DbDesignLab() {
  const bench = useBench<Db>({ depts: DEPTS, students: STUDENTS, rule: "restrict", pick: null });
  const { depts, students, rule, pick } = bench.s;
  const set = bench.set;
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [nd, setNd] = useState({ id: "4", name: "" });
  const [ns, setNs] = useState({ roll: "106", name: "", dept: "1" });
  const kids = useMemo(() => new Map(depts.map((d) => [d.id, students.filter((s) => s.dept === d.id).length])), [depts, students]);
  const no = (text: string) => setMsg({ ok: false, text });
  const yes = (text: string) => setMsg({ ok: true, text });

  const addDept = () => {
    const id = Number(nd.id);
    if (!nd.id.trim() || !Number.isInteger(id)) return no("id খালি রাখা যায় না। প্রাইমারি কী কখনো NULL হয় না।");
    if (depts.some((d) => d.id === id)) return no(`id ${id} আগেই আছে। প্রাইমারি কী-র মান দুবার হয় না।`);
    if (depts.length >= 8) return no("ল্যাবে ৮টির বেশি বিভাগ রাখা যায় না।");
    set({ depts: [...depts, { id, name: nd.name.trim() || "নতুন বিভাগ" }] });
    setNd({ id: String(id + 1), name: "" });
    yes("বিভাগ যোগ হয়েছে।");
  };
  const addStudent = () => {
    const roll = Number(ns.roll);
    const dept = ns.dept.trim() ? Number(ns.dept) : null;
    if (!ns.roll.trim() || !Number.isInteger(roll)) return no("roll খালি রাখা যায় না। প্রাইমারি কী কখনো NULL হয় না।");
    if (students.some((s) => s.roll === roll)) return no(`roll ${roll} আগেই আছে। প্রাইমারি কী-র মান দুবার হয় না।`);
    if (dept !== null && !depts.some((d) => d.id === dept)) return no(`department টেবিলে id ${ns.dept} নেই। ফরেন কী শুধু থাকা মানই নেয়।`);
    if (students.length >= 12) return no("ল্যাবে ১২ জনের বেশি রাখা যায় না।");
    set({ students: [...students, { roll, name: ns.name.trim() || "নতুন", dept }], pick: dept });
    setNs({ roll: String(roll + 1), name: "", dept: ns.dept });
    yes("শিক্ষার্থী যোগ হয়েছে।");
  };
  const move = (roll: number, to: string) => {
    const dept = to === "" ? null : Number(to);
    set({ students: students.map((s) => (s.roll === roll ? { ...s, dept } : s)), pick: dept });
    yes(dept === null ? "dept_id এখন NULL, মানে কোনো বিভাগ ঠিক করা নেই।" : `একটি মাত্র ঘর বদলে শিক্ষার্থীকে ${depts.find((d) => d.id === dept)!.name} বিভাগে নেওয়া হলো।`);
  };
  const dropDept = (d: Dept) => {
    const n = kids.get(d.id) ?? 0;
    if (n && rule === "restrict") return no(`‘${d.name}’ মোছা গেল না। ${n} জন শিক্ষার্থী এখনো এই বিভাগের দিকে নির্দেশ করছে।`);
    set({
      depts: depts.filter((x) => x.id !== d.id),
      students: rule === "cascade" ? students.filter((s) => s.dept !== d.id) : students.map((s) => (s.dept === d.id ? { ...s, dept: null } : s)),
      pick: null,
    });
    yes(!n ? `‘${d.name}’ মোছা হলো, কেউ এর দিকে নির্দেশ করছিল না।` : rule === "cascade" ? `‘${d.name}’ আর তার ${n} জন শিক্ষার্থী, সবাই মুছে গেল।` : `‘${d.name}’ মোছা হলো, ${n} জনের dept_id এখন NULL।`);
  };
  const cell = "h-9 w-full min-w-0 rounded-lg border border-border bg-card px-2 font-mono text-sm outline-none focus:border-foreground/40";
  const act = "grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground";

  return (
    <Bench lab="dbdesign" bench={bench} experiments={DB_EXPERIMENTS} reading={[["বিভাগ", depts.length], ["শিক্ষার্থী", students.length], ["বিভাগ ছাড়া", students.filter((s) => s.dept === null).length], ["নিয়ম", { restrict: "আটকাও", cascade: "সঙ্গে মোছো", setnull: "খালি করো" }[rule]]]}>
      <Seg title="বিভাগ মুছলে তার শিক্ষার্থীদের কী হবে" value={rule} options={[["restrict", "আটকাও"], ["cascade", "সঙ্গে মোছো"], ["setnull", "খালি করো"]] as const} onChange={(r) => set({ rule: r })} />
      {msg && <p role="status" className={cn("mt-3 rounded-xl px-3 py-2 text-sm font-semibold", msg.ok ? "bg-success-soft" : "bg-danger-soft")}>{msg.text}</p>}
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-border">
          <p className="bg-muted px-3 py-1.5 font-mono text-sm font-bold">department</p>
          <table className="w-full text-sm">
            <thead className="text-left font-mono text-xs text-muted-foreground">
              <tr><th className="w-16 px-3 py-1">id 🔑</th><th className="px-2 py-1">name</th><th className="px-2 py-1 font-sans">কতজন</th><th className="w-10" /></tr>
            </thead>
            <tbody>
              {depts.map((d) => (
                <tr key={d.id} onClick={() => set({ pick: pick === d.id ? null : d.id })} className={cn("cursor-pointer border-t border-border/60", pick === d.id && "bg-warning-soft")}>
                  <td className="px-3 py-1.5 font-mono">{d.id}</td>
                  <td className="px-2 py-1.5">{d.name}</td>
                  <td className="px-2 py-1.5 font-mono">{kids.get(d.id)}</td>
                  <td><button type="button" onClick={(e) => (e.stopPropagation(), dropDept(d))} aria-label={`${d.name} মোছো`} className={act}><X className="size-4" /></button></td>
                </tr>
              ))}
              <tr className="border-t border-border/60 bg-muted/30">
                <td className="p-1.5"><input value={nd.id} onChange={(e) => setNd({ ...nd, id: e.target.value })} inputMode="numeric" aria-label="নতুন বিভাগের id" className={cell} /></td>
                <td className="p-1.5" colSpan={2}><input value={nd.name} onChange={(e) => setNd({ ...nd, name: e.target.value.slice(0, 20) })} onKeyDown={(e) => e.key === "Enter" && addDept()} placeholder="নতুন বিভাগ" aria-label="নতুন বিভাগের নাম" className={cell} /></td>
                <td><button type="button" onClick={addDept} aria-label="বিভাগ যোগ করো" className={act}><Plus className="size-4" /></button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="overflow-hidden rounded-2xl border border-border">
          <p className="bg-muted px-3 py-1.5 font-mono text-sm font-bold">student</p>
          <table className="w-full text-sm">
            <thead className="text-left font-mono text-xs text-muted-foreground">
              <tr><th className="w-20 px-3 py-1">roll 🔑</th><th className="px-2 py-1">name</th><th className="w-28 px-2 py-1">dept_id 🔗</th><th className="w-10" /></tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.roll} className={cn("border-t border-border/60", pick !== null && s.dept === pick && "bg-warning-soft", s.dept === null && "bg-danger-soft/50")}>
                  <td className="px-3 py-1.5 font-mono">{s.roll}</td>
                  <td className="px-2 py-1.5">{s.name}</td>
                  <td className="px-1.5 py-1">
                    <select value={s.dept ?? ""} onChange={(e) => move(s.roll, e.target.value)} aria-label={`${s.name}-এর dept_id`} className={cell}>
                      <option value="">NULL</option>
                      {depts.map((d) => <option key={d.id}>{d.id}</option>)}
                    </select>
                  </td>
                  <td><button type="button" onClick={() => (set({ students: students.filter((x) => x.roll !== s.roll) }), yes(`${s.name} মোছা হলো। বিভাগের টেবিলে কিছু বদলায়নি।`))} aria-label={`${s.name} মোছো`} className={act}><X className="size-4" /></button></td>
                </tr>
              ))}
              <tr className="border-t border-border/60 bg-muted/30">
                <td className="p-1.5"><input value={ns.roll} onChange={(e) => setNs({ ...ns, roll: e.target.value })} inputMode="numeric" aria-label="নতুন রোল" className={cell} /></td>
                <td className="p-1.5"><input value={ns.name} onChange={(e) => setNs({ ...ns, name: e.target.value.slice(0, 20) })} placeholder="নতুন শিক্ষার্থী" aria-label="নতুন শিক্ষার্থীর নাম" className={cell} /></td>
                <td className="p-1.5"><input value={ns.dept} onChange={(e) => setNs({ ...ns, dept: e.target.value })} onKeyDown={(e) => e.key === "Enter" && addStudent()} inputMode="numeric" aria-label="নতুন dept_id" className={cell} /></td>
                <td><button type="button" onClick={addStudent} aria-label="শিক্ষার্থী যোগ করো" className={act}><Plus className="size-4" /></button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-3 text-sm">
        বিভাগে ট্যাপ করলে তার শিক্ষার্থীরা হলুদ হবে। <b>department.id</b> প্রাইমারি কী, <b>student.dept_id</b> ফরেন কী। এক বিভাগে অনেক শিক্ষার্থী, তাই সম্পর্কটি <b>1 : n</b>।
      </p>
    </Bench>
  );
}
