"use client";

import { Loader2, MessageCircle } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { blockMember, openConversation, saveMessagesFrom } from "@/app/actions/messages";
import { openLogin } from "@/components/auth/login-dialog";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { useChat } from "./chat-dock";
import { PushSwitch } from "./push-prompt";

type L = Dict["messages"];

/** "Message" button on tutor pages, profiles and tuition applicants: opens (or starts) the conversation. */
export function MessageButton({ to, locale, L, signedIn, className, compact, primary }: { to: string; locale: Locale; L: L; signedIn: boolean; className?: string; compact?: boolean; primary?: boolean }) {
  const router = useRouter();
  const chat = useChat();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          if (!signedIn) return openLogin();
          setBusy(true);
          setError(null);
          const r = await openConversation(to, locale).catch(() => ({ error: L.errors.error }) as { error: string });
          if ("ok" in r && r.ok) {
            setBusy(false);
            if (chat) chat.openChat(r.id);
            else router.push(`/${locale}/messages/${r.id}`);
          }
          else {
            setBusy(false);
            setError((r as { error: string }).error);
          }
        }}
        className={cn(
          primary
            ? "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            : compact
              ? "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-semibold transition hover:bg-muted"
              : "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold transition hover:bg-muted",
          "disabled:opacity-60",
          className,
        )}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <MessageCircle className="size-4" />}
        {L.message}
      </button>
      {error && <p className="max-w-sm text-xs leading-relaxed text-danger">{error}</p>}
    </div>
  );
}

/** "Who can message me" and the blocked list. */
export function MessageSettings({ value, blocked, locale, L, onChange, noPush = false }: { value: string; blocked: { id: string; name: string }[]; locale: Locale; L: L; onChange?: () => void; noPush?: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(value);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const keys = ["all", "tutors", "none"] as const;
  return (
    <div className="flex flex-col gap-6">
      {!noPush && <PushSwitch L={L.push} />}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-bold">{L.settings}</legend>
        {keys.map((k) => (
          <label key={k} className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition", v === k ? "border-foreground" : "border-border hover:bg-muted")}>
            <input
              type="radio"
              name="from"
              value={k}
              checked={v === k}
              onChange={async () => {
                setV(k);
                setNote(null);
                const r = await saveMessagesFrom(k, locale).catch(() => null);
                setNote(r && "ok" in r && r.ok ? L.saved : L.errors.error);
              }}
              className="accent-[var(--foreground)]"
            />
            {L.from[k]}
          </label>
        ))}
        <p className="text-xs leading-relaxed text-muted-foreground">{L.fromHint}</p>
        {note && <p className="text-sm font-medium">{note}</p>}
      </fieldset>
      <section>
        <h2 className="mb-2 font-bold">
          {L.blockedList} {blocked.length > 0 && <span className="text-muted-foreground">({formatNumber(blocked.length, locale)})</span>}
        </h2>
        {blocked.length ? (
          <ul className="divide-y divide-border">
            {blocked.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="font-medium">{b.name}</span>
                <button
                  type="button"
                  disabled={busy === b.id}
                  onClick={async () => {
                    setBusy(b.id);
                    await blockMember(b.id, false, locale).catch(() => null);
                    setBusy(null);
                    if (onChange) onChange();
                    else router.refresh();
                  }}
                  className="rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {L.unblock}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{L.noBlocked}</p>
        )}
      </section>
    </div>
  );
}
