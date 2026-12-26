import { Bot } from "@/components/icons";
import { cn } from "@/lib/utils";

/** Disha's face: the same in the list, the bubbles and the chat. */
export function DishaFace({ className, icon = "size-1/2", dot = true }: { className?: string; icon?: string; dot?: boolean }) {
  return (
    <span aria-hidden className={cn("relative grid shrink-0 place-items-center rounded-full bg-primary text-primary-foreground", className)}>
      <Bot className={icon} />
      {dot && <span className="absolute bottom-0 right-0 size-[26%] max-h-3 max-w-3 rounded-full border-2 border-card bg-success" />}
    </span>
  );
}
