import { Compass } from "lucide-react";
import Link from "next/link";

import { Blueprint } from "@/components/ui/page-hero";

export default function NotFound() {
  return (
    <section className="relative isolate overflow-hidden">
      <Blueprint />
      <div className="relative mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <span className="grid size-16 place-items-center rounded-3xl bg-card text-primary shadow-soft">
          <Compass className="size-8" />
        </span>
        <p className="mt-6 font-display text-6xl text-primary">৪০৪</p>
        <h1 className="mt-3 text-2xl font-bold">পাতাটি খুঁজে পাওয়া যায়নি</h1>
        <p className="mt-1 text-muted-foreground">Page not found</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
            হোমে ফিরুন · Home
          </Link>
          <Link href="/bn/search" className="rounded-full border border-border bg-card px-6 py-3 font-semibold hover:border-primary">
            খুঁজুন · Search
          </Link>
        </div>
      </div>
    </section>
  );
}
