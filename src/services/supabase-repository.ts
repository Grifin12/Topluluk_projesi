import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_USER_PREFERENCES,
  siteConfig,
} from "@/config/site";
import { DEMO_ROLE_COOKIE, verifyDemoRoleToken } from "@/lib/demo-auth";
import {
  adminDonationSettingsSchema,
  adminSiteContentSchema,
} from "@/lib/schemas/forms";
import { maskEmailAddress, maskPersonName, sanitizeSafeText } from "@/lib/security";
import {
  isDemoAuthEnabled,
  isSupabaseConfigured,
} from "@/lib/supabase/env";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import type {
  AdoptionApplication,
  Animal,
  AnimalGender,
  AnimalSpecies,
  AnimalStatus,
  ApplicationStatus,
  AuditLogCategory,
  AuditLogEntry,
  DemoUser,
  DonationCampaign,
  EnergyLevel,
  KvkkDeletionRequest,
  NewsCategory,
  NewsPost,
  RehomingRequest,
  RehomingRequestStatus,
  SiteContentSettings,
  UserPreferences,
  UserRole,
  VaccineKey,
} from "@/types/domain";
import { cookies } from "next/headers";

export interface DonationSettingsData {
  donationPlatformUrl: string;
  donationPlatformLabel: string;
  ibanNumber: string;
  ibanAccountHolder: string;
  bankName: string;
  donationPermitNumber: string;
  onlineDonationPreviewEnabled: boolean;
}

export interface ServerActorContext {
  mode: "supabase" | "local";
  supabase: SupabaseClient | null;
  adminClient: SupabaseClient | null;
  user: DemoUser | null;
  role: UserRole;
}

export const ANIMAL_SELECT_COLUMNS =
  "id, slug, name, species, age_months, gender, size_label, sterilized, vaccinated, vaccines, has_microchip, has_passport, energy_level, special_care_note, cat_friendly, dog_friendly, apartment_friendly, temperament_summary, story, location_note, status, image_url, gallery_urls";

export const CAMPAIGN_SELECT_COLUMNS =
  "id, slug, title, description, target_amount_try, collected_amount_try, permit_reference, category";

export const NEWS_SUMMARY_SELECT_COLUMNS =
  "id, slug, title, excerpt, category, published_at, read_time, photos";

export const NEWS_DETAIL_SELECT_COLUMNS =
  "id, slug, title, excerpt, content, category, published_at, read_time, photos";

export const APPLICATION_SELECT_COLUMNS =
  "id, animal_id, applicant_id, applicant_name, applicant_email, applicant_phone, housing_type, has_other_pets, experience_note, kvkk_consent, status, reviewer_note, created_at, animals(name, slug)";

export const REHOMING_SELECT_COLUMNS =
  "id, requester_id, owner_name, owner_email, owner_phone, animal_name, species, age_months, gender, size_label, location_note, sterilized, vaccinated, vaccines, has_microchip, has_passport, energy_level, special_care_note, cat_friendly, dog_friendly, apartment_friendly, urgency, rehoming_reason, temperament_summary, story, gallery_urls, kvkk_consent, status, published_animal_slug, reviewer_note, created_at";

export const MANAGED_USER_SELECT_COLUMNS =
  "id, email, full_name, university_department, role";

export const AUDIT_LOG_SELECT_COLUMNS =
  "id, actor_masked, actor_role, category, action, target_summary, severity, created_at";

export const KVKK_REQUEST_SELECT_COLUMNS =
  "id, user_id, user_name_masked, status, reason, created_at";

export interface DbManagedUserRow {
  id: string;
  email: string | null;
  full_name: string;
  university_department: string | null;
  role: Exclude<UserRole, "guest">;
}

export interface DbProfileRow extends DbManagedUserRow {
  phone: string | null;
  preferences: Partial<UserPreferences> | null;
  created_at: string;
  updated_at: string;
}

