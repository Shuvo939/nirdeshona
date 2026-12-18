"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** `attemptBase`: where the attempt opens (default the exam section; a course quiz stays inside the course). */
export function StartExamButton({
  examId,
  locale,
  label,
  errorLabel,
  attemptBase,
  className,
  messages,
}: {
  examId: string;
  locale: string;
  label: string;
  errorLabel: string;
  attemptBase?: string;
  className?: string;
  /** Friendly text for known error codes (e.g. daily_limit). */
  messages?: Record<string, string>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/exams/${examId}/start`, { method: "POST" }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && data.attemptId) {
      router.push(`${attemptBase ?? `/${locale}/exams/attempt`}/${data.attemptId}`);
      return;
    }
    setBusy(false);
    setError(data.error && messages?.[data.error] ? messages[data.error] : data.error ? `${errorLabel} (${data.error})` : errorLabel);
  }

  return (
    <div className="w-full sm:w-auto">
      <button type="button" onClick={start} disabled={busy} className={className ?? "inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60"}>
        {busy ? "…" : label}
      </button>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
    </div>
  );
}
