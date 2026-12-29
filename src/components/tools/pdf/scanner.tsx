"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { Camera, Check, Loader2, RotateCw } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import { openShot, pageFile, pageOf, type Look, type Shot } from "@/lib/browser/scan-desk";
import type { Locale } from "@/lib/i18n/config";
import type { PdfText } from "@/lib/i18n/pdf-studio";
import { cross, FULL, type Pt, type Quad } from "@/lib/tools/pdf/scan";
import { cn } from "@/lib/utils";

import { chip, fill, softBtn } from "../base/parts";

const LOOKS: Look[] = ["colour", "bw", "own"];
/** A page can't be folded over itself: every corner turns the same way. */
const sound = (q: Quad) => q.every((a, i) => cross(a, q[(i + 1) % 4], q[(i + 2) % 4]) > 0.002);

/** One photo after the other: its page is found and pulled flat; the corners can be put right by hand. */
export function Scanner({ files, count, onPage, onSkip, onAnother, onClose, locale, T }: { files: File[]; /** Pages already made. */ count: number; onPage: (f: File) => void; /** The first photo is done with. */ onSkip: (bad?: string) => void; /** Opens the camera; called straight from the press, or a phone refuses. */ onAnother: () => void; onClose: () => void; locale: Locale; T: PdfText }) {
  const S = T.scan;
  const file = files[0];
  const [shot, setShot] = useState<{ of: File; shot: Shot } | null>(null);
  const [look, setLook] = useState<Look>("colour");
  const [turn, setTurn] = useState(0);
  const [corners, setCorners] = useState(false);
  const [busy, setBusy] = useState(false);
  const skip = useRef(onSkip);
  useEffect(() => {
    skip.current = onSkip;
  });
  useEffect(() => {
    if (!file) return;
    let on = true;
    openShot(file).then(
      (s) => {
        if (!on) return;
        setShot({ of: file, shot: s });
        setTurn(0);
        // Nothing found: the person shows where the page is.
        setCorners(!s.found);
      },
      () => on && skip.current(file.name),
    );
    return () => {
      on = false;
    };
  }, [file]);
  const now = shot && shot.of === file ? shot.shot : null;
  const n = (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(v);
  const setQuad = (quad: Quad) => setShot((s) => s && { ...s, shot: { ...s.shot, quad } });

  const take = (more: boolean) => {
    if (!now || busy) return;
    if (more) onAnother();
    setBusy(true);
    // Lets the button show that it was pressed before the sums begin.
    window.setTimeout(() => {
      pageFile(now, look, turn)
        .then((f) => (onPage(f), skip.current()), () => skip.current(now.name))
        .finally(() => setBusy(false));
    }, 30);
  };
  const more = files.length > 1;

  return (
    <Overlay
      open={!!file}
      onClose={onClose}
      side="full"
      title={fill(S.title, { n: n(count + 1) })}
      closeLabel={T.bar.close}
      footer={
        <div className="grid grid-cols-2 gap-2">
          <button type="button" data-scan-more disabled={!now || busy} onClick={() => take(true)} className={cn(softBtn, "h-12 lg:h-11")}><Camera className="size-5" /> {S.another}</button>
          <button type="button" data-scan-done disabled={!now || busy} onClick={() => take(false)} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50 lg:h-11">{busy ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" />} {more ? fill(S.next, { n: n(files.length - 1) }) : S.done}</button>
        </div>
      }
    >
      <div className="flex h-full min-h-80 flex-col gap-3 p-3 sm:p-4" data-scanner={now ? (now.found ? "found" : "lost") : "opening"}>
        <div className="relative min-h-0 flex-1 rounded-2xl bg-muted [container-type:size]">
          {!now ? (
            <p role="status" className="absolute inset-0 grid place-items-center"><Loader2 className="size-6 animate-spin" /></p>
          ) : corners ? (
            <Corners shot={now} onChange={setQuad} T={T} />
          ) : (
            <Flat shot={now} look={look} turn={turn} label={S.result} />
          )}
        </div>
        {now && !now.found && corners && <p role="status" className="text-center text-sm text-muted-foreground">{S.lost}</p>}
        {corners ? (
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => setQuad(FULL)} className={chip}>{S.whole}</button>
            <button type="button" data-corners-ok onClick={() => setCorners(false)} className={cn(chip, "border-foreground font-semibold")}><Check className="size-4" /> {S.see}</button>
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={S.look}>
            {LOOKS.map((v) => <button key={v} type="button" data-look={v} aria-pressed={look === v} onClick={() => setLook(v)} className={chip}>{S.looks[v]}</button>)}
            <button type="button" onClick={() => setTurn((turn + 90) % 360)} aria-label={T.pages.right} title={T.pages.right} className={chip}><RotateCw className="size-4" /></button>
            <button type="button" data-corners onClick={() => setCorners(true)} disabled={!now} className={chip}>{S.fix}</button>
          </div>
        )}
      </div>
    </Overlay>
  );
}

