import { UserRole } from "@/types/domain";

export const DEMO_ROLE_COOKIE = "egehht_demo_role";
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 saat

const ALLOWED_COOKIE_ROLES = ["member", "volunteer", "admin"] as const;
export type CookieRole = (typeof ALLOWED_COOKIE_ROLES)[number];

export function isDemoAuthEnabled(): boolean {
  return process.env.ENABLE_DEMO_AUTH === "true";
}

function getSigningSecret(): string | null {
  const envSecret = process.env.DEMO_SESSION_SECRET?.trim();
  if (envSecret) {
    return envSecret;
  }
  if (process.env.NODE_ENV !== "production" && isDemoAuthEnabled()) {
    return "egehht-faz1-demo-session-key-2017-local-preview";
  }
  return null;
}

async function hmacSha256Hex(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(message)
  );
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function signDemoRoleToken(role: CookieRole): Promise<string> {
  if (!isDemoAuthEnabled()) {
    throw new Error("Demo kimlik doğrulama bu ortamda devre dışı.");
  }
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error("DEMO_SESSION_SECRET tanımlı değil.");
  }
  const issuedAt = Date.now().toString();
  const payload = `${role}.${issuedAt}`;
  const sig = await hmacSha256Hex(payload, secret);
  return `${payload}.${sig}`;
}

export async function verifyDemoRoleToken(
  token: string | undefined
): Promise<UserRole> {
  if (!isDemoAuthEnabled() || !token) return "guest";
  const secret = getSigningSecret();
  if (!secret) return "guest";

  const parts = token.split(".");
  if (parts.length !== 3) return "guest";

  const [roleRaw, issuedAtRaw, sigHex] = parts;
  if (!ALLOWED_COOKIE_ROLES.includes(roleRaw as CookieRole)) {
    return "guest";
  }

  const issuedAt = Number(issuedAtRaw);
  const now = Date.now();
  if (
    !Number.isFinite(issuedAt) ||
    issuedAt > now ||
    now - issuedAt > TOKEN_TTL_MS
  ) {
    return "guest";
  }

  const expectedSig = await hmacSha256Hex(
    `${roleRaw}.${issuedAtRaw}`,
    secret
  );
  if (!constantTimeEqual(sigHex, expectedSig)) {
    return "guest";
  }

  return roleRaw as CookieRole;
}