export interface DbAnimalRow {
  id: string;
  slug: string;
  name: string;
  species: AnimalSpecies;
  age_months: number;
  gender: AnimalGender;
  shoulder_height_cm?: number | null;
  size_label: string;
  sterilized: boolean;
  vaccinated: boolean;
  vaccines: string[] | null;
  has_microchip: boolean | null;
  has_passport: boolean | null;
  energy_level: EnergyLevel | null;
  special_care_note: string | null;
  cat_friendly: boolean;
  dog_friendly: boolean;
  apartment_friendly: boolean;
  temperament_summary: string;
  story: string;
  location_note: string;
  status: AnimalStatus | "taslak";
  r2_image_key?: string | null;
  image_url: string | null;
  gallery_urls: string[] | null;
  r2_keys?: string[] | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DbApplicationRow {
  id: string;
  animal_id: string;
  applicant_id: string | null;
  applicant_name: string;
  applicant_email: string;
  applicant_phone: string;
  housing_type: string;
  has_other_pets: boolean;
  experience_note: string;
  kvkk_consent: boolean;
  status: ApplicationStatus;
  reviewer_note: string | null;
  created_at: string;
  animals?: { name: string; slug: string } | { name: string; slug: string }[] | null;
}

export interface DbCampaignRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  target_amount_try: number;
  collected_amount_try: number;
  permit_reference: string;
  category: "tedavi" | "mama" | "kisirlastirma";
  is_active?: boolean;
  created_at?: string;
}

export interface DbNewsPostRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content?: string | null;
  category: NewsCategory;
  published_at: string;
  read_time: string;
  photos: string[] | null;
  is_published?: boolean;
}

export interface DbRehomingRequestRow {
  id: string;
  requester_id: string | null;
  owner_name: string;
  owner_email: string;
  owner_phone: string;
  animal_name: string;
  species: AnimalSpecies;
  age_months: number;
  gender: AnimalGender;
  size_label: string;
  location_note: string;
  sterilized: boolean;
  vaccinated: boolean;
  vaccines: string[] | null;
  has_microchip: boolean | null;
  has_passport: boolean | null;
  energy_level: EnergyLevel | null;
  special_care_note: string | null;
  cat_friendly: boolean;
  dog_friendly: boolean;
  apartment_friendly: boolean;
  urgency: "normal" | "acil";
  rehoming_reason: string;
  temperament_summary: string;
  story: string;
  gallery_urls: string[] | null;
  kvkk_consent: boolean;
  status: RehomingRequestStatus;
  published_animal_slug: string | null;
  reviewer_note: string | null;
  created_at: string;
}

export interface DbAuditLogRow {
  id: string;
  actor_masked: string;
  actor_role: UserRole;
  category: AuditLogCategory;
  action: string;
  target_summary: string;
  severity: "info" | "warning" | "critical";
  created_at: string;
}

export interface DbSiteSettingsRow {
  id: string;
  site_content: Partial<SiteContentSettings> | null;
  donation_settings: Partial<DonationSettingsData> | null;
}

export interface DbKvkkDeletionRequestRow {
  id: string;
  user_id: string | null;
  user_name_masked: string;
  status: "beklemede" | "tamamlandi";
  reason: string | null;
  created_at: string;
}

export const DEFAULT_DONATION_SETTINGS: DonationSettingsData = {
  donationPlatformUrl: siteConfig.donationPlatformUrl,
  donationPlatformLabel: siteConfig.donationPlatformLabel,
  ibanNumber: siteConfig.ibanPlaceholder,
  ibanAccountHolder: siteConfig.ibanAccountHolder,
  bankName: siteConfig.bankName,
  donationPermitNumber: siteConfig.donationPermitNumber,
  onlineDonationPreviewEnabled: false,
};

const VALID_VACCINE_KEYS = new Set<VaccineKey>([
  "karma",
  "kuduz",
  "ic_dis_parazit",
  "losemi",
  "bronsin",
]);

function normalizeVaccines(raw: string[] | null | undefined): VaccineKey[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is VaccineKey =>
    VALID_VACCINE_KEYS.has(v as VaccineKey)
  );
}

