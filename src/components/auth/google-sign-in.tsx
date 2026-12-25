"use client";

import { Loader2 } from "@/components/icons";
import { useCallback, useEffect, useRef, useState } from "react";

import { authClient } from "@/lib/auth/client";

/* Minimal typings for Google Identity Services. */
interface GsiButtonOptions {
  type?: "standard" | "icon";
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  shape?: "rectangular" | "pill" | "circle" | "square";
  logo_alignment?: "left" | "center";
  width?: number;
  locale?: string;
}
interface GsiId {
  initialize(o: {
    client_id: string;
    callback: (r: { credential?: string }) => void;
    nonce?: string;
    ux_mode?: "popup";
    use_fedcm_for_button?: boolean;
    itp_support?: boolean;
    context?: "signin" | "signup" | "use";
  }): void;
  renderButton(el: HTMLElement, o: GsiButtonOptions): void;
}
declare global {
  interface Window {
    google?: { accounts?: { id?: GsiId } };
  }
}

const GSI_SRC = "https://accounts.google.com/gsi/client";
let gsiPromise: Promise<GsiId> | null = null;
function loadGsi(): Promise<GsiId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  gsiPromise ??= new Promise<GsiId>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = GSI_SRC;
    s.async = true;
    s.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error("gsi")));
    s.onerror = () => {
      gsiPromise = null;
      reject(new Error("gsi"));
    };
    document.head.appendChild(s);
  });
  return gsiPromise;
}

const randomNonce = () => [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, "0")).join("");

// Google only accepts origins registered for the client ID ("Authorised JavaScript origins" in
// Google Cloud). Elsewhere (previews) the plain redirect button is used instead.
const GSI_HOSTS = ["nirdeshona.com", "www.nirdeshona.com", "localhost"];

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3a7.2 7.2 0 0 1-10.8-3.8h-4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z" />
    </svg>
  );
}

export type GoogleLabels = {
  google: string;
  googleSignup: string;
  googleFailed: string;
  signingIn: string;
};

/**
 * "Continue with Google": Google's own button (personalised "Continue as …" when the visitor is
 * signed in to Google; the consent screen shows nirdeshona.com). The ID token is verified by
 * Better Auth and the session starts without leaving the page. When Google's script can't load,
 * or on hosts Google doesn't accept, a plain button uses the redirect flow instead.
 */
export function GoogleSignIn({
  clientId,
  locale,
  mode = "signin",
  callbackURL,
  onSignedIn,
  labels,
}: {
  clientId: string | null;
  locale: string;
  mode?: "signin" | "signup";
  /** Where the redirect fallback returns to. */
  callbackURL: string;
  onSignedIn: () => void;
  labels: GoogleLabels;
}) {
  const box = useRef<HTMLDivElement>(null);
  const nonce = useRef("");
  const [state, setState] = useState<"loading" | "ready" | "fallback" | "working">("loading");
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [dark, setDark] = useState(false);

  // Google draws a fixed-colour button, so redraw it when the site theme changes.
  useEffect(() => {
    const html = document.documentElement;
    const read = () => setDark(html.classList.contains("dark"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(html, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  const onCredential = useCallback(
    async (r: { credential?: string }) => {
      if (!r.credential) return;
      setError(null);
      setState("working");
      const { error } = await authClient.signIn.social({
        provider: "google",
        idToken: { token: r.credential, nonce: nonce.current },
      });
      if (!error) return onSignedIn();
      setError(labels.googleFailed);
      setState("ready");
      setRetry((n) => n + 1); // a nonce works once: draw a fresh button
    },
    [labels.googleFailed, onSignedIn],
  );

  useEffect(() => {
    if (!clientId || !GSI_HOSTS.includes(window.location.hostname)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no Google button on this host
      setState("fallback");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const timeout = new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error("gsi-timeout")), 8000));
        const gsi = await Promise.race([loadGsi(), timeout]);
        if (cancelled || !box.current) return;
        nonce.current = randomNonce();
        gsi.initialize({
          client_id: clientId,
          callback: (r) => void onCredential(r),
          nonce: nonce.current,
          ux_mode: "popup",
          use_fedcm_for_button: true,
          itp_support: true,
          context: mode === "signup" ? "signup" : "signin",
        });
        box.current.innerHTML = "";
        const width = Math.min(400, Math.max(220, Math.floor(box.current.getBoundingClientRect().width)));
        gsi.renderButton(box.current, {
          type: "standard",
          theme: dark ? "filled_black" : "outline",
          size: "large",
          shape: "pill",
          text: mode === "signup" ? "signup_with" : "continue_with",
          logo_alignment: "center",
          width,
          locale: locale === "bn" ? "bn" : "en",
        });
        setState((s) => (s === "working" ? s : "ready"));
      } catch {
        if (!cancelled) setState("fallback");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clientId, mode, onCredential, locale, retry, dark]);

  if (state === "fallback") {
    return (
      <button
        type="button"
        onClick={() => void authClient.signIn.social({ provider: "google", callbackURL })}
        className="flex h-11 w-full items-center justify-center gap-3 rounded-full border border-border bg-card text-sm font-semibold transition hover:bg-muted"
      >
        <GoogleIcon />
        {mode === "signup" ? labels.googleSignup : labels.google}
      </button>
    );
  }

  return (
    <div>
      <div className="relative flex min-h-11 justify-center">
        {/* Google draws its button here. Its iframe is light-scheme; keep the host light too or the
            browser paints a white box behind it in dark mode. */}
        <div ref={box} style={{ colorScheme: "light" }} className={state === "working" ? "pointer-events-none flex w-full justify-center opacity-30" : "flex w-full justify-center"} />
        {state === "loading" && <div className="absolute inset-0 animate-pulse rounded-full border border-border bg-muted" />}
        {state === "working" && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm font-semibold">
            <Loader2 className="size-4 animate-spin" /> {labels.signingIn}
          </div>
        )}
      </div>
      {error && <p className="mt-2 text-center text-xs text-danger">{error}</p>}
    </div>
  );
}
