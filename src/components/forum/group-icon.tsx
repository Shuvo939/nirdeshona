import { BriefcaseBusiness, GraduationCap, Landmark, MessagesSquare, School } from "@/components/icons";

import { cn } from "@/lib/utils";

const ICON = { ssc: School, hsc: GraduationCap, admission: Landmark, job: BriefcaseBusiness, general: MessagesSquare };
const STREAM_TINT: Record<string, string> = { general: "tint-blue", science: "tint-green", arts: "tint-violet", commerce: "tint-amber" };

/** A group's icon tile: the icon follows the level, the tint follows the stream. */
export function GroupIcon({ slug, category, className }: { slug: string; category: string; className?: string }) {
  const Ico = ICON[category as keyof typeof ICON] ?? MessagesSquare;
  const stream = slug.split("-").pop() ?? "";
  const tint = STREAM_TINT[stream] ?? (category === "job" ? "tint-teal" : "tint-rose");
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-2xl", tint, className)}>
      <Ico className="size-[55%]" />
    </span>
  );
}