function formatDateOnly(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) {
    return isoOrDate.slice(0, 10);
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function formatLocalTimestamp(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) {
    return isoOrDate;
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function formatTurkishNewsDate(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function slugifyTurkish(text: string): string {
  const map: Record<string, string> = {
    ç: "c",
    ğ: "g",
    ı: "i",
    ö: "o",
    ş: "s",
    ü: "u",
    Ç: "c",
    Ğ: "g",
    İ: "i",
    Ö: "o",
    Ş: "s",
    Ü: "u",
  };
  return text
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function mapProfileRowToUser(row: DbProfileRow): DemoUser {
  return {
    id: row.id,
    name: row.full_name,
    email: row.email ?? "",
    role: row.role,
    department: row.university_department ?? undefined,
    phone: row.phone ?? undefined,
    preferences: row.preferences
      ? { ...DEFAULT_USER_PREFERENCES, ...row.preferences }
      : undefined,
  };
}

export function mapManagedUserSummaryToDomain(row: DbManagedUserRow): DemoUser {
  return {
    id: row.id,
    name: row.full_name,
    email: row.email ?? "",
    role: row.role,
    department: row.university_department ?? undefined,
  };
}

export function mapAnimalRowToDomain(row: DbAnimalRow): Animal {
  const gallery = Array.isArray(row.gallery_urls)
    ? row.gallery_urls.filter(Boolean)
    : [];
  const fallbackImg = "/brand/favicon-mark.svg";
  const imageUrl = row.image_url || gallery[0] || fallbackImg;
  const safeStatus: AnimalStatus =
    row.status === "taslak" ? "tedavide" : row.status;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    species: row.species,
    ageMonths: row.age_months,
    gender: row.gender,
    shoulderHeightCm: row.shoulder_height_cm ?? null,
    sizeLabel: row.size_label,
    sterilized: row.sterilized,
    vaccinated: row.vaccinated,
    vaccines: normalizeVaccines(row.vaccines),
    hasMicrochip: Boolean(row.has_microchip),
    hasPassport: Boolean(row.has_passport),
    energyLevel: row.energy_level ?? "orta",
    specialCareNote: row.special_care_note ?? undefined,
    catFriendly: row.cat_friendly,
    dogFriendly: row.dog_friendly,
    apartmentFriendly: row.apartment_friendly,
    temperamentSummary: row.temperament_summary,
    story: row.story,
    locationNote: row.location_note,
    status: safeStatus,
    imageUrl,
    galleryUrls: gallery.length > 0 ? gallery : [imageUrl],
  };
}

export function mapApplicationRowToDomain(
  row: DbApplicationRow,
  options?: { maskContactPii?: boolean; currentUserId?: string }
): AdoptionApplication {
  const animalMeta = Array.isArray(row.animals)
    ? row.animals[0]
    : row.animals;
  const isSelf = Boolean(
    options?.currentUserId && row.applicant_id === options.currentUserId
  );
  const isClosed = row.status === "onaylandi" || row.status === "reddedildi";
  const shouldMask = Boolean(options?.maskContactPii && isClosed && !isSelf);

  return {
    id: row.id,
    animalId: row.animal_id,
    animalName: animalMeta?.name ?? "Kampüs Dostu",
    animalSlug: animalMeta?.slug ?? "",
    applicantId: isSelf && row.applicant_id ? row.applicant_id : "",
    applicantName: shouldMask
      ? maskPersonName(row.applicant_name)
      : row.applicant_name,
    applicantEmail: shouldMask
      ? maskEmailAddress(row.applicant_email)
      : row.applicant_email,
    applicantPhone: shouldMask ? "" : row.applicant_phone,
    housingType: row.housing_type,
    hasOtherPets: row.has_other_pets,
    experienceNote: row.experience_note,
    kvkkConsent: row.kvkk_consent,
    status: row.status,
    reviewerNote: row.reviewer_note ?? undefined,
    createdAt: formatDateOnly(row.created_at),
  };
}

export function mapCampaignRowToDomain(row: DbCampaignRow): DonationCampaign {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    targetAmountTry: row.target_amount_try,
    collectedAmountTry: row.collected_amount_try,
    permitReference: row.permit_reference,
    category: row.category,
  };
}

export function mapNewsPostRowToDomain(row: DbNewsPostRow): NewsPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content ?? undefined,
    category: row.category,
    publishedAt: formatTurkishNewsDate(row.published_at),
    readTime: row.read_time,
    photos: Array.isArray(row.photos) ? row.photos : [],
  };
}

