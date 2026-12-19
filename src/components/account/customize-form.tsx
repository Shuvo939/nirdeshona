"use client";

import { ArrowDown, ArrowUp, Check, Eye, EyeOff, House, MessageCircle, Monitor, Moon, RotateCcw, Sun, UserRoundPen } from "lucide-react";
import { useState, type ReactNode } from "react";

import { resetPrefs } from "@/app/actions/prefs";
import { useTheme, type ThemeChoice, type ThemeLabels } from "@/components/theme/theme";
import Link from "@/components/ui/link";
import type { Dict } from "@/lib/i18n/dict";
import {
  arrange,
  DASH_BLOCKS,
  DEFAULT_DASH,
  SATHI_MODES,
  SHORTCUT_KEYS,
  SHORTCUT_MAX,
  START_PAGES,
  TAB_KEYS,
  TEXT_SIZES,
  type DashBlock,
  type HomeBlock,
  type Prefs,
  type TabKey,
} from "@/lib/prefs/defs";
import { cn } from "@/lib/utils";

import { SHORTCUT_DEST, TAB_DEST } from "./catalog";
import { usePrefs } from "./prefs-provider";

type T = Dict["custom"];

/**
 * Customise, in the style of an app's settings: each card saves as soon as something changes
 * (with a small "Saved" note), works with one thumb on a 360px phone, and shows a live preview of
 * the bottom bar.
 */
