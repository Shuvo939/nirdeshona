"use client";

import { useEffect } from "react";

import { queueView } from "@/lib/view-client";

/** Tells the server this page was really opened (by a browser that runs JavaScript). */
export function ViewBeacon({ type, id }: { type: "article" | "thread"; id: string }) {
  useEffect(() => {
    queueView({ type, id });
  }, [type, id]);
  return null;
}
