export const IBAN_COMPACT_LENGTH = 26; // "TR" + 24 rakam
export const IBAN_FORMATTED_MAX_LENGTH = 32; // 4'lü bloklar + 6 boşluk
export const PHONE_BODY_DIGITS = 10; // Örn. "555 222 3212" (başında sabit 0 ile toplam 11 hane)
export const PHONE_BODY_MAX_LENGTH = 12; // "555 222 3212" -> 10 rakam + 2 boşluk
export const URL_MAX_LENGTH = 300;
export const MAX_COLLAGE_PHOTOS = 6;
export const DATA_IMAGE_MAX_LENGTH = 450_000;

const SAFE_RASTER_DATA_URI_RE =
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const SAFE_LOCAL_ASSET_RE = /^\/(?:images|brand)\/[A-Za-z0-9/_-]+\.(?:svg|png|jpe?g|webp)$/i;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200D\uFEFF]/g;
const HTML_TAG_RE = /<\s*\/?\s*[a-zA-Z!/?]/;
const DANGEROUS_URI_RE = /\b(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/i;
const INLINE_HANDLER_RE = /\bon(?:abort|blur|change|click|dblclick|error|focus|input|keydown|keypress|keyup|load|mousedown|mousemove|mouseout|mouseover|mouseup|reset|resize|scroll|select|submit|unload)\s*=/i;

export function stripControlChars(value: string): string {
  return value.replace(CONTROL_CHARS_RE, "");
}

export function hasDangerousInjectionPattern(value: string): boolean {
  const cleaned = stripControlChars(value);
  return (
    HTML_TAG_RE.test(cleaned) ||
    DANGEROUS_URI_RE.test(cleaned) ||
    INLINE_HANDLER_RE.test(cleaned)
  );
}

export function sanitizeSafeText(value: string): string {
  return stripControlChars(value).trim();
}

export function maskPersonName(fullName: string): string {
  const clean = sanitizeSafeText(fullName);
  if (!clean) return "Anonim";
  return clean
    .split(/\s+/)
    .map((part) => {
      if (part.length <= 1) return "*";
      if (part.length <= 3) {
        return `${part[0]}${"*".repeat(part.length - 1)}`;
      }
      return `${part.slice(0, 3)}***`;
    })
    .join(" ");
}

export function maskEmailAddress(email: string): string {
  const clean = sanitizeSafeText(email);
  const atIdx = clean.indexOf("@");
  if (atIdx <= 0 || atIdx === clean.length - 1) return "***";
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx + 1);
  const visibleLocal = local.length <= 3 ? local[0] : local.slice(0, 2);
  const dotIdx = domain.indexOf(".");
  if (dotIdx > 0) {
    const domainHead = domain.slice(0, dotIdx);
    const domainTail = domain.slice(dotIdx);
    return `${visibleLocal}***@${domainHead[0]}***${domainTail}`;
  }
  return `${visibleLocal}***@${domain[0]}***`;
}

export function maskIban(iban: string): string {
  const compact = compactTurkishIban(iban);
  if (compact.length < 8) return "TR** ****";
  return `${compact.slice(0, 4)} **** **** **** ${compact.slice(-4)}`;
}

export function maskPhoneNumber(phone: string): string {
  const clean = sanitizeSafeText(phone);
  if (!clean) return "";
  const digits = clean.replace(/\D/g, "");
  if (digits.length < 4) return "***";
  return `*** *** ${digits.slice(-4)}`;
}

export function compactTurkishIban(raw: string): string {
  return stripControlChars(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, IBAN_COMPACT_LENGTH);
}

export function formatTurkishIban(raw: string): string {
  const compact = compactTurkishIban(raw);
  return compact.replace(/(.{4})(?=.)/g, "$1 ").slice(0, IBAN_FORMATTED_MAX_LENGTH);
}

export function isValidTurkishIban(raw: string): boolean {
  const compact = compactTurkishIban(raw);
  if (!/^TR\d{24}$/.test(compact)) {
    return false;
  }
  // ISO 7064 Mod-97: ilk 4 karakteri sona taşı, harfleri A=10..Z=35'e çevir (T=29, R=27)
  const rearranged = `${compact.slice(4)}2927${compact.slice(2, 4)}`;
  let remainder = 0;
  for (let i = 0; i < rearranged.length; i++) {
    const digit = rearranged.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) return false;
    remainder = (remainder * 10 + digit) % 97;
  }
  return remainder === 1;
}

export function extractTurkishPhoneBodyDigits(raw: string): string {
  let digits = stripControlChars(raw).replace(/\D/g, "");
  if (digits.startsWith("90") && digits.length > PHONE_BODY_DIGITS) {
    digits = digits.slice(2);
  }
  digits = digits.replace(/^0+/, "");
  return digits.slice(0, PHONE_BODY_DIGITS);
}

export function formatTurkishPhoneBody(raw: string): string {
  const digits = extractTurkishPhoneBodyDigits(raw);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)}`;
}

export function isValidTurkishPhoneBody(raw: string): boolean {
  const digits = extractTurkishPhoneBodyDigits(raw);
  return /^[2-9]\d{9}$/.test(digits);
}

export function toCanonicalTurkishPhone(raw: string): string {
  const body = formatTurkishPhoneBody(raw);
  return body ? `0${body}` : "";
}

export function parseSafeHttpUrl(raw: string): string | null {
  const cleaned = sanitizeSafeText(raw);
  if (!cleaned || cleaned.length > URL_MAX_LENGTH) return null;
  if (hasDangerousInjectionPattern(cleaned)) return null;
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (parsed.protocol === "http:") {
      if (process.env.NODE_ENV === "production") {
        return null;
      }
      const isLocalhost =
        parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      if (!isLocalhost) {
        return null;
      }
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function parseSafeImageSource(raw: string): string | null {
  const cleaned = stripControlChars(raw).trim();
  if (!cleaned) return null;
  if (SAFE_LOCAL_ASSET_RE.test(cleaned) && !cleaned.includes("..")) {
    return cleaned;
  }
  if (
    cleaned.length <= DATA_IMAGE_MAX_LENGTH &&
    SAFE_RASTER_DATA_URI_RE.test(cleaned)
  ) {
    return cleaned;
  }
  const r2Base = process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL?.trim();
  if (r2Base && !hasDangerousInjectionPattern(cleaned) && cleaned.length <= URL_MAX_LENGTH) {
    try {
      const r2Origin = new URL(r2Base).origin;
      const candidate = new URL(cleaned);
      if (
        candidate.origin === r2Origin &&
        (candidate.protocol === "https:" || candidate.protocol === "http:") &&
        !candidate.username &&
        !candidate.password
      ) {
        return candidate.toString();
      }
    } catch {
      // Ignore malformed R2 base URL
    }
  }
  return parseSafeHttpUrl(cleaned);
}

export function sanitizeImageArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const safe = parseSafeImageSource(item);
    if (safe && !unique.includes(safe)) {
      unique.push(safe);
    }
    if (unique.length >= MAX_COLLAGE_PHOTOS) break;
  }
  return unique;
}

export function stripPrototypePollutionKeys(input: unknown): unknown {
  if (Array.isArray(input)) {
    return input.map(stripPrototypePollutionKeys);
  }
  if (input !== null && typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") {
        continue;
      }
      out[key] = stripPrototypePollutionKeys(val);
    }
    return out;
  }
  return input;
}
