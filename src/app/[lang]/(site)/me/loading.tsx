import { FeedSkeleton, SideSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SideSkeleton>
      <FeedSkeleton />
    </SideSkeleton>
  );
}
