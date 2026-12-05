import { cn } from "@/lib/utils";

/**
 * Decorative background (web.nirdeshona.com style): a fine grid fading from the centre, two pairs
 * of orbit rings (solid + dashed) in opposite corners, and a few tiny dots. Pure CSS, no images.
 */
export function Orbits({ className, grid = true, glow = true }: { className?: string; grid?: boolean; glow?: boolean }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {glow && <div className="absolute left-1/2 top-[42%] size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted/80 blur-3xl" />}
      {grid && <div className="grid-fade opacity-80" />}
      <div className="orbit -left-32 -top-32 size-80" />
      <div className="orbit orbit--dashed -left-20 -top-20 size-56" />
      <div className="orbit -bottom-44 -right-44 size-[520px]" />
      <div className="orbit orbit--dashed -bottom-24 -right-24 size-80" />
      <div className="deco-dot animate-float left-[12%] top-[25%] size-1.5" />
      <div className="deco-dot animate-float right-[16%] top-[30%] size-2 opacity-60 [animation-delay:-2s]" />
      <div className="deco-dot animate-float bottom-[20%] left-[20%] size-2 opacity-60 [animation-delay:-4s]" />
    </div>
  );
}
