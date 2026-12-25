"use client";

import { ArrowLeftRight, KeyRound } from "@/components/icons";
import { useState } from "react";

import { subnet, transferSeconds } from "@/lib/ict/net";
import { cn } from "@/lib/utils";

import { chip, field, LabFrame, useLabUse } from "./shared";

/** IPv4 address + prefix → network, broadcast, host range, class, private or not, in bits too. */
export function SubnetLab() {
  const [ip, setIp] = useState("192.168.1.130");
  const [prefix, setPrefix] = useState(24);
  const mark = useLabUse();
  const s = subnet(ip, prefix);
  const prefixBits = s ? s.ipBits.replace(/\./g, "") : "";
  return (
    <LabFrame>
      <div className="grid gap-2 sm:grid-cols-[1fr_12rem]">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">IP ঠিকানা</span>
          <input value={ip} onChange={(e) => (mark(), setIp(e.target.value.trim()))} inputMode="decimal" className={cn(field, "font-mono", !s && "border-danger")} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">প্রিফিক্স /{prefix}</span>
          <input type="range" min={8} max={30} value={prefix} onChange={(e) => (mark(), setPrefix(Number(e.target.value)))} className="h-11 w-full" />
        </label>
      </div>
      {!s ? (
        <p className="mt-2 text-sm text-danger">সঠিক IPv4 ঠিকানা লেখো — চারটি অংশ, প্রতিটি 0–255।</p>
      ) : (
        <>
          <p className="nd-scroll-thin mt-3 overflow-x-auto whitespace-nowrap rounded-2xl bg-muted/60 p-3 font-mono text-sm">
            {[...prefixBits].map((b, i) => (
              <span key={i} className={cn(i < prefix ? "font-bold text-primary" : "text-muted-foreground", i % 8 === 7 && i < 31 && "mr-2")}>
                {b}
              </span>
            ))}
            <span className="mt-1 block font-sans text-xs text-muted-foreground">গাঢ় অংশ নেটওয়ার্ক ({prefix} বিট), বাকিটা হোস্ট ({32 - prefix} বিট)</span>
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            {(
              [
                ["সাবনেট মাস্ক", s.mask],
                ["নেটওয়ার্ক ঠিকানা", s.network],
                ["ব্রডকাস্ট ঠিকানা", s.broadcast],
                ["প্রথম ব্যবহারযোগ্য", s.first],
                ["শেষ ব্যবহারযোগ্য", s.last],
                ["মোট হোস্ট", s.hosts.toLocaleString("en-US")],
                ["ক্লাস (পুরোনো নিয়মে)", s.cls],
                ["ধরন", s.private ? "প্রাইভেট" : "পাবলিক"],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-muted/60 p-3">
                <dt className="text-xs font-semibold text-muted-foreground">{k}</dt>
                <dd className="mt-0.5 break-all font-mono font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </LabFrame>
  );
}

const SIZES = [
  { label: "১টি ছবি (৩ MB)", bytes: 3e6 },
  { label: "১টি গান (৫ MB)", bytes: 5e6 },
  { label: "১ ঘণ্টার ভিডিও (৭০০ MB)", bytes: 7e8 },
  { label: "১টি সিনেমা (২ GB)", bytes: 2e9 },
];
const SPEEDS = [
  { label: "ভয়েস ব্যান্ড ৯৬০০ bps", bps: 9600 },
  { label: "2G (EDGE) ২০০ Kbps", bps: 2e5 },
  { label: "3G ২ Mbps", bps: 2e6 },
  { label: "4G ২০ Mbps", bps: 2e7 },
  { label: "ব্রডব্যান্ড ১০০ Mbps", bps: 1e8 },
  { label: "5G / ফাইবার ১ Gbps", bps: 1e9 },
];
const human = (s: number) => (s < 1 ? `${(s * 1000).toFixed(0)} মিলিসেকেন্ড` : s < 120 ? `${s.toFixed(1)} সেকেন্ড` : s < 7200 ? `${(s / 60).toFixed(1)} মিনিট` : s < 172800 ? `${(s / 3600).toFixed(1)} ঘণ্টা` : `${(s / 86400).toFixed(1)} দিন`);

/** Bandwidth: how long a file takes at each speed — bits vs bytes made visible. */
export function TransferLab() {
  const [size, setSize] = useState(SIZES[1].bytes);
  const mark = useLabUse();
  return (
    <LabFrame>
      <div className="flex flex-wrap gap-1.5">
        {SIZES.map((s) => (
          <button key={s.label} type="button" onClick={() => (mark(), setSize(s.bytes))} className={chip(s.bytes === size)}>
            {s.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {size.toLocaleString("en-US")} বাইট = <b className="text-foreground">{(size * 8).toLocaleString("en-US")} বিট</b> (১ বাইট = ৮ বিট)। সময় = বিট ÷ ব্যান্ডউইথ (bps)।
      </p>
      <ul className="mt-3 flex flex-col gap-2">
        {SPEEDS.map((sp) => {
          const t = transferSeconds(size, sp.bps);
          const pct = Math.max(2, Math.min(100, (Math.log10(t + 1) / Math.log10(transferSeconds(2e9, 9600) + 1)) * 100));
          return (
            <li key={sp.label} className="rounded-2xl bg-muted/50 p-2.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold">{sp.label}</span>
                <span className="font-mono">{human(t)}</span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-background">
                <div className="h-2 rounded-full bg-foreground" style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </LabFrame>
  );
}

const shift = (text: string, k: number) =>
  [...text]
    .map((c) => {
      const up = c >= "A" && c <= "Z";
      const lo = c >= "a" && c <= "z";
      if (!up && !lo) return c;
      const base = up ? 65 : 97;
      return String.fromCharCode(((((c.charCodeAt(0) - base + k) % 26) + 26) % 26) + base);
    })
    .join("");

/** Caesar cipher: plaintext ↔ ciphertext with a key — the idea of a symmetric key. */
export function CipherLab() {
  const [plain, setPlain] = useState("HELLO NIRDESHONA");
  const [key, setKey] = useState(3);
  const [mode, setMode] = useState<"enc" | "dec">("enc");
  const mark = useLabUse();
  const out = shift(plain, mode === "enc" ? key : -key);
  return (
    <LabFrame>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={() => setMode("enc")} className={chip(mode === "enc")}>
          এনক্রিপ্ট
        </button>
        <button type="button" onClick={() => setMode("dec")} className={chip(mode === "dec")}>
          ডিক্রিপ্ট
        </button>
        <label className="ml-auto inline-flex items-center gap-2 text-sm">
          <KeyRound className="size-4" /> কী
          <input type="range" min={1} max={25} value={key} onChange={(e) => (mark(), setKey(Number(e.target.value)))} className="w-28" />
          <b className="w-6 font-mono">{key}</b>
        </label>
      </div>
      <div className="mt-3 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">{mode === "enc" ? "প্লেইনটেক্সট" : "সাইফারটেক্সট"} (ইংরেজি অক্ষর)</span>
          <textarea value={plain} onChange={(e) => (mark(), setPlain(e.target.value.slice(0, 200)))} rows={3} className="w-full rounded-2xl border border-border bg-card p-3 font-mono outline-none" />
        </label>
        <button type="button" onClick={() => (setPlain(out), setMode((m) => (m === "enc" ? "dec" : "enc")))} aria-label="অদলবদল" className="mx-auto grid size-10 place-items-center rounded-full bg-muted">
          <ArrowLeftRight className="size-4" />
        </button>
        <div>
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">{mode === "enc" ? "সাইফারটেক্সট" : "প্লেইনটেক্সট"}</span>
          <p className="min-h-[5.5rem] break-all rounded-2xl bg-foreground p-3 font-mono text-background">{out}</p>
        </div>
      </div>
      <p className="nd-scroll-thin mt-3 overflow-x-auto whitespace-nowrap font-mono text-xs text-muted-foreground">
        {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((c) => `${c}→${shift(c, key)}`).join("  ")}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">একই কী দিয়ে খোলা যায় বলে এটি সিমেট্রিক এনক্রিপশন। মাত্র ২৫টি কী — তাই আজকের দিনে এটি নিরাপদ নয়, শুধু ধারণা বোঝার জন্য।</p>
    </LabFrame>
  );
}

/** Two related tables: the primary key on one side, the foreign key pointing at it on the other. */
export function DbDesignLab() {
  const [hover, setHover] = useState<number | null>(null);
  const depts = [
    [1, "বিজ্ঞান"],
    [2, "মানবিক"],
    [3, "ব্যবসায় শিক্ষা"],
  ] as const;
  const students = [
    [101, "রাফি", 1],
    [102, "মিতু", 1],
    [103, "রহিম", 2],
    [104, "সাদিয়া", 3],
    [105, "তানভীর", 2],
  ] as const;
  return (
    <LabFrame>
      <p className="mb-3 text-sm text-muted-foreground">বিভাগের সারিতে আঙুল রাখো বা ট্যাপ করো — কোন শিক্ষার্থীরা সেই বিভাগের, তা দেখা যাবে (এক-বহু সম্পর্ক)।</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { name: "department", head: ["id 🔑", "name"], rows: depts.map((d) => [d[0], d[1]]), key: (r: readonly (string | number)[]) => r[0] },
          { name: "student", head: ["roll 🔑", "name", "dept_id 🔗"], rows: students.map((s) => [s[0], s[1], s[2]]), key: (r: readonly (string | number)[]) => r[2] },
        ].map((t) => (
          <div key={t.name} className="overflow-hidden rounded-2xl border border-border">
            <p className="bg-muted px-3 py-1.5 font-mono text-sm font-bold">{t.name}</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  {t.head.map((h) => (
                    <th key={h} className="px-3 py-1 text-left font-mono">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r, i) => (
                  <tr key={i} onPointerEnter={() => t.name === "department" && setHover(Number(r[0]))} onClick={() => t.name === "department" && setHover(Number(r[0]))} className={cn("border-t border-border/60", hover !== null && t.key(r) === hover && "bg-warning-soft")}>
                    {r.map((c, j) => (
                      <td key={j} className="px-3 py-1.5 font-mono">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm">
        <b>department.id</b> প্রাইমারি কী (প্রতিটি বিভাগ আলাদা)। <b>student.dept_id</b> ফরেন কী — এটি department.id-কে নির্দেশ করে। একটি বিভাগে অনেক শিক্ষার্থী: <b>1 : n</b>।
      </p>
    </LabFrame>
  );
}
