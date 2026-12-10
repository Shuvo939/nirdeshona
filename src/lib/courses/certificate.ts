import "server-only";

import { site } from "@/config/site";

/** Certificates are English-only, so one verification address serves every language. */
export const certVerifyUrl = (serial: string) => `${site.url}/en/certificates/${serial}`;

/** "45 minutes", "3 hours 20 min". */
export function certDuration(min: number) {
  if (min < 60) return `${min} minute${min === 1 ? "" : "s"}`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h} hour${h === 1 ? "" : "s"}${m ? ` ${m} min` : ""}`;
}

/** Loaded on first use, so the QR library isn't part of the Worker's startup. */
export async function certQrSvg(url: string): Promise<string> {
  const QRCode = (await import("qrcode")).default;
  return QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0a3f3c", light: "#ffffff" } });
}

/** LinkedIn's "Add licence or certification" form, filled in. */
export function linkedInAddUrl(c: { courseTitle: string; serial: string; issuedAt: Date | string }) {
  const issued = new Date(c.issuedAt);
  return (
    "https://www.linkedin.com/profile/add?" +
    new URLSearchParams({
      startTask: "CERTIFICATION_NAME",
      name: c.courseTitle,
      organizationName: "Nirdeshona",
      issueYear: String(issued.getFullYear()),
      issueMonth: String(issued.getMonth() + 1),
      certUrl: certVerifyUrl(c.serial),
      certId: c.serial,
    }).toString()
  );
}
