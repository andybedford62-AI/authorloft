import { describe, it, expect, vi, afterEach } from "vitest";
import { captchaAppliesToHost, verifyTurnstile } from "@/lib/turnstile";

describe("captchaAppliesToHost", () => {
  it("platform domain and its subdomains need the captcha", () => {
    for (const h of ["authorloft.com", "www.authorloft.com", "staging.authorloft.com", "jane.authorloft.com", "WWW.AuthorLoft.com:443"]) {
      expect(captchaAppliesToHost(h)).toBe(true);
    }
  });

  it("author custom domains and localhost skip it", () => {
    expect(captchaAppliesToHost("janesmithbooks.com")).toBe(false);
    expect(captchaAppliesToHost("evilauthorloft.com")).toBe(false);
    expect(captchaAppliesToHost("localhost:3000")).toBe(false);
  });

  it("unknown host fails closed", () => {
    expect(captchaAppliesToHost(null)).toBe(true);
  });
});

describe("verifyTurnstile", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("rejects when the secret is missing", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    expect(await verifyTurnstile("tok")).toBe(false);
  });

  it("rejects a missing token without calling Cloudflare", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await verifyTurnstile(undefined)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("accepts only when Cloudflare says success", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true }) }));
    expect(await verifyTurnstile("tok", "1.2.3.4")).toBe(true);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: false }) }));
    expect(await verifyTurnstile("tok")).toBe(false);
  });

  it("rejects on a network error", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(await verifyTurnstile("tok")).toBe(false);
  });
});
