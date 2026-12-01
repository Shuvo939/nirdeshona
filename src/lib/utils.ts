import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Locale-prefixed internal link. */
export function href(locale: string, path: string): string {
  return `/${locale}${path === "/" ? "" : path}`;
}
