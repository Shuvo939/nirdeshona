"use client";

import { AdSlot } from "@/components/ads/ad-slot";
import { useCourseMe } from "@/components/course-kit/me";
import type { AdSlotKey } from "@/lib/ads/core";

/** An ad place in the HSC ICT course: never for its Pro learners (nor ad-free plans, as everywhere). */
export function CourseAd({ slot, className, wideOnly }: { slot: AdSlotKey; className?: string; wideOnly?: boolean }) {
  const { me, loading } = useCourseMe();
  return <AdSlot slot={slot} className={className} wideOnly={wideOnly} off={loading || me?.tier === "pro"} />;
}
