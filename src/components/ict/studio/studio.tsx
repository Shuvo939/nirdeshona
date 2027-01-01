"use client";

import { useEffect } from "react";

import { toast } from "@/components/community/toast";
import type { Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { STUDIO } from "@/lib/i18n/ict-studio";

import { ProgramRoom } from "./program-room";
import { SqlRoom } from "./sql-room";
import { useProject, type Project } from "./use-project";
import { WebRoom } from "./web-room";

/** One project, over the whole screen, in the room of its language. */
export default function Studio({ locale, L, project }: { locale: Locale; L: IctLabels; project: Project }) {
  const T = STUDIO[locale];
  const S = useProject(project);
  useEffect(() => {
    if (S.restored) toast(T.restored, 4000);
  }, [S.restored, T]);
  const p = { locale, L, T, S };
  return S.kind === "web" ? <WebRoom {...p} /> : S.kind === "sql" ? <SqlRoom {...p} /> : <ProgramRoom {...p} lang={S.kind} />;
}
