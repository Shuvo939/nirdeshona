"use client";

import dynamic from "next/dynamic";

import { Loader2 } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";

import type { Project } from "./use-project";

// Only in the browser: it starts from what this device kept.
const Studio = dynamic(() => import("./studio"), {
  ssr: false,
  loading: () => (
    <div role="status" className="fixed inset-0 z-[44] grid place-items-center bg-background">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  ),
});

export const OpenStudio = (p: { locale: Locale; L: IctLabels; project: Project }) => <Studio {...p} />;
