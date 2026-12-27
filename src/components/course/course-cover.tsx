import { BookOpenText, Briefcase, Compass, GraduationCap, Lightbulb, Monitor, School, type LucideIcon } from "@/components/icons";
import { publicUrl } from "@/lib/storage/url";
import { cn } from "@/lib/utils";

/*
 * Course cover: the uploaded image, or a quiet coloured panel (globals.css `.cover-*`) with the
 * shelf's icon. The colour comes from the slug, so a course keeps it everywhere.
 */
const SHELF_ICON: Record<string, LucideIcon> = { basic: Lightbulb, school: BookOpenText, hsc: GraduationCap, admission: School, jobs: Briefcase, skills: Compass };

function pick(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function CourseCover({ coverKey, seed, category, className }: { coverKey: string | null; seed: string; category?: string | null; className?: string }) {
  const url = publicUrl(coverKey);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" loading="lazy" className={cn("w-full object-cover", className)} />;
  }
  const Ico = seed === "hsc-ict" ? Monitor : (SHELF_ICON[category ?? ""] ?? GraduationCap);
  return (
    <div aria-hidden className={cn("@container relative grid w-full place-items-center overflow-hidden text-white", `cover-${pick(seed) % 6}`, className)}>
      <span className="absolute -right-[12%] -top-[40%] aspect-square w-3/5 rounded-full bg-white/[0.06]" />
      <span className="absolute -bottom-[45%] -left-[10%] aspect-square w-1/2 rounded-full bg-white/[0.05]" />
      <span className="relative grid aspect-square w-[clamp(2.75rem,24cqw,5rem)] place-items-center rounded-[28%] bg-white/[0.12] ring-1 ring-white/15">
        <Ico className="size-1/2" />
      </span>
    </div>
  );
}
