"use client";

import { Activity, BookOpenText, NotebookPen, PenLine, ChartNoAxesColumn, Flag, Inbox,
  Lightbulb, Mail, MessageSquare, SearchCheck, ClipboardList, FileText, FolderTree, Gauge, GraduationCap, Images, ListChecks, Puzzle, Quote, Trash2, UserCog, Gem, House, Users, LifeBuoy, School, Settings, ShieldCheck, type LucideIcon } from "lucide-react";
import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import { TINTS } from "@/lib/content/tint";

type Item = { href: string; label: string; icon: LucideIcon; show: boolean };

export function AdminNav({ base, canContent, canAdmin, canOwner = false }: { base: string; canContent: boolean; canAdmin: boolean; canOwner?: boolean }) {
  const pathname = usePathname();
  const items: Item[] = [
    { href: "", label: "Overview", icon: Gauge, show: true },
    { href: "/insights", label: "Insights", icon: Lightbulb, show: true },
    { href: "/articles", label: "Articles", icon: BookOpenText, show: canContent },
    { href: "/blog", label: "Blog review", icon: NotebookPen, show: canContent },
    { href: "/writers", label: "Writers", icon: PenLine, show: canContent },
    { href: "/categories", label: "Categories", icon: FolderTree, show: canContent },
    { href: "/documents", label: "Documents", icon: FileText, show: canContent },
    { href: "/media", label: "Media", icon: Images, show: canContent },
    { href: "/seo", label: "SEO", icon: SearchCheck, show: canContent },
    { href: "/quotes", label: "Quotes", icon: Quote, show: canContent },
    { href: "/inbox", label: "Inbox", icon: Inbox, show: canContent },
    { href: "/help", label: "Help centre", icon: LifeBuoy, show: canContent },
    { href: "/tutors", label: "Tutors", icon: School, show: canContent },
    { href: "/tuition", label: "Tuition posts", icon: NotebookPen, show: canContent },
    { href: "/comments", label: "Comments", icon: MessageSquare, show: canContent },
    { href: "/community", label: "Community", icon: Users, show: true },
    { href: "/reports", label: "Reports", icon: Flag, show: canContent },
    { href: "/moderation", label: "Content filter", icon: ShieldCheck, show: canContent },
    { href: "/trash", label: "Trash", icon: Trash2, show: canContent },
    { href: "/questions", label: "Question bank", icon: ListChecks, show: true },
    { href: "/exercises", label: "Exercises", icon: Puzzle, show: true },
    { href: "/exams", label: "Exams", icon: ClipboardList, show: true },
    { href: "/courses", label: "Courses", icon: GraduationCap, show: true },
    { href: "/review", label: "Teacher review", icon: ClipboardList, show: true },
    { href: "/users", label: "Users", icon: UserCog, show: canAdmin },
    { href: "/plans", label: "Plans & limits", icon: Gem, show: canAdmin },
    { href: "/email", label: "E-mail", icon: Mail, show: canAdmin },
    { href: "/home", label: "Homepage", icon: House, show: canAdmin },
    { href: "/settings", label: "Settings", icon: Settings, show: canAdmin },
    { href: "/activity", label: "Activity", icon: Activity, show: canAdmin },
    { href: "/usage", label: "Usage & billing", icon: ChartNoAxesColumn, show: canOwner },
  ];
  return (
    <nav aria-label="admin" className="-mx-4 min-w-0 shrink-0 border-b border-border lg:mx-0 lg:w-56 lg:border-0">
      <ul className="flex gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none] lg:sticky lg:top-24 lg:flex-col lg:rounded-3xl lg:border lg:border-border lg:bg-card lg:p-2 lg:shadow-sm">
        {items
          .filter((i) => i.show)
          .map((i, n) => {
            const full = base + i.href;
            const active = i.href === "" ? pathname === base : pathname.startsWith(full);
            return (
              <li key={i.href} className="shrink-0">
                <Link
                  href={full}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium lg:rounded-2xl ${active ? "bg-primary text-primary-foreground lg:bg-muted lg:text-foreground" : "text-foreground/75 hover:bg-muted"}`}
                >
                  <span className={`grid size-6 shrink-0 place-items-center rounded-md ${TINTS[n % TINTS.length]}`}>
                    <i.icon className="size-3.5" />
                  </span>{" "}
                  {i.label}
                </Link>
              </li>
            );
          })}
      </ul>
    </nav>
  );
}