export function mapRehomingRowToDomain(
  row: DbRehomingRequestRow,
  options?: { maskContactPii?: boolean; currentUserId?: string }
): RehomingRequest {
  const isSelf = Boolean(
    options?.currentUserId && row.requester_id === options.currentUserId
  );
  const isClosed = row.status !== "incelemede";
  const shouldMask = Boolean(options?.maskContactPii && isClosed && !isSelf);

  return {
    id: row.id,
    requesterId: isSelf && row.requester_id ? row.requester_id : "",
    ownerName: shouldMask ? maskPersonName(row.owner_name) : row.owner_name,
    ownerEmail: shouldMask ? maskEmailAddress(row.owner_email) : row.owner_email,
    ownerPhone: shouldMask ? "" : row.owner_phone,
    animalName: row.animal_name,
    species: row.species,
    ageMonths: row.age_months,
    gender: row.gender,
    sizeLabel: row.size_label,
    locationNote: row.location_note,
    sterilized: row.sterilized,
    vaccinated: row.vaccinated,
    vaccines: normalizeVaccines(row.vaccines),
    hasMicrochip: Boolean(row.has_microchip),
    hasPassport: Boolean(row.has_passport),
    energyLevel: row.energy_level ?? "orta",
    specialCareNote: row.special_care_note ?? undefined,
    catFriendly: row.cat_friendly,
    dogFriendly: row.dog_friendly,
    apartmentFriendly: row.apartment_friendly,
    urgency: row.urgency,
    rehomingReason: row.rehoming_reason,
    temperamentSummary: row.temperament_summary,
    story: row.story,
    galleryUrls: Array.isArray(row.gallery_urls) ? row.gallery_urls : [],
    kvkkConsent: row.kvkk_consent,
    status: row.status,
    publishedAnimalSlug: row.published_animal_slug ?? undefined,
    reviewerNote: row.reviewer_note ?? undefined,
    createdAt: formatDateOnly(row.created_at),
  };
}

export function mapAuditLogRowToDomain(row: DbAuditLogRow): AuditLogEntry {
  return {
    id: row.id,
    timestamp: formatLocalTimestamp(row.created_at),
    actorMasked: row.actor_masked,
    actorRole: row.actor_role,
    category: row.category,
    action: row.action,
    targetSummary: row.target_summary,
    severity: row.severity,
  };
}

export function mapKvkkRequestRowToDomain(
  row: DbKvkkDeletionRequestRow
): KvkkDeletionRequest {
  return {
    id: row.id,
    userId: row.user_id ?? "anonymized",
    userNameMasked: row.user_name_masked,
    status: row.status,
    reason: row.reason ?? undefined,
    createdAt: formatDateOnly(row.created_at),
  };
}

export function verifySameOrigin(request: Request): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (
    secFetchSite &&
    (secFetchSite === "cross-site" || secFetchSite === "same-site")
  ) {
    return false;
  }

  const host =
    request.headers.get("host")?.trim() ||
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (!host) {
    return false;
  }

  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();

  const isValidSourceUrl = (rawUrl: string): boolean => {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.host !== host) {
        return false;
      }
      if (process.env.NODE_ENV === "production") {
        const isLocalHost =
          parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
        if (isLocalHost) {
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        }
        const expectedProto = `${forwardedProto || "https"}:`;
        return parsed.protocol === "https:" && parsed.protocol === expectedProto;
      }
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  };

  const origin = request.headers.get("origin");
  if (origin) {
    return isValidSourceUrl(origin);
  }

  const referer = request.headers.get("referer");
  if (referer) {
    return isValidSourceUrl(referer);
  }

  return process.env.NODE_ENV !== "production";
}