export function CustomizeForm({
  locale,
  t,
  theme: themeLabels,
  initial,
  homeDefaults,
  teacher,
  editHref,
  study,
  labels,
}: {
  locale: string;
  t: T;
  theme: ThemeLabels;
  initial: Prefs;
  homeDefaults: HomeBlock[];
  teacher: boolean;
  editHref: string;
  /** The member's class and group as words ("SSC · Science"), shown on the study-details link. */
  study?: string | null;
  labels: { messages: string; home: string };
}) {
  const { save, ready } = usePrefs();
  const [p, setP] = useState<Prefs>(initial);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [slot, setSlot] = useState(0);
  const { choice, set: setTheme } = useTheme();
  const nf = (v: number) => v.toLocaleString(locale === "bn" ? "bn-BD" : "en-US");

  async function change(patch: Partial<Prefs>) {
    const next = { ...p, ...patch };
    setP(next);
    const ok = ready ? await save(patch) : false;
    setNote({ ok, text: ok ? t.saved : t.failed });
    window.setTimeout(() => setNote(null), 1800);
  }

  function pickTab(k: TabKey) {
    const tabs = [...p.tabs];
    const at = tabs.indexOf(k);
    if (at >= 0) [tabs[at], tabs[slot]] = [tabs[slot]!, tabs[at]!];
    else tabs[slot] = k;
    void change({ tabs });
    setSlot((s) => (s + 1) % 3);
  }

  function toggleShortcut(k: (typeof SHORTCUT_KEYS)[number]) {
    const on = p.shortcuts.includes(k);
    if (!on && p.shortcuts.length >= SHORTCUT_MAX) return;
    void change({ shortcuts: on ? p.shortcuts.filter((x) => x !== k) : [...p.shortcuts, k] });
  }

  const homeBlocks = homeDefaults.filter((b) => teacher || b !== "teacher");
  const dashBlocks = DEFAULT_DASH.filter((b) => (DASH_BLOCKS as readonly string[]).includes(b));

  return (
    <div className="flex flex-col gap-4 pb-6 sm:gap-5">
      {/* Saved note: small, at the bottom, above the tab bar. */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center md:bottom-6">
        {note && (
          <span className={cn("animate-fade-in inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold shadow-float", note.ok ? "bg-foreground text-background" : "bg-danger text-white")}>
            {note.ok && <Check className="size-4" />} {note.text}
          </span>
        )}
      </div>

      {/* Study details (onboarding answers) */}
      <Link href={editHref} className="flex items-center gap-3.5 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover sm:p-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-foreground text-background">
          <UserRoundPen className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{t.personalTitle}</span>
          <span className="block text-sm leading-snug text-muted-foreground">{study ?? t.personalText}</span>
        </span>
        <span className="hidden shrink-0 rounded-full bg-muted px-3.5 py-2 text-sm font-semibold sm:inline">{t.personalCta}</span>
      </Link>

      {/* Jump to a part: the page is long on phones. Sticks under the dashboard header. */}
      <nav aria-label={t.title} className="nd-scroll-x sticky top-[6.65rem] z-10 flex gap-2 overflow-x-auto bg-(--page)/90 py-2 backdrop-blur lg:top-[4.5rem]" data-jump>
        {(
          [
            ["tabs", t.jump.tabs],
            ["shortcuts", t.jump.shortcuts],
            ["home", t.jump.home],
            ["dash", t.jump.dash],
            ["display", t.jump.display],
            ["helpers", t.jump.helpers],
          ] as const
        ).map(([id, label]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-full bg-card px-3.5 py-1.5 text-sm font-semibold shadow-soft hover:bg-muted">
            {label}
          </a>
        ))}
      </nav>

      {/* Bottom bar */}
      <Card id="tabs" title={t.tabsTitle} text={t.tabsText}>
        <div className="mx-auto mb-4 grid max-w-sm grid-cols-5 rounded-2xl bg-background p-1 shadow-soft ring-1 ring-border">
          <PreviewTab icon={<House className="size-5" />} label={labels.home} fixed />
          {p.tabs.map((k, i) => {
            const D = TAB_DEST[k];
            return (
              <button
                key={`${k}-${i}`}
                type="button"
                onClick={() => setSlot(i)}
                aria-pressed={slot === i}
                aria-label={t.tabSlot.replace("{n}", nf(i + 1))}
                className={cn("flex flex-col items-center gap-0.5 rounded-xl py-2 text-[10.5px] font-semibold transition", slot === i ? "bg-foreground text-background" : "text-foreground/80")}
              >
                <D.icon className="size-5" />
                <span className="w-full truncate px-0.5 text-center">{t.items[k]}</span>
              </button>
            );
          })}
          <PreviewTab icon={<MessageCircle className="size-5" />} label={labels.messages} fixed />
        </div>
        <p className="mb-2 text-center text-xs font-semibold text-muted-foreground">{t.tabSlot.replace("{n}", nf(slot + 1))}</p>
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
          {TAB_KEYS.map((k) => {
            const D = TAB_DEST[k];
            const on = p.tabs.includes(k);
            return (
              <button key={k} type="button" onClick={() => pickTab(k)} className={cn("relative flex flex-col items-center gap-1 rounded-2xl px-0.5 py-2.5 text-[11px] font-semibold leading-tight transition active:scale-95", on ? "bg-foreground/[0.08]" : "hover:bg-muted")}>
                {on && <Check className="absolute right-1.5 top-1.5 size-3.5" />}
                <D.icon className="size-5" />
                <span className="line-clamp-2 text-center">{t.items[k]}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Shortcuts */}
      <Card id="shortcuts" title={t.shortcutsTitle} text={t.shortcutsText.replace("{n}", nf(SHORTCUT_MAX))} aside={<span className="text-xs font-semibold tabular-nums text-muted-foreground">{t.shortcutsCount.replace("{n}", nf(p.shortcuts.length)).replace("{max}", nf(SHORTCUT_MAX))}</span>}>
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
          {SHORTCUT_KEYS.map((k) => {
            const D = SHORTCUT_DEST[k];
            const at = p.shortcuts.indexOf(k);
            const full = at < 0 && p.shortcuts.length >= SHORTCUT_MAX;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={at >= 0}
                disabled={full}
                onClick={() => toggleShortcut(k)}
                className={cn("relative flex flex-col items-center gap-1 rounded-2xl px-0.5 py-2.5 text-[11px] font-semibold leading-tight transition active:scale-95 disabled:opacity-35", at >= 0 ? "bg-foreground text-background" : "hover:bg-muted")}
              >
                {at >= 0 && <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-background text-[9px] font-bold text-foreground">{nf(at + 1)}</span>}
                <D.icon className="size-5" />
                <span className="line-clamp-2 text-center">{t.items[k]}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Home and dashboard layout */}
      <Card id="home" title={t.homeTitle} text={t.homeText}>
        <Arranger<HomeBlock> all={homeBlocks} value={p.home} labels={t} onChange={(home) => void change({ home })} />
      </Card>
      <Card id="dash" title={t.dashTitle} text={t.dashText}>
        <Arranger<DashBlock> all={dashBlocks} value={p.dash} labels={t} onChange={(dash) => void change({ dash })} />
      </Card>

      {/* Display */}
      <Card id="display" title={t.displayTitle} text={t.displayText}>
        <Row label={t.textSize}>
          <Segmented value={p.text} options={TEXT_SIZES.map((v) => ({ v, label: t.sizes[v], style: { sm: "text-xs", md: "text-sm", lg: "text-[15px]", xl: "text-base" }[v] }))} onChange={(text) => void change({ text })} />
        </Row>
        <Row label={t.motion}>
          <Segmented value={p.motion} options={(["auto", "reduce"] as const).map((v) => ({ v, label: t.motions[v] }))} onChange={(motion) => void change({ motion })} />
        </Row>
        <Row label={t.theme}>
          <Segmented<ThemeChoice>
            value={choice}
            options={[
              { v: "light", label: themeLabels.light, icon: <Sun className="size-4" /> },
              { v: "dark", label: themeLabels.dark, icon: <Moon className="size-4" /> },
              { v: "system", label: themeLabels.system, icon: <Monitor className="size-4" /> },
            ]}
            onChange={setTheme}
          />
        </Row>
        <Row label={t.startTitle} last>
          <div className="flex flex-wrap gap-1.5">
            {START_PAGES.map((v) => (
              <button key={v} type="button" aria-pressed={p.startPage === v} onClick={() => void change({ startPage: v })} className={chip(p.startPage === v)}>
                {t.starts[v]}
              </button>
            ))}
          </div>
        </Row>
      </Card>

      {/* Helpers */}
      <Card id="helpers" title={t.helpersTitle}>
        <Row label={t.sathi}>
          <div className="flex flex-wrap gap-1.5">
            {SATHI_MODES.map((v) => (
              <button key={v} type="button" aria-pressed={p.sathi === v} onClick={() => void change({ sathi: v })} className={chip(p.sathi === v)}>
                {t.sathis[v]}
              </button>
            ))}
          </div>
        </Row>
        <Row label={t.chatHeads} last>
          <Segmented value={p.chatHeads ? "on" : "off"} options={(["on", "off"] as const).map((v) => ({ v, label: t[v] }))} onChange={(v) => void change({ chatHeads: v === "on" })} />
        </Row>
      </Card>

      <button
        type="button"
        onClick={async () => {
          const r = await resetPrefs().catch(() => null);
          if (r?.ok) {
            setP(r.prefs);
            await save({});
            setNote({ ok: true, text: t.resetDone });
            window.setTimeout(() => setNote(null), 1800);
          }
        }}
        className="mx-auto inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
      >
        <RotateCcw className="size-4" /> {t.reset}
      </button>
    </div>
  );
}

const chip = (on: boolean) => cn("inline-flex min-h-10 items-center rounded-full px-3.5 text-sm font-semibold transition active:scale-[0.97]", on ? "bg-foreground text-background" : "bg-muted/70 hover:bg-muted");

function Card({ id, title, text, aside, children }: { id?: string; title: string; text?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="sheet scroll-mt-32 rounded-3xl bg-card p-4 shadow-soft sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold">{title}</h2>
          {text && <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{text}</p>}
        </div>
        {aside && <span className="shrink-0 pt-1">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Row({ label, children, last }: { label: string; children: ReactNode; last?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-2 py-3 first:pt-0", !last && "border-b border-border")}>
      <span className="text-sm font-semibold">{label}</span>
      {children}
    </div>
  );
}

function Segmented<V extends string>({ value, options, onChange }: { value: V; options: { v: V; label: string; icon?: ReactNode; style?: string }[]; onChange: (v: V) => void }) {
  return (
    <div role="radiogroup" className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-muted/70 p-1">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={cn("inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-1.5 font-semibold transition", o.style ?? "text-sm", value === o.v ? "bg-card text-foreground shadow-soft" : "text-muted-foreground")}
        >
          {o.icon} <span className="leading-tight">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

function PreviewTab({ icon, label, fixed }: { icon: ReactNode; label: string; fixed?: boolean }) {
  return (
    <span className={cn("flex flex-col items-center gap-0.5 py-2 text-[10.5px] font-semibold", fixed && "text-muted-foreground")}>
      {icon}
      <span className="w-full truncate px-0.5 text-center">{label}</span>
    </span>
  );
}

/** Order (up / down) and show/hide for a list of blocks. */
function Arranger<B extends string>({ all, value, labels: t, onChange }: { all: B[]; value: { order: B[]; hidden: B[] }; labels: T; onChange: (v: { order: B[]; hidden: B[] }) => void }) {
  // Everything in its current place, hidden ones included (they keep their spot).
  const order = arrange(all, { order: value.order, hidden: [] });
  const move = (i: number, d: -1 | 1) => {
    const next = [...order];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j]!, next[i]!];
    onChange({ order: next, hidden: value.hidden });
  };
  const flip = (b: B) => onChange({ order, hidden: value.hidden.includes(b) ? value.hidden.filter((x) => x !== b) : [...value.hidden, b] });
  return (
    <ol className="flex flex-col gap-1.5">
      {order.map((b, i) => {
        const off = value.hidden.includes(b);
        return (
          <li key={b} className={cn("flex items-center gap-1 rounded-2xl bg-muted/60 py-1 pl-3.5 pr-1 transition", off && "opacity-55")}>
            <span className="w-5 shrink-0 text-xs font-bold tabular-nums text-muted-foreground">{i + 1}</span>
            <span className={cn("min-w-0 flex-1 truncate text-[15px] font-medium", off && "line-through")}>{t.blocks[b as keyof T["blocks"]]}</span>
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t.up} className="grid size-10 place-items-center rounded-xl transition hover:bg-card disabled:opacity-30">
              <ArrowUp className="size-4" />
            </button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={t.down} className="grid size-10 place-items-center rounded-xl transition hover:bg-card disabled:opacity-30">
              <ArrowDown className="size-4" />
            </button>
            <button type="button" onClick={() => flip(b)} aria-label={off ? t.show : t.hide} aria-pressed={!off} className="grid size-10 place-items-center rounded-xl transition hover:bg-card">
              {off ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
