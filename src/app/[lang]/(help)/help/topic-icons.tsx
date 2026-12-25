import { CreditCard, GraduationCap, ClipboardCheck, Rocket, UserRound, UsersRound, Wrench, type LucideIcon } from "@/components/icons";

/** One icon and tint per help topic (lib/help HELP_TOPICS). */
export const TOPIC_ICON: Record<string, { icon: LucideIcon; tint: string }> = {
  start: { icon: Rocket, tint: "tint-blue" },
  account: { icon: UserRound, tint: "tint-violet" },
  exams: { icon: ClipboardCheck, tint: "tint-amber" },
  courses: { icon: GraduationCap, tint: "tint-green" },
  community: { icon: UsersRound, tint: "tint-rose" },
  plans: { icon: CreditCard, tint: "tint-teal" },
  tools: { icon: Wrench, tint: "tint-blue" },
};
