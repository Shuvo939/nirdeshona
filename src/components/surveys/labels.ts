import type { Dict } from "@/lib/i18n/dict";

import type { SurveyFormLabels } from "./survey-form";

/** The survey form's labels from the dictionary (survey strings + the shared captcha strings). */
export function surveyLabels(t: Dict): SurveyFormLabels {
  return {
    ...t.surveys,
    captcha: t.auth.captcha,
    captchaWrong: t.auth.captchaWrong,
    reload: t.auth.reload,
    securityCheck: t.auth.securityCheck,
    captchaRetry: t.auth.captchaRetry,
    error: t.auth.error,
  };
}
