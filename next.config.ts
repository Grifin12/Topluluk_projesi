import type { NextConfig } from "next";
import type { RemotePattern } from "next/dist/shared/lib/image-config";

const isDev = process.env.NODE_ENV !== "production";

function parseOriginAndPattern(rawUrl: string | undefined): {
  origin: string | null;
  pattern: RemotePattern | null;
} {
  if (!rawUrl) return { origin: null, pattern: null };
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.includes("YOUR_")) {
    return { origin: null, pattern: null };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { origin: null, pattern: null };
    }
    const isLocalHost =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (!isDev && !isLocalHost && parsed.protocol !== "https:") {
      return { origin: null, pattern: null };
    }
    const protocol = parsed.protocol.replace(":", "") as "http" | "https";
    return {
      origin: parsed.origin,
      pattern: {
        protocol,
        hostname: parsed.hostname,
        ...(parsed.port ? { port: parsed.port } : {}),
        pathname: "/**",
      },
    };
  } catch {
    return { origin: null, pattern: null };
  }
}

const supabaseMedia = parseOriginAndPattern(
  process.env.NEXT_PUBLIC_SUPABASE_URL
);
const r2Media = parseOriginAndPattern(
  process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL
);

const r2AccountId = process.env.R2_ACCOUNT_ID?.trim();
const r2UploadOrigin =
  r2AccountId &&
  !r2AccountId.includes("YOUR_") &&
  /^[a-z0-9-]+$/i.test(r2AccountId)
    ? `https://${r2AccountId}.r2.cloudflarestorage.com`
    : "https://*.r2.cloudflarestorage.com";

const dynamicOrigins = Array.from(
  new Set(
    [supabaseMedia.origin, r2Media.origin].filter(
      (origin): origin is string => Boolean(origin)
    )
  )
);

const remotePatterns: RemotePattern[] = [
  supabaseMedia.pattern,
  r2Media.pattern,
  { protocol: "https", hostname: "*.supabase.co", pathname: "/**" },
  { protocol: "https", hostname: "*.r2.dev", pathname: "/**" },
].filter((item): item is RemotePattern => item !== null);

const imgSrcOrigins = ["'self'", "data:", "blob:", ...dynamicOrigins, "https:"].join(" ");
const connectSrcOrigins = ["'self'", ...dynamicOrigins, r2UploadOrigin].join(" ");

const cspDirectives = [
  "default-src 'self'",
  isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src ${imgSrcOrigins}`,
  "font-src 'self' data:",
  `connect-src ${connectSrcOrigins}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: cspDirectives,
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(!isDev
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
