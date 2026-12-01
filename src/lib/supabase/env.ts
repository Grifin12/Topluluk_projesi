export interface SupabasePublicConfig {
  url: string;
  anonKey: string;
}

export interface R2ServerConfig {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicBaseUrl: string;
}

function isNonPlaceholderValue(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (
    trimmed.includes("YOUR_") ||
    trimmed.includes("REPLACE_WITH") ||
    trimmed === "https://media.ornekdernek.org"
  ) {
    return false;
  }
  return true;
}

function normalizeHttpUrl(raw: string | undefined): string | null {
  if (!isNonPlaceholderValue(raw)) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const isLocalHost =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (
      process.env.NODE_ENV === "production" &&
      !isLocalHost &&
      parsed.protocol !== "https:"
    ) {
      return null;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function getSupabaseConfig(): SupabasePublicConfig | null {
  const url = normalizeHttpUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !isNonPlaceholderValue(anonKey)) {
    return null;
  }
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function getSupabaseServiceRoleKey(): string | null {
  if (typeof window !== "undefined") {
    return null;
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!isNonPlaceholderValue(key)) {
    return null;
  }
  return key;
}

export function isSupabaseAdminConfigured(): boolean {
  return isSupabaseConfigured() && getSupabaseServiceRoleKey() !== null;
}

export function getR2PublicBaseUrl(): string | null {
  return normalizeHttpUrl(process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL);
}

export function getR2ServerConfig(): R2ServerConfig | null {
  if (typeof window !== "undefined") {
    return null;
  }
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.R2_BUCKET_NAME?.trim();
  const publicBaseUrl = getR2PublicBaseUrl();

  if (
    !isNonPlaceholderValue(accountId) ||
    !isNonPlaceholderValue(accessKeyId) ||
    !isNonPlaceholderValue(secretAccessKey) ||
    !isNonPlaceholderValue(bucketName) ||
    !publicBaseUrl
  ) {
    return null;
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicBaseUrl,
  };
}

export function isR2ServerConfigured(): boolean {
  return getR2ServerConfig() !== null;
}

export function isDemoAuthEnabled(): boolean {
  return (
    process.env.ENABLE_DEMO_AUTH === "true" &&
    process.env.NODE_ENV !== "production" &&
    !isSupabaseConfigured()
  );
}