export async function getServerActorContext(): Promise<ServerActorContext> {
  if (!isSupabaseConfigured()) {
    let role: UserRole = "guest";
    if (isDemoAuthEnabled()) {
      const cookieStore = await cookies();
      const token = cookieStore.get(DEMO_ROLE_COOKIE)?.value;
      role = await verifyDemoRoleToken(token);
    }
    return {
      mode: "local",
      supabase: null,
      adminClient: null,
      user: null,
      role,
    };
  }

  const supabase = await createSupabaseServerClient();
  const adminClient = createSupabaseAdminClient();
  if (!supabase) {
    return {
      mode: "local",
      supabase: null,
      adminClient: null,
      user: null,
      role: "guest",
    };
  }

  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    return {
      mode: "supabase",
      supabase,
      adminClient,
      user: null,
      role: "guest",
    };
  }

  const { data: profileData } = await supabase
    .from("profiles")
    .select(
      "id, email, full_name, phone, university_department, role, preferences, created_at, updated_at"
    )
    .eq("id", authUser.id)
    .maybeSingle<DbProfileRow>();

  if (profileData) {
    const mapped = mapProfileRowToUser({
      ...profileData,
      email: profileData.email ?? authUser.email ?? "",
    });
    return {
      mode: "supabase",
      supabase,
      adminClient,
      user: mapped,
      role: mapped.role,
    };
  }

  const fallbackName = sanitizeSafeText(
    String(authUser.user_metadata?.full_name ?? authUser.email?.split("@")[0] ?? "Üye")
  );
  const fallbackUser: DemoUser = {
    id: authUser.id,
    name: fallbackName || "Topluluk Üyesi",
    email: authUser.email ?? "",
    role: "member",
  };

  return {
    mode: "supabase",
    supabase,
    adminClient,
    user: fallbackUser,
    role: "member",
  };
}

export function jsonNoStore(
  body: unknown,
  init?: { status?: number }
): NextResponse {
  return NextResponse.json(body, {
    status: init?.status ?? 200,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}

export function requireSupabaseReady(
  actor: ServerActorContext
): NextResponse | null {
  if (actor.mode !== "supabase" || !actor.supabase) {
    return jsonNoStore(
      {
        ok: false,
        error: "Veritabanı servisi yapılandırılmamış.",
      },
      { status: 503 }
    );
  }
  return null;
}

export function requireRole(
  actor: ServerActorContext,
  allowedRoles: readonly Exclude<UserRole, "guest">[]
): NextResponse | null {
  if (actor.role === "guest") {
    return jsonNoStore(
      { ok: false, error: "Bu işlem için oturum açmanız gerekiyor." },
      { status: 401 }
    );
  }
  if (!allowedRoles.includes(actor.role)) {
    return jsonNoStore(
      { ok: false, error: "Bu işlem için yetkiniz bulunmuyor." },
      { status: 403 }
    );
  }
  return null;
}

export async function writeSupabaseAuditLog(
  actor: ServerActorContext,
  entry: {
    category: AuditLogCategory;
    action: string;
    targetSummary: string;
    severity?: "info" | "warning" | "critical";
  }
): Promise<void> {
  const writer = actor.adminClient ?? actor.supabase;
  if (!writer) return;

  const actorMasked = actor.user
    ? maskPersonName(actor.user.name)
    : maskEmailAddress("anon@system.local");

  await writer.from("audit_logs").insert({
    actor_id: actor.user?.id ?? null,
    actor_masked: actorMasked,
    actor_role: actor.role,
    category: entry.category,
    action: sanitizeSafeText(entry.action).slice(0, 140),
    target_summary: sanitizeSafeText(entry.targetSummary).slice(0, 240),
    severity: entry.severity ?? "info",
  });
}

function parseAllowlistedPartial<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  raw: unknown
): Partial<z.infer<z.ZodObject<T>>> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return {};
  }

  const whole = schema.partial().safeParse(raw);
  if (whole.success) {
    return whole.data as Partial<z.infer<z.ZodObject<T>>>;
  }

  const record = raw as Record<string, unknown>;
  const shape = schema.shape as z.ZodRawShape;
  const picked: Record<string, unknown> = {};
  for (const key of Object.keys(shape)) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) continue;
    if (record[key] === undefined) continue;
    const fieldResult = shape[key].safeParse(record[key]);
    if (fieldResult.success) {
      picked[key] = fieldResult.data;
    }
  }
  return picked as Partial<z.infer<z.ZodObject<T>>>;
}

