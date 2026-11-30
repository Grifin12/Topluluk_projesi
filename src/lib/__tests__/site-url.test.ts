import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveSiteUrl } from "@/lib/site-url";

describe("resolveSiteUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers NEXT_PUBLIC_SITE_URL when validly configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://dernek.example.org/");
    const headers = new Headers({ host: "localhost:3000" });
    expect(resolveSiteUrl(headers)).toBe("https://dernek.example.org");
  });

  it("uses localhost origin from request headers when NEXT_PUBLIC_SITE_URL is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    const headers = new Headers({ host: "localhost:3000" });
    expect(resolveSiteUrl(headers)).toBe("http://localhost:3000");
  });

  it("uses forwarded host and proto when behind a proxy", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    const headers = new Headers({
      host: "127.0.0.1:3000",
      "x-forwarded-host": "kampuspati.example.org",
      "x-forwarded-proto": "https",
    });
    expect(resolveSiteUrl(headers)).toBe("https://kampuspati.example.org");
  });

  it("rejects malformed host headers and falls back to localhost", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("PORT", "3000");
    const headers = new Headers({ host: "evil.com/path?x=1" });
    expect(resolveSiteUrl(headers)).toBe("http://localhost:3000");
  });

  it("falls back to http://localhost:3000 outside request scope", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("PORT", "");
    expect(resolveSiteUrl(null)).toBe("http://localhost:3000");
  });
});