const inBox = (w: number, h: number) => ({ width: `min(100cqw, 100cqh * ${w / h})`, aspectRatio: `${w} / ${h}` });

function Flat({ shot, look, turn, label }: { shot: Shot; look: Look; turn: number; label: string }) {
  const [seen, setSeen] = useState<{ url: string; w: number; h: number } | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => {
      const c = pageOf(shot.small, shot.quad, look, turn, 1100);
      setSeen({ url: c.toDataURL("image/jpeg", 0.88), w: c.width, h: c.height });
    }, 20);
    return () => window.clearTimeout(id);
  }, [shot, look, turn]);
  return (
    <div className="absolute inset-0 grid place-items-center">
      {seen ? (
        // eslint-disable-next-line @next/next/no-img-element -- made on this device
        <img data-flat src={seen.url} alt={label} className="shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_2px_10px_rgb(0_0_0/0.18)]" style={inBox(seen.w, seen.h)} />
      ) : (
        <Loader2 className="size-6 animate-spin" />
      )}
    </div>
  );
}

function Corners({ shot, onChange, T }: { shot: Shot; onChange: (q: Quad) => void; T: PdfText }) {
  const box = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState<number | null>(null);
  const { quad: q } = shot;
  const [w, h] = [shot.small.width, shot.small.height];
  const hold = (v: number) => Math.min(1, Math.max(0, v));
  const put = (i: number, p: Pt) => {
    const next = q.map((v, j) => (j === i ? { x: hold(p.x), y: hold(p.y) } : v)) as Quad;
    if (sound(next)) onChange(next);
  };
  const move = (e: PointerEvent, i: number) => {
    if (held !== i || !box.current) return;
    const r = box.current.getBoundingClientRect();
    put(i, { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
  };
  const key = (e: KeyboardEvent, i: number) => {
    const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (!by) return;
    e.preventDefault();
    const s = e.shiftKey ? 0.03 : 0.005;
    put(i, { x: q[i].x + by[0] * s, y: q[i].y + by[1] * s });
  };
  const line = q.map((p) => `${p.x * 100},${p.y * 100}`).join(" ");
  const at = held === null ? null : q[held];
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div ref={box} className="relative touch-none select-none" style={inBox(w, h)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- opened on this device */}
        <img src={shot.url} alt="" draggable={false} className="absolute inset-0 size-full" />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">
          <path d={`M0,0H100V100H0Z M${line.replaceAll(" ", "L")}Z`} fillRule="evenodd" fill="rgb(0 0 0 / 0.5)" />
          <polygon points={line} fill="none" stroke="white" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        </svg>
        {q.map((p, i) => (
          <button
            key={i}
            type="button"
            data-corner={i}
            aria-label={T.scan.corners[i]}
            onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), setHeld(i))}
            onPointerMove={(e) => move(e, i)}
            onPointerUp={() => setHeld(null)}
            onPointerCancel={() => setHeld(null)}
            onKeyDown={(e) => key(e, i)}
            className="absolute grid size-12 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none place-items-center rounded-full"
            style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
          >
            <span className={cn("size-6 rounded-full border-[3px] border-white bg-black/40 shadow-[0_1px_6px_rgb(0_0_0/0.5)]", held === i && "opacity-0")} />
          </button>
        ))}
      </div>
      {/* The finger hides the corner: it shows larger in the far corner of the view. */}
      {at && (
        <span aria-hidden className={cn("pointer-events-none absolute top-2 size-28 overflow-hidden rounded-full border-4 border-white bg-neutral-800 shadow-float", at.x > 0.5 ? "left-2" : "right-2")}>
          <span className="absolute left-1/2 top-1/2" style={{ width: w * 1.1, height: h * 1.1, backgroundImage: `url(${shot.url})`, backgroundSize: "100% 100%", transform: `translate(${-at.x * 100}%, ${-at.y * 100}%)` }} />
          <span className="absolute left-1/2 top-1/2 h-px w-8 -translate-x-1/2 bg-white mix-blend-difference" />
          <span className="absolute left-1/2 top-1/2 h-8 w-px -translate-y-1/2 bg-white mix-blend-difference" />
        </span>
      )}
    </div>
  );
}
