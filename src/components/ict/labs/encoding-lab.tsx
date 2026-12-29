"use client";

import { bcd, encodeText, utf8Bits } from "@/lib/ict/number";
import { cn } from "@/lib/utils";

import { Bench, BitRow, flip, label, Seg, Tile, useBench, type Experiment } from "@/components/course-kit/bench";
import { field } from "./shared";

type Code = "ascii7" | "ascii8" | "unicode" | "utf8";
type S = { text: string; num: string; code: Code; pick: number };

const EXPERIMENTS: Experiment<S>[] = [
  { title: "বড় হাত, ছোট হাত", ask: "A বাছাই করা আছে। বিটের সারিতে ৩২-এর ঘরটি চাপো। অক্ষরটি কী হলো?", see: "A (65) হয়ে গেল a (97)। ASCII-তে বড় ও ছোট হাতের অক্ষরের পার্থক্য ঠিক ৩২, মানে একটি মাত্র বিট।", set: { text: "ABC", code: "ascii8", pick: 0 } },
  { title: "ASCII-তে বাংলা", ask: "‘আমি’ লেখা আছে, কোড ASCII। কী দেখাচ্ছে? এবার Unicode করো।", see: "ASCII-তে বাংলা অক্ষরের কোনো কোড নেই, তাই লেখা যায় না। Unicode-এ প্রতিটি বাংলা বর্ণ ও কার-চিহ্নের নিজস্ব কোড আছে।", set: { text: "আমি", code: "ascii8", pick: 0 } },
  { title: "কত জায়গা লাগে", ask: "একই লেখা ASCII-7, ASCII-8, Unicode আর UTF-8 করে দেখো। মোট বিট কোথায় কত?", see: "ইংরেজি লেখায় ASCII-7 সবচেয়ে কম (অক্ষরে ৭ বিট), Unicode (১৬ বিট) সবচেয়ে বেশি। UTF-8 ইংরেজিতে ৮ বিটেই চলে, কিন্তু বাংলা বর্ণে ২৪ বিট নেয়।", set: { text: "HELLO", code: "ascii7", pick: 0 } },
  { title: "অঙ্ক ‘5’ আর সংখ্যা 5", ask: "লেখার ঘরে 5। এর কোড কত? নিচের BCD-র সঙ্গে মিলাও।", see: "অক্ষর ‘5’-এর কোড 53 (00110101), সংখ্যা 5 নয়। এর শেষ ৪ বিট 0101, যা 5-এর BCD। কিবোর্ডে চাপা অঙ্ক তাই আগে সংখ্যায় বদলাতে হয়।", set: { text: "5", num: "5", code: "ascii8", pick: 0 } },
  { title: "BCD বনাম বাইনারি", ask: "সংখ্যা 99। BCD আর বাইনারিতে কয়টি করে বিট লাগছে? 100 করে দেখো।", see: "99 বাইনারিতে ৭ বিট, BCD-তে ৮ বিট। 100 হলে বাইনারি ৭ বিটই, BCD ১২ বিট। BCD-তে প্রতি অঙ্কে ৪ বিট লাগে, তাই জায়গা বেশি, কিন্তু পড়া সহজ।", set: { num: "99" } },
];
const SIZE: Record<Code, number> = { ascii7: 7, ascii8: 8, unicode: 16, utf8: 0 };

