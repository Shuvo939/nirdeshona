import { publicUrl } from "@/lib/storage/url";
import { cn } from "@/lib/utils";

/** An author's licensed photo, else the first letter of their name. */
export function AuthorFace({ name, photo, className }: { name: string; photo?: string | null; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-foreground/[0.06] text-sm font-semibold", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo ? <img src={publicUrl(photo) ?? undefined} alt="" loading="lazy" className="size-full object-cover" /> : name.trim().normalize("NFC").charAt(0)}
    </span>
  );
}
