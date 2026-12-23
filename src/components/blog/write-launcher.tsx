"use client";

import { Loader2, PenLine } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { writeAccess } from "@/app/actions/blog";
import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import type { Dict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

// The editor loads only when someone opens the popup.
const PostEditor = dynamic(() => import("./post-editor").then((m) => m.PostEditor), { ssr: false, loading: () => <Loader2 className="mx-auto my-10 size-6 animate-spin text-muted-foreground" /> });

type Access = Awaited<ReturnType<typeof writeAccess>>;

/**
 * The blog's "Write": opens the post editor in a full-screen popup right where the reader is
 * (no trip to the writing page). Shown only to writers (the team and members an admin made writers).
 */
export function WriteLauncher({ lang, label, B, closed, className }: { lang: "bn" | "en"; label: string; B: Dict["blog"]; closed: { title: string; text: string; toFeed: string }; className: string }) {
  const [open, setOpen] = useState(false);
  const [access, setAccess] = useState<Access | null>(null);
  // The popup's header holds the editor's actions (preview, save, publish).
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const { user } = useAccount();
  const router = useRouter();
  const start = async () => {
    const a = access ?? (await writeAccess(lang).catch((): Access => ({ state: "closed" })));
    if (a.state === "code") return router.push(href(lang, "/dashboard/studio/writing/new"));
    setAccess(a);
    setOpen(true);
  };
  // The blog is written by the team and members made writers; nobody else sees a Write button.
  if (!user?.roles?.includes("writer")) return null;
  return (
    <>
      <button type="button" onClick={() => void start()} className={className}>
        <PenLine className="size-4" /> {label}
      </button>
      <Overlay open={open} onClose={() => setOpen(false)} side="full" title={<span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate">{B.editor.newTitle}</span><span ref={setBar} className="shrink-0 font-normal" /></span>} closeLabel={B.editor.newTitle} z={90} bodyClassName="px-4 pb-6 pt-2 sm:px-6">
        {access?.state === "ok" ? (
          <div className="mx-auto w-full max-w-5xl">
            <PostEditor post={null} categories={access.categories ?? []} uiLocale={lang} base={href(lang, "/dashboard/studio/writing")} canPublish={!!access.canPublish} t={B} bar={bar} />
          </div>
        ) : (
          <div className="mx-auto max-w-lg py-8 text-center">
            <h2 className="text-xl font-bold">{closed.title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{closed.text}</p>
            <Link href={href(lang, "/community")} onClick={() => setOpen(false)} className="mt-5 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">
              {closed.toFeed}
            </Link>
          </div>
        )}
      </Overlay>
    </>
  );
}
