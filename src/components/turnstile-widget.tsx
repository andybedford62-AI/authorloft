"use client";

import { useEffect, useRef, useState } from "react";

// Cloudflare Turnstile widget (managed mode). Loads Cloudflare's script once,
// renders the check, and reports the token through onToken (null when it
// expires or fails). Server check: src/lib/turnstile.ts.

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      remove: (id: string) => void;
      reset:  (id: string) => void;
    };
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { scriptPromise = null; reject(new Error("Turnstile script failed to load")); };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

/** Whether the captcha shows on this page's host (mirrors captchaAppliesToHost on the server). */
export function captchaAppliesHere(): boolean {
  if (typeof window === "undefined") return true;
  const h = window.location.hostname.toLowerCase();
  if (h === "localhost" || h === "127.0.0.1") return false;
  const platform = (process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com").toLowerCase();
  return h === platform || h.endsWith(`.${platform}`);
}

/**
 * Form-side captcha state. `needed` is false on hosts Turnstile isn't
 * registered for (author custom domains, localhost) or when no site key is
 * configured; `ready` is true once the form may be submitted.
 */
export function useCaptcha() {
  const [needed, setNeeded] = useState(false);
  const [token, setToken]   = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    setNeeded(!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && captchaAppliesHere());
  }, []);

  return {
    needed,
    token,
    setToken,
    resetKey,
    ready: !needed || !!token,
    /** Fresh check after a failed submit (tokens are single-use). */
    reset: () => { setToken(null); setResetKey((k) => k + 1); },
  };
}

export function TurnstileWidget({
  onToken,
  resetKey = 0,
  theme = "auto",
  className = "",
}: {
  onToken: (token: string | null) => void;
  /** Change this number to get a fresh check (e.g. after a failed submit). */
  resetKey?: number;
  theme?: "auto" | "light" | "dark";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!siteKey || !ref.current) return;
    let widgetId: string | null = null;
    let cancelled = false;
    onTokenRef.current(null);

    loadScript()
      .then(() => {
        if (cancelled || !ref.current || !window.turnstile) return;
        widgetId = window.turnstile.render(ref.current, {
          sitekey:            siteKey,
          theme,
          callback:           (t: string) => onTokenRef.current(t),
          "expired-callback": () => onTokenRef.current(null),
          "error-callback":   () => onTokenRef.current(null),
        });
      })
      .catch(() => onTokenRef.current(null));

    return () => {
      cancelled = true;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [siteKey, theme, resetKey]);

  if (!siteKey) return null;
  return <div ref={ref} className={className} />;
}