/** Text to character codes in the code you choose, one character's bits to switch, and digits to BCD. */
export function EncodingLab({ text: t0 = "ICT অ" }: { text?: string }) {
  const bench = useBench<S>({ text: t0, num: "59", code: "unicode", pick: 0 });
  const { text, num, code, pick } = bench.s;
  const set = bench.set;
  const rows = encodeText(text);
  const fits = (c: number) => (code === "ascii7" || code === "ascii8" ? c < 128 : code === "unicode" ? c < 65536 : true);
  const bitsOf = (r: (typeof rows)[number]) => (code === "utf8" ? utf8Bits(r.ch).join(" ") : r.code.toString(2).padStart(SIZE[code], "0"));
  const total = rows.every((r) => fits(r.code)) ? rows.reduce((n, r) => n + bitsOf(r).replace(/ /g, "").length, 0) : null;
  const at = Math.min(pick, rows.length - 1);
  const cur = rows[at];
  const width = code === "ascii7" ? 7 : cur && cur.code > 255 ? 16 : 8;
  const edit = cur && cur.code < 2 ** width ? cur.code.toString(2).padStart(width, "0") : null;
  const replace = (c: number) => set({ text: rows.map((r, i) => (i === at ? String.fromCodePoint(c) : r.ch)).join("") });

  return (
    <Bench lab="encoding" bench={bench} experiments={EXPERIMENTS} reading={[["লেখা", text], ["কোড", { ascii7: "ASCII-7", ascii8: "ASCII-8", unicode: "Unicode", utf8: "UTF-8" }[code]], ["মোট বিট", total ?? "লেখা যায় না"], ["সংখ্যা", num], ["BCD", bcd(num)]]}>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block">
          <span className={label}>লেখা (সর্বোচ্চ ২৪ অক্ষর)</span>
          <input value={text} onChange={(e) => set({ text: [...e.target.value].slice(0, 24).join(""), pick: 0 })} className={field} />
        </label>
        <Seg title="কোন কোডে রাখবে" value={code} options={[["ascii7", "ASCII-7"], ["ascii8", "ASCII-8"], ["unicode", "Unicode (১৬ বিট)"], ["utf8", "UTF-8"]] as const} onChange={(c) => set({ code: c })} />
      </div>
      <p className={cn("mt-3 rounded-2xl px-3 py-2.5 text-sm", total === null ? "bg-danger-soft" : "bg-muted/60")}>
        {total === null ? "লাল অক্ষরগুলোর এই কোডে কোনো কোড নেই, তাই লেখাটি রাখা যাবে না।" : <>{rows.length}টি অক্ষরে মোট <b className="font-mono">{total}</b> বিট = <b className="font-mono">{Number((total / 8).toFixed(2))}</b> বাইট</>}
      </p>
      <div className="nd-scroll-thin mt-3 max-h-80 overflow-auto">
        <table className="w-full min-w-max text-left text-sm">
          <thead className="sticky top-0 bg-card text-xs text-muted-foreground">
            <tr>
              <th className="px-2 py-1">অক্ষর</th>
              <th className="px-2 py-1">কোড (দশমিক)</th>
              <th className="px-2 py-1">হেক্সা</th>
              <th className="px-2 py-1">যেভাবে রাখা হয়</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {rows.map((r, i) => (
              <tr key={i} onClick={() => set({ pick: i })} aria-selected={i === at} className={cn("cursor-pointer border-t border-border/60", !fits(r.code) ? "bg-danger-soft" : i === at && "bg-warning-soft")}>
                <td className="px-2 py-1.5 font-sans text-lg">{r.ch === " " ? "␠" : r.ch}</td>
                <td className="px-2 py-1.5">{r.code}</td>
                <td className="px-2 py-1.5">{r.ascii ? r.hex : `U+${r.hex}`}</td>
                <td className="px-2 py-1.5">{fits(r.code) ? bitsOf(r) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {cur && edit && (
        <div className="mt-4">
          <span className={label}>
            ‘{cur.ch === " " ? "␠" : cur.ch}’ এর বিট বদলাও, অক্ষরও বদলে যাবে
          </span>
          <div className="flex flex-wrap items-end gap-3">
            <BitRow bits={edit} name="অক্ষরের বিট" weights={width < 16} onFlip={(i) => replace(parseInt(flip(edit, i), 2))} />
            <label className="block">
              <span className={label}>বা কোড লেখো</span>
              <input type="number" min={0} max={65535} value={cur.code} onChange={(e) => replace(Math.max(0, Math.min(55295, Number(e.target.value) || 0)))} className="h-11 w-28 rounded-2xl border border-border bg-card px-3 font-mono outline-none" />
            </label>
          </div>
          {cur.code < 32 && <p className="mt-1.5 text-xs text-muted-foreground">0 থেকে 31 হলো নিয়ন্ত্রণ সংকেত (যেমন নতুন লাইন), পর্দায় এর কোনো ছবি নেই।</p>}
        </div>
      )}
      <div className="mt-5 grid gap-2 sm:grid-cols-[12rem_1fr_1fr] sm:items-end">
        <label className="block">
          <span className={label}>দশমিক সংখ্যা → BCD</span>
          <input value={num} onChange={(e) => set({ num: e.target.value.replace(/\D/g, "").slice(0, 8) })} inputMode="numeric" className={cn(field, "font-mono")} />
        </label>
        <Tile name={`BCD, ${num.length * 4} বিট`}>{bcd(num) || "—"}</Tile>
        <Tile name={`সাধারণ বাইনারি, ${num ? Number(num).toString(2).length : 0} বিট`}>{num ? Number(num).toString(2) : "—"}</Tile>
      </div>
    </Bench>
  );
}
