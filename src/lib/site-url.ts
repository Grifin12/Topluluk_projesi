import { headers } from "next/headers";

const SAFE_HOST_PATTERN =
  /^[a-zA-Z0-9.-]+(:\d{1,5})?$|^\[[0-9a-fA-F:]+\](:\d{1,5})?$/;

function normalizeOrigin(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed || trimmed.includes("YOUR_")) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function isLocalOrPrivateHost(hostWithPort: string): boolean {
  const host = hostWithPort.startsWith("[")
    ? hostWithPort.slice(0, hostWithPort.indexOf("]") + 1).toLowerCase()
    : hostWithPort.split(":")[0].toLowerCase();

  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host.endsWith(".local") ||
    !host.includes(".")
  ) {
    return true;
  }

  return (
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  );
}

/**
 * Resolves the active site origin from `NEXT_PUBLIC_SITE_URL`, incoming request headers,
 * or falls back to the local development origin instead of a nonexistent domain.
 */
export function resolveSiteUrl(
  requestHeaders?: Pick<Headers, "get"> | null
): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    const normalized = normalizeOrigin(configured);
    if (normalized) {
      return normalized;
    }
  }

  if (requestHeaders) {
    const forwardedHost = requestHeaders.get("x-forwarded-host");
    const rawHost = (forwardedHost ?? requestHeaders.get("host") ?? "")
      .split(",")[0]
      .trim();

    if (
      rawHost &&
      !rawHost.includes("..") &&
      SAFE_HOST_PATTERN.test(rawHost) &&
      (process.env.NODE_ENV !== "production" || isLocalOrPrivateHost(rawHost))
    ) {
      const forwardedProto = requestHeaders
        .get("x-forwarded-proto")
        ?.split(",")[0]
        .trim()
        .toLowerCase();

      const protocol =
        forwardedProto === "http" || forwardedProto === "https"
          ? forwardedProto
          : isLocalOrPrivateHost(rawHost) ||
              process.env.NODE_ENV !== "production"
            ? "http"
            : "https";

      const candidate = normalizeOrigin(`${protocol}://${rawHost}`);
      if (candidate) {
        return candidate;
      }
    }
  }

  const vercelUrl =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const normalizedVercel = normalizeOrigin(
      vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`
    );
    if (normalizedVercel) {
      return normalizedVercel;
    }
  }

  const rawPort = process.env.PORT?.trim();
  const port = rawPort && /^\d{1,5}$/.test(rawPort) ? rawPort : "3000";
  return `http://localhost:${port}`;
}

/**
 * Server-only helper that reads the current Next.js request headers (when available)
 * to return the active site base URL for `robots.txt` and `sitemap.xml`.
 */
export async function getSiteUrl(): Promise<string> {
  try {
    const requestHeaders = await headers();
    return resolveSiteUrl(requestHeaders);
  } catch {
    return resolveSiteUrl(null);
  }
}
