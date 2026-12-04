"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";

export function CopyLinkButton({ url, label, done }: { url: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(url);
        setOk(true);
        setTimeout(() => setOk(false), 1800);
      }}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold hover:border-primary"
    >
      {ok ? <Check className="size-4 text-success" /> : <Link2 className="size-4" />} {ok ? done : label}
    </button>
  );
}
