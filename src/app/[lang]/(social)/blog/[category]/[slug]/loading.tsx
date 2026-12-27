import { ReadingSkeleton, SideSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SideSkeleton>
      <ReadingSkeleton />
    </SideSkeleton>
  );
}
