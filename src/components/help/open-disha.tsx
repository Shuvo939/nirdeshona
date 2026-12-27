"use client";

import { useEffect } from "react";

import { openSathi } from "./open-sathi";

/** Opens Disha's popup once when its page is shown. */
export function OpenDisha() {
  useEffect(() => {
    const t = setTimeout(() => openSathi(), 0);
    return () => clearTimeout(t);
  }, []);
  return null;
}
