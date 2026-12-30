import { KITS, readKey } from "@/lib/course-kit/kit";

/*
 * Lessons that were split or renamed keep their old course row (its key), so progress stays. Old key → the lesson's address now.
 * Names only, so this may be used anywhere; kept in step with the lessons (`row`) by lesson-path.test.ts.
 */
export const RENAMED: Record<string, string> = {
  "ch1/ict-in-life": "gv-communication",
  "ch1/vr-ai-robotics": "virtual-reality",
  "ch1/modern-tech": "cryosurgery",
  "ch1/ethics-cyber": "ict-ethics",
  "ch2/media-wireless": "communication-media",
  "ch2/networks-devices": "computer-network",
  "ch3/codes": "bcd-code",
  "ch3/digital-circuits": "half-adder",
  "ch4/links-images-lists": "hyperlinks",
  "ch4/forms-css": "html-forms",
};

/** Course row key → the lesson key of the course ("ch1/vr-ai-robotics" → "ch1/virtual-reality"). */
export const lessonKeyOfRow = (rowKey: string): string => (RENAMED[rowKey] ? `${rowKey.split("/")[0]}/${RENAMED[rowKey]}` : rowKey);

/** "ch3/conversion" → the lesson's page inside the course player. */
export function ictLessonPath(rowKey: string): string | null {
  const k = readKey(lessonKeyOfRow(rowKey));
  return k?.kit.id === "ict" ? `${KITS.ict.path}/${k.unitSlug}/${k.lesson}` : null;
}
