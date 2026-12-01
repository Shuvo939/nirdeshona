import {
  BookOpen,
  FileText,
  Globe2,
  GraduationCap,
  HeartPulse,
  Quote,
  Scale,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = { GraduationCap, HeartPulse, Globe2, Scale, FileText, Quote, BookOpen, Sparkles };

const BY_SECTION: Record<string, LucideIcon> = {
  education: GraduationCap,
  health: HeartPulse,
  perspective: Globe2,
  legal: Scale,
  documents: FileText,
  quotes: Quote,
};

export function Icon({ name, section, className }: { name?: string | null; section?: string; className?: string }) {
  const C = (name && ICONS[name]) || (section && BY_SECTION[section]) || BookOpen;
  return <C className={className} aria-hidden />;
}