export function resolveSiteSettings(row: DbSiteSettingsRow | null): {
  siteContent: SiteContentSettings;
  donationSettings: DonationSettingsData;
} {
  const safeSiteContent = parseAllowlistedPartial(
    adminSiteContentSchema,
    row?.site_content
  );
  const safeDonation = parseAllowlistedPartial(
    adminDonationSettingsSchema,
    row?.donation_settings
  );

  return {
    siteContent: {
      ...DEFAULT_SITE_CONTENT,
      ...safeSiteContent,
    },
    donationSettings: {
      ...DEFAULT_DONATION_SETTINGS,
      ...safeDonation,
      onlineDonationPreviewEnabled:
        typeof safeDonation.onlineDonationPreviewEnabled === "boolean"
          ? safeDonation.onlineDonationPreviewEnabled
          : false,
    },
  };
}

export async function loadSupabaseBootstrapData(actor: ServerActorContext) {
  const client = actor.supabase;
  if (!client) {
    throw new Error("Supabase istemcisi bulunamadı.");
  }

  const [
    animalsRes,
    campaignsRes,
    newsRes,
    settingsRes,
    applicationsRes,
    rehomingRes,
    kvkkRes,
  ] = await Promise.all([
    client
      .from("animals")
      .select(ANIMAL_SELECT_COLUMNS)
      .order("created_at", { ascending: false }),
    client
      .from("donation_campaigns")
      .select(CAMPAIGN_SELECT_COLUMNS)
      .order("created_at", { ascending: true }),
    client
      .from("news_posts")
      .select(NEWS_SUMMARY_SELECT_COLUMNS)
      .order("published_at", { ascending: false }),
    client
      .from("site_settings")
      .select("id, site_content, donation_settings")
      .eq("id", "default")
      .maybeSingle<DbSiteSettingsRow>(),
    actor.user
      ? client
          .from("adoption_applications")
          .select(APPLICATION_SELECT_COLUMNS)
          .eq("applicant_id", actor.user.id)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as DbApplicationRow[], error: null }),
    actor.user
      ? client
          .from("rehoming_requests")
          .select(REHOMING_SELECT_COLUMNS)
          .eq("requester_id", actor.user.id)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as DbRehomingRequestRow[], error: null }),
    actor.user
      ? client
          .from("kvkk_deletion_requests")
          .select(KVKK_REQUEST_SELECT_COLUMNS)
          .eq("user_id", actor.user.id)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as DbKvkkDeletionRequestRow[], error: null }),
  ]);

  const { siteContent, donationSettings } = resolveSiteSettings(
    settingsRes.data ?? null
  );
  const demoAuthEnabled = isDemoAuthEnabled();
  const currentUserId = actor.user?.id;

  return {
    mode: "supabase" as const,
    ...(demoAuthEnabled ? { demoAuthEnabled: true } : {}),
    currentUser: actor.user,
    animals: (animalsRes.data ?? []).map((row) =>
      mapAnimalRowToDomain(row as unknown as DbAnimalRow)
    ),
    campaigns: (campaignsRes.data ?? []).map((row) =>
      mapCampaignRowToDomain(row as unknown as DbCampaignRow)
    ),
    newsPosts: (newsRes.data ?? []).map((row) =>
      mapNewsPostRowToDomain(row as unknown as DbNewsPostRow)
    ),
    ...(actor.user
      ? {
          applications: (applicationsRes.data ?? []).map((row) =>
            mapApplicationRowToDomain(row as unknown as DbApplicationRow, {
              currentUserId,
            })
          ),
          rehomingRequests: (rehomingRes.data ?? []).map((row) =>
            mapRehomingRowToDomain(row as unknown as DbRehomingRequestRow, {
              currentUserId,
            })
          ),
          kvkkRequests: (kvkkRes.data ?? []).map((row) =>
            mapKvkkRequestRowToDomain(row as unknown as DbKvkkDeletionRequestRow)
          ),
        }
      : {}),
    siteContent,
    donationSettings,
  };
}
