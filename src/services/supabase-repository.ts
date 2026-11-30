import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_USER_PREFERENCES,
  siteConfig,
} from "@/config/site";
import { DEMO_ROLE_COOKIE, verifyDemoRoleToken } from "@/lib/demo-auth";
import { maskEmailAddress, maskPersonName, sanitizeSafeText } from "@/lib/security";
import {
  isDemoAuthEnabled,
  isR2ServerConfigured,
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
  ContactMessage,
  ContactTopic,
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

export interface DbProfileRow {
  id: string;
  email: string | null;
  full_name: string;
  phone: string | null;
  university_department: string | null;
  role: Exclude<UserRole, "guest">;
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
  shoulder_height_cm: number | null;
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
  r2_image_key: string | null;
  image_url: string | null;
  gallery_urls: string[] | null;
  r2_keys: string[] | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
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
  is_active: boolean;
  created_at: string;
}

export interface DbNewsPostRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string | null;
  category: NewsCategory;
  published_at: string;
  read_time: string;
  photos: string[] | null;
  is_published: boolean;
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

export interface DbContactMessageRow {
  id: string;
  full_name: string;
  email: string;
  topic: ContactTopic;
  message: string;
  kvkk_consent: boolean;
  created_at: string;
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
    shoulderHeightCm: row.shoulder_height_cm,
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
    r2ImageKey: row.r2_image_key ?? row.r2_keys?.[0] ?? undefined,
  };
}

export function mapApplicationRowToDomain(
  row: DbApplicationRow
): AdoptionApplication {
  const animalMeta = Array.isArray(row.animals)
    ? row.animals[0]
    : row.animals;

  return {
    id: row.id,
    animalId: row.animal_id,
    animalName: animalMeta?.name ?? "Kampüs Dostu",
    animalSlug: animalMeta?.slug ?? "",
    applicantId: row.applicant_id ?? "anonymized",
    applicantName: row.applicant_name,
    applicantEmail: row.applicant_email,
    applicantPhone: row.applicant_phone,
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
  row: DbRehomingRequestRow
): RehomingRequest {
  return {
    id: row.id,
    requesterId: row.requester_id ?? "anonymized",
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    ownerPhone: row.owner_phone,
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

export function mapContactMessageRowToDomain(
  row: DbContactMessageRow
): ContactMessage {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    topic: row.topic,
    message: row.message,
    kvkkConsent: row.kvkk_consent,
    createdAt: formatDateOnly(row.created_at),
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
  if (secFetchSite && secFetchSite === "cross-site") {
    return false;
  }

  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host");
  if (!host) {
    return false;
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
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

export function resolveSiteSettings(row: DbSiteSettingsRow | null): {
  siteContent: SiteContentSettings;
  donationSettings: DonationSettingsData;
} {
  const rawDonation = row?.donation_settings ?? {};
  return {
    siteContent: {
      ...DEFAULT_SITE_CONTENT,
      ...(row?.site_content ?? {}),
    },
    donationSettings: {
      ...DEFAULT_DONATION_SETTINGS,
      ...rawDonation,
      onlineDonationPreviewEnabled:
        typeof rawDonation.onlineDonationPreviewEnabled === "boolean"
          ? rawDonation.onlineDonationPreviewEnabled
          : false,
    },
  };
}

export async function loadSupabaseBootstrapData(actor: ServerActorContext) {
  const client = actor.supabase;
  if (!client) {
    throw new Error("Supabase istemcisi bulunamadı.");
  }

  const isStaff = actor.role === "volunteer" || actor.role === "admin";
  const isAdmin = actor.role === "admin";

  const [
    animalsRes,
    campaignsRes,
    newsRes,
    settingsRes,
    applicationsRes,
    rehomingRes,
    usersRes,
    auditRes,
    kvkkRes,
    contactRes,
  ] = await Promise.all([
    client
      .from("animals")
      .select("*")
      .order("created_at", { ascending: false }),
    client
      .from("donation_campaigns")
      .select("*")
      .order("created_at", { ascending: true }),
    client
      .from("news_posts")
      .select("*")
      .order("published_at", { ascending: false }),
    client
      .from("site_settings")
      .select("id, site_content, donation_settings")
      .eq("id", "default")
      .maybeSingle<DbSiteSettingsRow>(),
    actor.user
      ? isStaff
        ? client
            .from("adoption_applications")
            .select("*, animals(name, slug)")
            .order("created_at", { ascending: false })
        : client
            .from("adoption_applications")
            .select("*, animals(name, slug)")
            .eq("applicant_id", actor.user.id)
            .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as DbApplicationRow[], error: null }),
    actor.user
      ? isStaff
        ? client
            .from("rehoming_requests")
            .select("*")
            .order("created_at", { ascending: false })
        : client
            .from("rehoming_requests")
            .select("*")
            .eq("requester_id", actor.user.id)
            .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as DbRehomingRequestRow[], error: null }),
    isAdmin
      ? client
          .from("profiles")
          .select(
            "id, email, full_name, phone, university_department, role, preferences, created_at, updated_at"
          )
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as DbProfileRow[], error: null }),
    isAdmin
      ? client
          .from("audit_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [] as DbAuditLogRow[], error: null }),
    actor.user
      ? isAdmin
        ? client
            .from("kvkk_deletion_requests")
            .select("*")
            .order("created_at", { ascending: false })
        : client
            .from("kvkk_deletion_requests")
            .select("*")
            .eq("user_id", actor.user.id)
            .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as DbKvkkDeletionRequestRow[], error: null }),
    isStaff
      ? client
          .from("contact_messages")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [] as DbContactMessageRow[], error: null }),
  ]);

  const { siteContent, donationSettings } = resolveSiteSettings(
    settingsRes.data ?? null
  );

  return {
    mode: "supabase" as const,
    demoAuthEnabled: isDemoAuthEnabled(),
    r2Enabled: isR2ServerConfigured(),
    currentUser: actor.user,
    animals: (animalsRes.data ?? []).map((row) =>
      mapAnimalRowToDomain(row as DbAnimalRow)
    ),
    applications: (applicationsRes.data ?? []).map((row) =>
      mapApplicationRowToDomain(row as DbApplicationRow)
    ),
    campaigns: (campaignsRes.data ?? []).map((row) =>
      mapCampaignRowToDomain(row as DbCampaignRow)
    ),
    newsPosts: (newsRes.data ?? []).map((row) =>
      mapNewsPostRowToDomain(row as DbNewsPostRow)
    ),
    rehomingRequests: (rehomingRes.data ?? []).map((row) =>
      mapRehomingRowToDomain(row as DbRehomingRequestRow)
    ),
    managedUsers: (usersRes.data ?? []).map((row) =>
      mapProfileRowToUser(row as DbProfileRow)
    ),
    auditLogs: (auditRes.data ?? []).map((row) =>
      mapAuditLogRowToDomain(row as DbAuditLogRow)
    ),
    kvkkRequests: (kvkkRes.data ?? []).map((row) =>
      mapKvkkRequestRowToDomain(row as DbKvkkDeletionRequestRow)
    ),
    contactMessages: (contactRes.data ?? []).map((row) =>
      mapContactMessageRowToDomain(row as DbContactMessageRow)
    ),
    siteContent,
    donationSettings,
  };
}
