"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function StartExamButton({ examId, locale, label, errorLabel }: { examId: string; locale: string; label: string; errorLabel: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/exams/${examId}/start`, { method: "POST" }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && data.attemptId) {
      router.push(`/${locale}/exams/attempt/${data.attemptId}`);
      return;
    }
    setBusy(false);
    setError(data.error ? `${errorLabel} (${data.error})` : errorLabel);
  }

  return (
    <div>
      <button type="button" onClick={start} disabled={busy} className="inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">
        {busy ? "…" : label}
      </button>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
    </div>
  );
}
