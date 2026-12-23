"use client";

import { useEffect } from "react";

/** For endless lists (a profile's posts): the site footer steps aside while this page is open. */
export function NoFooter() {
  useEffect(() => {
    document.documentElement.dataset.nofooter = "";
    return () => {
      delete document.documentElement.dataset.nofooter;
    };
  }, []);
  return null;
}
