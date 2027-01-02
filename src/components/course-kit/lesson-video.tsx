import type { videoEmbed } from "@/lib/courses/video";

/** The video staff added to a lesson. Nothing of it is fetched from YouTube before it is near the screen. */
export function LessonVideo({ video, title }: { video: NonNullable<ReturnType<typeof videoEmbed>>; title: string }) {
  return (
    <div data-no-pdf className="aspect-video overflow-hidden rounded-3xl bg-black shadow-soft">
      {video.kind === "iframe" ? (
        <iframe src={video.src} title={title} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="size-full" />
      ) : (
        <video src={video.src} controls preload="none" aria-label={title} className="size-full" />
      )}
    </div>
  );
}
