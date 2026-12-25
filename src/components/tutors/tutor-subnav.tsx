"use client";

import { ClipboardList, NotebookPen, Search, SquarePen, UserRoundPlus } from "@/components/icons";
import { usePathname } from "next/navigation";

import Link from "@/components/ui/link";
import { cn, href } from "@/lib/utils";

export type TutorSubnavLabels = { title: string; find: string; tuition: string; post: string; mine: string; join: string };

/** Which tutor page a path is (without the language prefix); null outside the tutor section. */
export function tutorArea(path: string): "find" | "tuition" | "post" | "mine" | "join" | null {
  if (path === "/tutors/join") return "join";
  if (path === "/tuition/new") return "post";
  if (path === "/tuition/mine") return "mine";
  if (path === "/tuition" || path.startsWith("/tuition/")) return "tuition";
  if (path === "/tutors" || path.startsWith("/tutors/")) return "find";
  return null;
}

/**
 * The tutor section's own tabs, in the site header like the community's: find a tutor, tuition
 * posts, post a tuition, my tuition, become a tutor. Shown on every tutor and tuition page, phones
 * and computers alike; elsewhere it renders nothing.
 */
export function TutorSubnav({ locale, labels: L }: { locale: string; labels: TutorSubnavLabels }) {
  const path = usePathname().replace(/^\/(bn|en)(?=\/|$)/, "") || "/";
  const area = tutorArea(path);
  if (!area) return null;
  const items = [
    // Tuition posts first: it's what most people come for (tutors looking for work, parents checking).
    { key: "tuition", to: "/tuition", label: L.tuition, icon: NotebookPen },
    { key: "find", to: "/tutors", label: L.find, icon: Search },
    { key: "post", to: "/tuition/new", label: L.post, icon: SquarePen },
    { key: "mine", to: "/tuition/mine", label: L.mine, icon: ClipboardList },
    { key: "join", to: "/tutors/join", label: L.join, icon: UserRoundPlus },
  ] as const;
  return (
    <nav aria-label={L.title} className="border-t border-border">
      <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-3 py-1.5 sm:px-4 md:justify-center md:gap-2">
        <span className="mr-1 hidden shrink-0 text-sm font-bold md:inline">{L.title}</span>
        {items.map((it) => {
          const on = area === it.key;
          return (
            <Link
              key={it.key}
              href={href(locale === "en" ? "en" : "bn", it.to)}
              aria-current={on ? "page" : undefined}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition",
                on ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <it.icon className="size-4" />
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
