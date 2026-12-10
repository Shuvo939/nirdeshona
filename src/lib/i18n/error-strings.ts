/*
 * The error page's few strings, kept apart from dict.ts so the client error boundary doesn't pull
 * the whole dictionary into the browser and SSR bundles. dict.ts reuses these values.
 */
export const ERROR_UI = {
  bn: {
    errorTitle: "কিছু একটা সমস্যা হয়েছে",
    errorText: "পাতাটি এই মুহূর্তে দেখানো যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।",
    retry: "আবার চেষ্টা করুন",
    backHome: "হোমে ফিরুন",
  },
  en: {
    errorTitle: "Something went wrong",
    errorText: "This page can't be shown right now. Please try again in a moment.",
    retry: "Try again",
    backHome: "Back to home",
  },
};
