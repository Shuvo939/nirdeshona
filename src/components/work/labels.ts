import type { Dict } from "@/lib/i18n/dict";

import type { ApplyLabels } from "./apply-form";

/** The form's labels from the dictionary (work form + the shared captcha strings). */
export function applyLabels(t: Dict): ApplyLabels {
  return {
    ...t.work.form,
    closed: t.work.closed,
    areas: t.work.area,
    captcha: t.auth.captcha,
    captchaWrong: t.auth.captchaWrong,
    reload: t.auth.reload,
    securityCheck: t.auth.securityCheck,
    captchaRetry: t.auth.captchaRetry,
    error: t.auth.error,
  };
}
