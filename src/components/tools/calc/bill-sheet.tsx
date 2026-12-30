import { BILL_WORDS } from "@/lib/i18n/calc-studio";
import { groupAmount, takaInWords, toBanglaDigits, toLatinDigits } from "@/lib/tools/amount-words";
import { parseYmd } from "@/lib/tools/age";
import { sumBill, type Bill, type Shop } from "@/lib/tools/calc/bill";

/** The paper itself, the same on the screen and in the PDF: always black on white, in its own language. */
export function BillSheet({ bill: b, shop }: { bill: Bill; shop: Shop }) {
  const W = BILL_WORDS[b.lang];
  const s = sumBill(b);
  const d = parseYmd(b.date);
  const digits = (v: string) => (b.lang === "bn" ? toBanglaDigits(v) : toLatinDigits(v));
  const tk = (v: number) => groupAmount(v, b.lang);
  const date = d ? digits(`${String(d.d).padStart(2, "0")}/${String(d.m + 1).padStart(2, "0")}/${d.y}`) : "";
  const price = b.kind !== "challan";
  const items = b.items.filter((i) => i.name.trim() || i.price.trim());
  const sums: [string, string, boolean?][] = [
    ...(s.off || s.vat || s.extra ? ([[W.sub, tk(s.sub)]] as [string, string][]) : []),
    ...(s.off ? ([[`${W.off}${b.discountBy === "percent" ? ` (${digits(b.discount)}%)` : ""}`, `− ${tk(s.off)}`]] as [string, string][]) : []),
    ...(s.vat ? ([[`${W.vat} (${digits(b.vat)}%)`, tk(s.vat)]] as [string, string][]) : []),
    ...(s.extra ? ([[W.extra, tk(s.extra)]] as [string, string][]) : []),
    [W.total, `৳${tk(s.total)}`, true],
    ...(b.paid.trim() ? ([[W.paid, tk(s.paid)], [s.due < 0 ? W.back : W.due, tk(Math.abs(s.due))]] as [string, string][]) : []),
  ];
  const cell = "border border-neutral-400 px-2 py-1 align-top";
  return (
    <div lang={b.lang} data-bill className="bg-white text-[13px] leading-normal text-black">
      <header className="flex items-start gap-3 border-b-2 border-black pb-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shop.logo && <img src={shop.logo} alt="" className="h-14 w-auto max-w-32 object-contain" />}
        <div className="min-w-0 flex-1">
          <p className="break-words text-xl font-bold leading-tight">{shop.name}</p>
          {shop.address && <p className="break-words text-neutral-700">{shop.address}</p>}
          {shop.phone && <p className="text-neutral-700">{W.phone}: {digits(shop.phone)}</p>}
        </div>
        <div className="shrink-0 text-right"><p className="text-base font-bold">{W[b.kind]}</p><p>{W.no} {digits(b.no)}</p><p>{W.date}: {date}</p></div>
      </header>
      {(b.to || b.toAddress || b.toPhone) && (
        <p className="mt-3 break-words"><span className="text-neutral-600">{b.kind === "receipt" ? W.from : W.to}: </span><b>{b.to}</b>{[b.toAddress, b.toPhone && digits(b.toPhone)].filter(Boolean).map((x) => <span key={x} className="block text-neutral-700">{x}</span>)}</p>
      )}
      {b.kind === "receipt" ? (
        <div className="mt-4">
          <p className="inline-block rounded border-2 border-black px-4 py-2 text-xl font-bold tabular-nums">৳{tk(s.total)}</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
            <dt className="text-neutral-600">{W.words}</dt><dd className="border-b border-dotted border-neutral-500 font-semibold">{s.total ? takaInWords(s.total, b.lang) : ""}</dd>
            {b.purpose && <><dt className="text-neutral-600">{W.purpose}</dt><dd className="border-b border-dotted border-neutral-500 font-semibold">{b.purpose}</dd></>}
            {b.method && <><dt className="text-neutral-600">{W.method}</dt><dd className="border-b border-dotted border-neutral-500 font-semibold">{b.method}</dd></>}
          </dl>
        </div>
      ) : (
        <>
          <table className="mt-3 w-full border-collapse">
            <thead><tr className="bg-neutral-100 text-left"><th className={`${cell} w-9 text-center`}>{W.sl}</th><th className={cell}>{W.item}</th><th className={`${cell} text-right`}>{W.qty}</th>{price && <><th className={`${cell} text-right`}>{W.price}</th><th className={`${cell} text-right`}>{W.sum}</th></>}</tr></thead>
            <tbody>
              {items.map((i, k) => (
                <tr key={i.id} className="break-inside-avoid"><td className={`${cell} text-center`}>{digits(String(k + 1))}</td><td className={`${cell} break-words`}>{i.name}</td><td className={`${cell} text-right`}>{digits(i.qty)} {i.unit}</td>{price && <><td className={`${cell} text-right tabular-nums`}>{digits(i.price)}</td><td className={`${cell} text-right tabular-nums`}>{tk(s.lines[b.items.indexOf(i)])}</td></>}</tr>
              ))}
            </tbody>
          </table>
          {price && (
            <>
              <dl className="ml-auto mt-2 w-60 max-w-full">{sums.map(([a, v, big]) => <div key={a} className={`flex justify-between gap-4 px-2 py-1 ${big ? "border-y border-black font-bold" : ""}`}><dt>{a}</dt><dd className="tabular-nums">{v}</dd></div>)}</dl>
              {s.total > 0 && <p className="mt-2"><span className="text-neutral-600">{W.words}: </span><b>{takaInWords(s.total, b.lang)}</b></p>}
              {b.method && <p><span className="text-neutral-600">{W.method}: </span>{b.method}</p>}
            </>
          )}
        </>
      )}
      {b.note && <p className="mt-3 whitespace-pre-wrap break-words text-neutral-700">{b.note}</p>}
      <div className="mt-14 flex justify-between gap-8 text-center"><p className="min-w-36 border-t border-black pt-1">{W.got}</p><p className="min-w-36 border-t border-black pt-1">{W.sign}</p></div>
    </div>
  );
}
