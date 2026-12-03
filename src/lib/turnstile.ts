// Cloudflare Turnstile (captcha) — server-side token check for the public
// forms: email sign-up, marketing contact, author-site contact.
// Keys: NEXT_PUBLIC_TURNSTILE_SITE_KEY (widget) + TURNSTILE_SECRET_KEY (here).
// The widget's hostname is authorloft.com, which covers every subdomain;
// author custom domains are not listed, so forms there skip the captcha and
// rely on rate limiting (see captchaAppliesToHost).

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Hostnames the Turnstile widget is registered for: the platform domain and its subdomains. */
export function captchaAppliesToHost(host: string | null | undefined): boolean {
  if (!host) return true; // unknown host: require it (fail closed)
  const h = host.toLowerCase().split(":")[0];
  if (h === "localhost" || h === "127.0.0.1") return false;
  const platform = (process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "authorloft.com").toLowerCase();
  return h === platform || h.endsWith(`.${platform}`);
}

/**
 * True when Cloudflare accepts the token. Fails closed: a missing token,
 * a network error or a missing secret all return false.
 */
export async function verifyTurnstile(token: unknown, ip?: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    console.error("[turnstile] TURNSTILE_SECRET_KEY is not set — rejecting");
    return false;
  }
  if (typeof token !== "string" || !token || token.length > 2048) return false;

  const form = new URLSearchParams({ secret, response: token });
  if (ip && ip !== "unknown") form.set("remoteip", ip);

  try {
    const res = await fetch(VERIFY_URL, { method: "POST", body: form, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (e) {
    console.error("[turnstile] verify failed:", e);
    return false;
  }
}

export const CAPTCHA_FAILED_MESSAGE = "Please complete the security check and try again.";
