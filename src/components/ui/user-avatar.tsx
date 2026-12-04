"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/** Profile photo with a letter fallback when there is no image or it fails to load. */
export function UserAvatar({ name, image, className }: { name: string; image?: string | null; className?: string }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // A server-rendered <img> can fail before React attaches onError; check once after hydration.
  useEffect(() => {
    const el = img.current;
    if (el?.complete && el.naturalWidth === 0) setFailed(true);
  }, [image]);
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-accent-soft font-bold text-brand-deep", className)}>
      {image && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} src={image} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
      ) : (
        name.trim().charAt(0).toUpperCase() || "?"
      )}
    </span>
  );
}
