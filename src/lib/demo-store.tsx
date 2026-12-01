"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_USER_PREFERENCES,
  siteConfig,
} from "@/config/site";
import { formatLocalAuditTimestamp } from "@/lib/formatters";
import {
  adminCampaignCreateSchema,
  adminCampaignUpdateSchema,
  adminNewsSchema,
  adminSiteContentSchema,
  contactFormSchema,
  kvkkDeletionRequestSchema,
  UserProfileSettingsInput,
  userPreferencesSchema,
  userProfileSettingsSchema,
} from "@/lib/schemas/forms";
import {
  formatTurkishIban,
  hasDangerousInjectionPattern,
  isValidTurkishIban,
  maskEmailAddress,
  maskIban,
  maskPersonName,
  parseSafeHttpUrl,
  sanitizeImageArray,
  sanitizeSafeText,
  stripPrototypePollutionKeys,
} from "@/lib/security";
import {
  AdoptionApplication,
  Animal,
  AnimalStatus,
  ApplicationStatus,
  AuditLogCategory,
  AuditLogEntry,
  ContactTopic,
  DataMode,
  DemoUser,
  DonationCampaign,
  KvkkDeletionRequest,
  NewsPost,
  RehomingRequest,
  RehomingRequestStatus,
  SiteContentSettings,
  UserPreferences,
  UserRole,
} from "@/types/domain";

export type AnimalUpdatePayload = Omit<
  Animal,
  "id" | "slug" | "imageUrl" | "shoulderHeightCm"
>;

export interface DonationSettingsPayload {
  donationPlatformUrl: string;
  donationPlatformLabel: string;
  ibanNumber: string;
  ibanAccountHolder: string;
  bankName: string;
  donationPermitNumber: string;
  onlineDonationPreviewEnabled: boolean;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export interface DemoStoreValue {
  dataMode: DataMode;
  demoAuthEnabled: boolean;
  storageWarning: string | null;
  bootstrapError: string | null;
  currentUser: DemoUser | null;
  animals: Animal[];
  applications: AdoptionApplication[];
  campaigns: DonationCampaign[];
  newsPosts: NewsPost[];
  managedUsers: DemoUser[];
  rehomingRequests: RehomingRequest[];
  kvkkRequests: KvkkDeletionRequest[];
  donationPermitNumber: string;
  donationPlatformUrl: string;
  donationPlatformLabel: string;
  ibanNumber: string;
  ibanAccountHolder: string;
  bankName: string;
  onlineDonationPreviewEnabled: boolean;
  siteContent: SiteContentSettings;
  auditLogs: AuditLogEntry[];
  appPreferences: UserPreferences;
  resolvedTheme: "light" | "dark";
  isHydrated: boolean;
  loginAsRole: (role: Exclude<UserRole, "guest">) => Promise<void>;
  loginAsCustomMember: (payload: {
    name: string;
    email: string;
    department?: string;
  }) => Promise<void>;
  loginWithPassword: (
    email: string,
    password: string
  ) => Promise<ActionResult>;
  registerWithPassword: (payload: {
    fullName: string;
    email: string;
    password: string;
    department?: string;
  }) => Promise<ActionResult>;
  logout: () => Promise<void>;
  addApplication: (
    payload: Omit<AdoptionApplication, "id" | "status" | "createdAt">
  ) => AdoptionApplication;
  withdrawApplication: (applicationId: string) => Promise<ActionResult>;
  updateApplicationStatus: (
    applicationId: string,
    status: ApplicationStatus,
    reviewerNote?: string
  ) => ActionResult;
  addAnimal: (
    payload: AnimalUpdatePayload
  ) => { ok: boolean; error?: string; animal?: Animal };
  updateAnimal: (
    animalId: string,
    payload: AnimalUpdatePayload
  ) => ActionResult;
  updateAnimalStatus: (animalId: string, status: AnimalStatus) => void;
  deleteAnimal: (animalId: string) => ActionResult;
  addCampaign: (
    payload: Omit<DonationCampaign, "id" | "slug"> & { slug?: string }
  ) => Promise<ActionResult>;
  updateCampaign: (
    campaignId: string,
    updates: Pick<
      DonationCampaign,
      "title" | "permitReference" | "targetAmountTry" | "collectedAmountTry"
    >
  ) => ActionResult;
  deleteCampaign: (campaignId: string) => ActionResult;
  updateDonationSettings: (payload: DonationSettingsPayload) => ActionResult;
  setOnlineDonationPreviewEnabled: (enabled: boolean) => Promise<ActionResult>;
  addNewsPost: (
    payload: Pick<NewsPost, "title" | "excerpt" | "content" | "category" | "photos">
  ) => ActionResult;
  updateNewsPost: (
    postId: string,
    payload: Pick<NewsPost, "title" | "excerpt" | "content" | "category" | "photos">
  ) => ActionResult;
  deleteNewsPost: (postId: string) => ActionResult;
  updateManagedUserRole: (
    userId: string,
    nextRole: Exclude<UserRole, "guest">
  ) => ActionResult;
  addRehomingRequest: (
    payload: Omit<
      RehomingRequest,
      "id" | "status" | "createdAt" | "publishedAnimalSlug" | "reviewerNote"
    >
  ) => RehomingRequest;
  reviewRehomingRequest: (
    requestId: string,
    nextStatus: RehomingRequestStatus,
    reviewerNote?: string
  ) => { ok: boolean; error?: string; publishedSlug?: string };
  updateSiteContent: (payload: SiteContentSettings) => ActionResult;
  resetSiteContent: () => ActionResult;
  updateProfileAndPreferences: (
    payload: UserProfileSettingsInput
  ) => ActionResult;
  updateDisplayPreferences: (
    partial: Partial<
      Pick<
        UserPreferences,
        "theme" | "fontScale" | "highContrast" | "reduceMotion"
      >
    >
  ) => void;
  submitContactMessage: (payload: {
    fullName: string;
    email: string;
    topic: ContactTopic;
    message: string;
    kvkkConsent: boolean;
  }) => Promise<ActionResult>;
  createKvkkDeletionRequest: (reason?: string) => Promise<ActionResult>;
  resolveKvkkDeletionRequest: (requestId: string) => Promise<ActionResult>;
  recordKvkkExportLog: () => void;
  loadAdminData: (role: "volunteer" | "admin") => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const STORAGE_KEY = "egehht_draft_state_v3";

const DemoStoreContext = createContext<DemoStoreValue | null>(null);

interface StoredState {
  currentUser: DemoUser | null;
  animals: Animal[];
  applications: AdoptionApplication[];
  campaigns: DonationCampaign[];
  newsPosts: NewsPost[];
  managedUsers: DemoUser[];
  rehomingRequests: RehomingRequest[];
  kvkkRequests: KvkkDeletionRequest[];
  donationPermitNumber: string;
  donationPlatformUrl: string;
  donationPlatformLabel: string;
  ibanNumber: string;
  ibanAccountHolder: string;
  bankName: string;
  onlineDonationPreviewEnabled: boolean;
  siteContent: SiteContentSettings;
  auditLogs: AuditLogEntry[];
  appPreferences: UserPreferences;
}

interface BootstrapResponse {
  mode?: DataMode;
  demoAuthEnabled?: boolean;
  currentUser?: DemoUser | null;
  animals?: Animal[];
  applications?: AdoptionApplication[];
  campaigns?: DonationCampaign[];
  newsPosts?: NewsPost[];
  managedUsers?: DemoUser[];
  rehomingRequests?: RehomingRequest[];
  kvkkRequests?: KvkkDeletionRequest[];
  siteContent?: SiteContentSettings;
  donationSettings?: Partial<DonationSettingsPayload>;
  auditLogs?: AuditLogEntry[];
}

function slugifyTurkish(text: string): string {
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
    .replace(/^-+|-+$/g, "");
}

function estimateReadTime(excerpt: string, content?: string): string {
  const combined = `${excerpt} ${content ?? ""}`.trim();
  const wordCount = combined ? combined.split(/\s+/).length : 1;
  const minutes = Math.max(1, Math.ceil(wordCount / 180));
  return `${minutes} dk okuma`;
}

async function requestApiJson<T>(
  url: string,
  init: RequestInit
): Promise<{ ok: boolean; data?: T; error?: string }> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    } & T;
    if (!res.ok || body.ok === false) {
      return {
        ok: false,
        error: body.error ?? `Sunucu isteği başarısız (${res.status}).`,
      };
    }
    return { ok: true, data: body };
  } catch {
    return { ok: false, error: "Sunucuya erişilemedi." };
  }
}

export function DemoStoreProvider({
  children,
  initialSupabaseMode = false,
}: {
  children: React.ReactNode;
  initialSupabaseMode?: boolean;
}) {
  const [dataMode, setDataMode] = useState<DataMode>(
    initialSupabaseMode ? "supabase" : "local"
  );
  const [demoAuthEnabled, setDemoAuthEnabled] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const storageWarningRef = useRef<string | null>(null);

  const [currentUser, setCurrentUser] = useState<DemoUser | null>(null);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [applications, setApplications] = useState<AdoptionApplication[]>([]);
  const [campaigns, setCampaigns] = useState<DonationCampaign[]>([]);
  const [newsPosts, setNewsPosts] = useState<NewsPost[]>([]);
  const [managedUsers, setManagedUsers] = useState<DemoUser[]>([]);
  const [rehomingRequests, setRehomingRequests] = useState<RehomingRequest[]>(
    []
  );
  const [kvkkRequests, setKvkkRequests] = useState<KvkkDeletionRequest[]>([]);
  const [donationPermitNumber, setDonationPermitNumber] = useState<string>(
    siteConfig.donationPermitNumber
  );
  const [donationPlatformUrl, setDonationPlatformUrl] = useState<string>(
    siteConfig.donationPlatformUrl
  );
  const [donationPlatformLabel, setDonationPlatformLabel] = useState<string>(
    siteConfig.donationPlatformLabel
  );
  const [ibanNumber, setIbanNumber] = useState<string>(
    siteConfig.ibanPlaceholder
  );
  const [ibanAccountHolder, setIbanAccountHolder] = useState<string>(
    siteConfig.ibanAccountHolder
  );
  const [bankName, setBankName] = useState<string>(siteConfig.bankName);
  const [onlineDonationPreviewEnabled, setOnlineDonationPreviewEnabledState] =
    useState<boolean>(false);
  const [siteContent, setSiteContent] =
    useState<SiteContentSettings>(DEFAULT_SITE_CONTENT);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [appPreferences, setAppPreferences] = useState<UserPreferences>(
    DEFAULT_USER_PREFERENCES
  );
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [isHydrated, setIsHydrated] = useState(false);

  const hydrateFromLocalStorage = useCallback(async () => {
    try {
      const mock = await import("@/data/mock-data");
      setCurrentUser(mock.DEMO_USERS.member);
      setAnimals(mock.INITIAL_ANIMALS);
      setApplications(mock.INITIAL_APPLICATIONS);
      setCampaigns(mock.DONATION_CAMPAIGNS);
      setNewsPosts(mock.NEWS_POSTS);
      setManagedUsers(mock.INITIAL_MANAGED_USERS);
      setRehomingRequests(mock.INITIAL_REHOMING_REQUESTS);
      setAuditLogs(mock.INITIAL_AUDIT_LOGS);

      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const cleanedJson = stripPrototypePollutionKeys(JSON.parse(raw));
      const parsed =
        cleanedJson && typeof cleanedJson === "object"
          ? (cleanedJson as Partial<StoredState>)
          : {};

      if (Array.isArray(parsed.animals)) {
        setAnimals(
          parsed.animals.map((ani) => ({
            ...ani,
            galleryUrls: sanitizeImageArray(ani.galleryUrls),
          }))
        );
      }
      if (Array.isArray(parsed.applications)) {
        setApplications(parsed.applications);
      }
      if (Array.isArray(parsed.campaigns)) {
        setCampaigns(parsed.campaigns);
      }
      if (Array.isArray(parsed.newsPosts)) {
        const validCats = new Set([
          "Duyuru",
          "Etkinlik",
          "Saha",
          "Kayıp İlanı",
          "Mutlu Son",
        ]);
        setNewsPosts(
          parsed.newsPosts.map((post) => {
            const rawCat = String(post.category);
            const safeCat = validCats.has(rawCat)
              ? post.category
              : rawCat === "Kısırlaştırma"
              ? "Saha"
              : "Duyuru";
            return {
              ...post,
              category: safeCat,
              photos: sanitizeImageArray(post.photos),
            };
          })
        );
      }
      if (Array.isArray(parsed.managedUsers)) {
        setManagedUsers(parsed.managedUsers);
      }
      if (Array.isArray(parsed.rehomingRequests)) {
        setRehomingRequests(
          parsed.rehomingRequests.map((req) => ({
            ...req,
            galleryUrls: sanitizeImageArray(req.galleryUrls),
          }))
        );
      }
      if (Array.isArray(parsed.kvkkRequests)) {
        setKvkkRequests(parsed.kvkkRequests);
      }
      if (
        typeof parsed.donationPermitNumber === "string" &&
        !hasDangerousInjectionPattern(parsed.donationPermitNumber)
      ) {
        setDonationPermitNumber(sanitizeSafeText(parsed.donationPermitNumber));
      }
      if (typeof parsed.donationPlatformUrl === "string") {
        const safeUrl = parseSafeHttpUrl(parsed.donationPlatformUrl);
        if (safeUrl) setDonationPlatformUrl(safeUrl);
      }
      if (
        typeof parsed.donationPlatformLabel === "string" &&
        !hasDangerousInjectionPattern(parsed.donationPlatformLabel)
      ) {
        setDonationPlatformLabel(
          sanitizeSafeText(parsed.donationPlatformLabel)
        );
      }
      if (
        typeof parsed.ibanNumber === "string" &&
        isValidTurkishIban(parsed.ibanNumber)
      ) {
        setIbanNumber(formatTurkishIban(parsed.ibanNumber));
      }
      if (
        typeof parsed.ibanAccountHolder === "string" &&
        !hasDangerousInjectionPattern(parsed.ibanAccountHolder)
      ) {
        setIbanAccountHolder(sanitizeSafeText(parsed.ibanAccountHolder));
      }
      if (
        typeof parsed.bankName === "string" &&
        !hasDangerousInjectionPattern(parsed.bankName)
      ) {
        setBankName(sanitizeSafeText(parsed.bankName));
      }
      if (typeof parsed.onlineDonationPreviewEnabled === "boolean") {
        setOnlineDonationPreviewEnabledState(
          parsed.onlineDonationPreviewEnabled
        );
      }
      if (parsed.siteContent && typeof parsed.siteContent === "object") {
        const parsedSite = adminSiteContentSchema.safeParse({
          ...DEFAULT_SITE_CONTENT,
          ...parsed.siteContent,
        });
        if (parsedSite.success) {
          setSiteContent(parsedSite.data);
        }
      }
      if (Array.isArray(parsed.auditLogs)) {
        setAuditLogs(parsed.auditLogs.slice(0, 200));
      }
      if (parsed.appPreferences && typeof parsed.appPreferences === "object") {
        const parsedPrefs = userPreferencesSchema.safeParse({
          ...DEFAULT_USER_PREFERENCES,
          ...parsed.appPreferences,
        });
        if (parsedPrefs.success) {
          setAppPreferences(parsedPrefs.data);
        }
      }
      if (parsed.currentUser !== undefined) {
        setCurrentUser(parsed.currentUser);
        if (parsed.currentUser?.preferences) {
          const parsedUserPrefs = userPreferencesSchema.safeParse({
            ...DEFAULT_USER_PREFERENCES,
            ...parsed.currentUser.preferences,
          });
          if (parsedUserPrefs.success) {
            setAppPreferences(parsedUserPrefs.data);
          }
        }
      }
    } catch {
      // Ignore malformed local draft state and fall back to defaults
    }
  }, []);

  const applySupabaseBootstrap = useCallback((boot: BootstrapResponse) => {
    setDataMode("supabase");
    setDemoAuthEnabled(Boolean(boot.demoAuthEnabled));
    if (boot.currentUser !== undefined) {
      setCurrentUser(boot.currentUser);
      if (boot.currentUser?.preferences) {
        const parsedPrefs = userPreferencesSchema.safeParse({
          ...DEFAULT_USER_PREFERENCES,
          ...boot.currentUser.preferences,
        });
        if (parsedPrefs.success) {
          setAppPreferences(parsedPrefs.data);
        }
      }
    }
    if (Array.isArray(boot.animals)) setAnimals(boot.animals);
    if (Array.isArray(boot.campaigns)) setCampaigns(boot.campaigns);
    if (Array.isArray(boot.newsPosts)) setNewsPosts(boot.newsPosts);
    setApplications(Array.isArray(boot.applications) ? boot.applications : []);
    setRehomingRequests(
      Array.isArray(boot.rehomingRequests) ? boot.rehomingRequests : []
    );
    setKvkkRequests(Array.isArray(boot.kvkkRequests) ? boot.kvkkRequests : []);
    if (boot.siteContent) setSiteContent(boot.siteContent);
    if (boot.donationSettings) {
      if (boot.donationSettings.donationPermitNumber) {
        setDonationPermitNumber(boot.donationSettings.donationPermitNumber);
      }
      if (boot.donationSettings.donationPlatformUrl) {
        setDonationPlatformUrl(boot.donationSettings.donationPlatformUrl);
      }
      if (boot.donationSettings.donationPlatformLabel) {
        setDonationPlatformLabel(boot.donationSettings.donationPlatformLabel);
      }
      if (boot.donationSettings.ibanNumber) {
        setIbanNumber(boot.donationSettings.ibanNumber);
      }
      if (boot.donationSettings.ibanAccountHolder) {
        setIbanAccountHolder(boot.donationSettings.ibanAccountHolder);
      }
      if (boot.donationSettings.bankName) {
        setBankName(boot.donationSettings.bankName);
      }
      if (
        typeof boot.donationSettings.onlineDonationPreviewEnabled === "boolean"
      ) {
        setOnlineDonationPreviewEnabledState(
          boot.donationSettings.onlineDonationPreviewEnabled
        );
      } else {
        setOnlineDonationPreviewEnabledState(false);
      }
    }
    if (!boot.currentUser || boot.currentUser.role !== "admin") {
      setManagedUsers([]);
      setAuditLogs([]);
    } else {
      if (Array.isArray(boot.managedUsers)) {
        setManagedUsers(boot.managedUsers);
      }
      if (Array.isArray(boot.auditLogs)) {
        setAuditLogs(boot.auditLogs.slice(0, 200));
      }
    }
  }, []);

  const refreshFromBootstrap = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!res.ok) {
        if (initialSupabaseMode) {
          setDataMode("supabase");
          setBootstrapError(
            "Veritabanı bağlantısı kurulamadı. Lütfen sayfayı yenileyin."
          );
          return;
        }
        setDataMode("local");
        await hydrateFromLocalStorage();
        return;
      }
      const boot = (await res.json()) as BootstrapResponse;
      setDemoAuthEnabled(Boolean(boot.demoAuthEnabled));
      setBootstrapError(null);
      if (boot.mode === "supabase") {
        applySupabaseBootstrap(boot);
      } else if (initialSupabaseMode) {
        setDataMode("supabase");
        setBootstrapError(
          "Veritabanı yapılandırması doğrulanamadı. Lütfen yöneticinizle iletişime geçin."
        );
      } else {
        setDataMode("local");
        await hydrateFromLocalStorage();
      }
    } catch {
      if (initialSupabaseMode) {
        setDataMode("supabase");
        setBootstrapError(
          "Sunucuya bağlanılamadı. Lütfen internet bağlantınızı kontrol edip sayfayı yenileyin."
        );
        return;
      }
      setDataMode("local");
      await hydrateFromLocalStorage();
    } finally {
      setIsHydrated(true);
    }
  }, [applySupabaseBootstrap, hydrateFromLocalStorage, initialSupabaseMode]);

  useEffect(() => {
    void refreshFromBootstrap();
  }, [refreshFromBootstrap]);

  useEffect(() => {
    if (!isHydrated || dataMode !== "local") return;
    try {
      const state: StoredState = {
        currentUser,
        animals,
        applications,
        campaigns,
        newsPosts,
        managedUsers,
        rehomingRequests,
        kvkkRequests,
        donationPermitNumber,
        donationPlatformUrl,
        donationPlatformLabel,
        ibanNumber,
        ibanAccountHolder,
        bankName,
        onlineDonationPreviewEnabled,
        siteContent,
        auditLogs,
        appPreferences,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (storageWarningRef.current !== null) {
        storageWarningRef.current = null;
        setStorageWarning(null);
      }
    } catch {
      const warning =
        "Tarayıcı yerel depolama kotası doldu; son değişiklikleriniz yalnızca bu oturumda tutuluyor. Fotoğraf sayısını azaltmayı deneyin.";
      if (storageWarningRef.current !== warning) {
        storageWarningRef.current = warning;
        setStorageWarning(warning);
      }
    }
  }, [
    dataMode,
    currentUser,
    animals,
    applications,
    campaigns,
    newsPosts,
    managedUsers,
    rehomingRequests,
    kvkkRequests,
    donationPermitNumber,
    donationPlatformUrl,
    donationPlatformLabel,
    ibanNumber,
    ibanAccountHolder,
    bankName,
    onlineDonationPreviewEnabled,
    siteContent,
    auditLogs,
    appPreferences,
    isHydrated,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const applyDomPreferences = () => {
      const nextTheme: "light" | "dark" =
        appPreferences.theme === "system"
          ? media.matches
            ? "dark"
            : "light"
          : appPreferences.theme;

      setResolvedTheme(nextTheme);
      root.dataset.theme = nextTheme;
      root.dataset.contrast = appPreferences.highContrast ? "high" : "normal";
      root.dataset.fontScale = appPreferences.fontScale;
      root.dataset.reduceMotion = appPreferences.reduceMotion
        ? "true"
        : "false";
    };

    applyDomPreferences();
    if (appPreferences.theme === "system") {
      media.addEventListener("change", applyDomPreferences);
      return () => media.removeEventListener("change", applyDomPreferences);
    }
  }, [appPreferences]);

  const isStaff =
    currentUser?.role === "volunteer" || currentUser?.role === "admin";
  const isAdmin = currentUser?.role === "admin";

  const appendAuditLog = (
    category: AuditLogCategory,
    action: string,
    targetSummary: string,
    severity: AuditLogEntry["severity"] = "info",
    actorOverride?: DemoUser | null
  ) => {
    const actor = actorOverride === undefined ? currentUser : actorOverride;
    const entry: AuditLogEntry = {
      id: `log-${Date.now().toString().slice(-6)}-${Math.floor(
        Math.random() * 90 + 10
      )}`,
      timestamp: formatLocalAuditTimestamp(),
      actorMasked: actor ? maskPersonName(actor.name) : "Misafir",
      actorRole: actor?.role ?? "guest",
      category,
      action: sanitizeSafeText(action).slice(0, 100),
      targetSummary: sanitizeSafeText(targetSummary).slice(0, 220),
      severity,
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 200));
  };

  const loginAsRole = async (role: Exclude<UserRole, "guest">) => {
    if (!demoAuthEnabled && dataMode === "supabase") {
      return;
    }
    const { DEMO_USERS } = await import("@/data/mock-data");
    const baseUser = DEMO_USERS[role];
    const existing = managedUsers.find((u) => u.id === baseUser.id);
    const targetUser: DemoUser = existing
      ? { ...baseUser, ...existing, role: baseUser.role }
      : baseUser;
    setCurrentUser(targetUser);
    if (targetUser.preferences) {
      setAppPreferences(targetUser.preferences);
    }
    appendAuditLog(
      "yetki",
      "Demo Oturum Geçişi",
      `Aktif rol ${role.toUpperCase()} olarak değiştirildi`,
      role === "admin" ? "warning" : "info",
      targetUser
    );
    try {
      await fetch("/api/demo-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
    } catch {
      // ignore offline preview errors
    }
  };

  const loginAsCustomMember: DemoStoreValue["loginAsCustomMember"] = async (
    payload
  ) => {
    if (!demoAuthEnabled || dataMode === "supabase") {
      return;
    }
    const cleanEmail = sanitizeSafeText(payload.email).toLowerCase();
    const cleanName = sanitizeSafeText(payload.name);
    const cleanDept = payload.department
      ? sanitizeSafeText(payload.department)
      : undefined;

    const existing = managedUsers.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.role === "member"
    );

    const nextUser: DemoUser = existing
      ? {
          ...existing,
          name: cleanName || existing.name,
          department: cleanDept || existing.department,
        }
      : {
          id: `user-member-${Date.now().toString().slice(-5)}`,
          name: cleanName,
          email: cleanEmail,
          role: "member",
          department: cleanDept || "Ege Üniversitesi Üyesi",
        };

    setCurrentUser(nextUser);
    setManagedUsers((prev) => {
      if (prev.some((u) => u.id === nextUser.id)) {
        return prev.map((u) => (u.id === nextUser.id ? nextUser : u));
      }
      return [...prev, nextUser];
    });
    appendAuditLog(
      "yetki",
      "Üye Girişi / Kaydı",
      `Üye: ${maskEmailAddress(nextUser.email)}`,
      "info",
      nextUser
    );

    if (demoAuthEnabled) {
      try {
        await fetch("/api/demo-role", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: "member" }),
        });
      } catch {
        // ignore offline preview errors
      }
    }
  };

  const loginWithPassword: DemoStoreValue["loginWithPassword"] = async (
    email,
    password
  ) => {
    if (dataMode !== "supabase") {
      return {
        ok: false,
        error:
          "E-posta ve şifreyle giriş Supabase modunda aktiftir. Yerel demo modunda hızlı rol girişini kullanabilirsiniz.",
      };
    }
    const res = await requestApiJson<{ user?: DemoUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    await refreshFromBootstrap();
    return { ok: true };
  };

  const registerWithPassword: DemoStoreValue["registerWithPassword"] = async (
    payload
  ) => {
    if (dataMode !== "supabase") {
      return {
        ok: false,
        error:
          "Kalıcı üyelik kaydı Supabase modunda aktiftir. Yerel demo modunda hızlı üye kaydını kullanabilirsiniz.",
      };
    }
    const res = await requestApiJson<{ user?: DemoUser }>(
      "/api/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ ...payload, kvkkConsent: true }),
      }
    );
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    await refreshFromBootstrap();
    return { ok: true };
  };

  const logout = async () => {
    const prevUser = currentUser;
    appendAuditLog(
      "yetki",
      "Oturum Kapatıldı",
      prevUser ? maskEmailAddress(prevUser.email) : "Oturum sonlandırıldı",
      "info",
      prevUser
    );
    setCurrentUser(null);
    try {
      if (dataMode === "supabase") {
        await fetch("/api/auth/logout", { method: "POST" });
      }
      await fetch("/api/demo-role", { method: "DELETE" });
    } catch {
      // ignore offline preview errors
    }
  };

  const addApplication: DemoStoreValue["addApplication"] = (payload) => {
    const created: AdoptionApplication = {
      ...payload,
      id: `app-${Date.now().toString().slice(-5)}`,
      status: "inceleniyor",
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setApplications((prev) => [created, ...prev]);
    appendAuditLog(
      "sahiplendirme",
      "Yeni Sahiplendirme Başvurusu",
      `${created.animalName} · Aday: ${maskPersonName(created.applicantName)}`,
      "info"
    );
    if (dataMode === "supabase") {
      void requestApiJson<{ application?: AdoptionApplication }>(
        "/api/applications",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      ).then((res) => {
        if (res.ok && res.data?.application) {
          const saved = res.data.application;
          setApplications((prev) =>
            prev.map((a) => (a.id === created.id ? saved : a))
          );
        }
      });
    }
    return created;
  };

  const withdrawApplication: DemoStoreValue["withdrawApplication"] = async (
    applicationId
  ) => {
    if (!currentUser) {
      return { ok: false, error: "Bu işlem için oturum açmanız gerekir." };
    }
    const target = applications.find((a) => a.id === applicationId);
    if (!target) {
      return { ok: false, error: "Başvuru bulunamadı." };
    }
    if (target.applicantId !== currentUser.id) {
      return {
        ok: false,
        error: "Yalnızca kendi başvurunuzu geri çekebilirsiniz.",
      };
    }
    if (target.status !== "inceleniyor") {
      return {
        ok: false,
        error:
          "Yalnızca 'İnceleniyor' aşamasındaki başvurular geri çekilebilir.",
      };
    }
    if (dataMode === "supabase") {
      const res = await requestApiJson(
        `/api/applications/${encodeURIComponent(applicationId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
    }
    setApplications((prev) => prev.filter((a) => a.id !== applicationId));
    appendAuditLog(
      "sahiplendirme",
      "Başvuru Geri Çekildi",
      `Başvuru #${applicationId} (${target.animalName})`,
      "info"
    );
    return { ok: true };
  };

  const updateApplicationStatus: DemoStoreValue["updateApplicationStatus"] = (
    applicationId,
    status,
    reviewerNote
  ) => {
    if (!isStaff) {
      return { ok: false, error: "Bu işlem için yetkiniz yok." };
    }
    if (
      !isAdmin &&
      (status === "onaylandi" || status === "reddedildi")
    ) {
      return {
        ok: false,
        error:
          "Kesin sahiplendirme onayı/reddi yalnızca Yönetim Kurulu (Admin) yetkisindedir.",
      };
    }

    if (
      reviewerNote !== undefined &&
      hasDangerousInjectionPattern(reviewerNote)
    ) {
      return {
        ok: false,
        error: "Değerlendirme notunda HTML/betik ifadelerine izin verilmez.",
      };
    }

    const sanitizedNote =
      reviewerNote !== undefined
        ? sanitizeSafeText(reviewerNote).slice(0, 500)
        : undefined;

    setApplications((prev) =>
      prev.map((app) =>
        app.id === applicationId
          ? {
              ...app,
              status,
              reviewerNote:
                sanitizedNote !== undefined ? sanitizedNote : app.reviewerNote,
            }
          : app
      )
    );
    const targetApp = applications.find((a) => a.id === applicationId);
    appendAuditLog(
      "sahiplendirme",
      `Başvuru Durumu: ${status}`,
      `Başvuru #${applicationId} (${targetApp?.animalName ?? "İlan"}) · Aday: ${maskPersonName(
        targetApp?.applicantName ?? "Üye"
      )}`,
      status === "onaylandi" || status === "reddedildi" ? "critical" : "info"
    );
    if (dataMode === "supabase") {
      void requestApiJson(
        `/api/applications/${encodeURIComponent(applicationId)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status, reviewerNote: sanitizedNote }),
        }
      );
    }
    return { ok: true };
  };

  const addAnimal: DemoStoreValue["addAnimal"] = (payload) => {
    if (!isStaff) {
      return {
        ok: false,
        error: "İlan ekleme yetkisi yalnızca Gönüllü veya Admin rollerindedir.",
      };
    }
    const baseSlug = slugifyTurkish(payload.name) || "dostumuz";
    const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    const fallbackImg =
      payload.species === "kedi"
        ? "/images/pets/tarik.svg"
        : "/images/pets/ozzy.svg";
    const safeGallery = sanitizeImageArray(payload.galleryUrls);
    const resolvedGallery = safeGallery.length > 0 ? safeGallery : [fallbackImg];
    const created: Animal = {
      ...payload,
      id: `ani-${Date.now().toString().slice(-5)}`,
      slug: uniqueSlug,
      shoulderHeightCm: payload.species === "kopek" ? 45 : null,
      imageUrl: resolvedGallery[0],
      galleryUrls: resolvedGallery,
    };
    setAnimals((prev) => [created, ...prev]);
    appendAuditLog(
      "sahiplendirme",
      "Yeni Hayvan İlanı Eklendi",
      `${created.name} (${created.species === "kedi" ? "Kedi" : "Köpek"})`,
      "info"
    );
    if (dataMode === "supabase") {
      void requestApiJson<{ animal?: Animal }>("/api/animals", {
        method: "POST",
        body: JSON.stringify(payload),
      }).then((res) => {
        if (res.ok && res.data?.animal) {
          const saved = res.data.animal;
          setAnimals((prev) =>
            prev.map((a) => (a.id === created.id ? saved : a))
          );
        }
      });
    }
    return { ok: true, animal: created };
  };

  const updateAnimal: DemoStoreValue["updateAnimal"] = (animalId, payload) => {
    if (!isStaff) {
      return { ok: false, error: "İlan düzenlemek için yetkiniz yok." };
    }
    const safeGallery = sanitizeImageArray(payload.galleryUrls);
    setAnimals((prev) =>
      prev.map((item) => {
        if (item.id !== animalId) return item;
        const nextGallery =
          payload.galleryUrls !== undefined
            ? safeGallery.length > 0
              ? safeGallery
              : [item.imageUrl]
            : item.galleryUrls;
        return {
          ...item,
          ...payload,
          imageUrl: nextGallery?.[0] ?? item.imageUrl,
          galleryUrls: nextGallery,
        };
      })
    );
    appendAuditLog(
      "sahiplendirme",
      "Hayvan İlanı Güncellendi",
      `${payload.name} (#${animalId}) · Durum: ${payload.status}`,
      "info"
    );
    if (dataMode === "supabase") {
      void requestApiJson(`/api/animals/${encodeURIComponent(animalId)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
    }
    return { ok: true };
  };

  const updateAnimalStatus: DemoStoreValue["updateAnimalStatus"] = (
    animalId,
    status
  ) => {
    if (!isStaff) return;
    const targetAnimal = animals.find((item) => item.id === animalId);
    setAnimals((prev) =>
      prev.map((item) => (item.id === animalId ? { ...item, status } : item))
    );
    appendAuditLog(
      "sahiplendirme",
      "İlan Durumu Güncellendi",
      `${targetAnimal?.name ?? animalId} -> ${status}`,
      status === "yuva_buldu" ? "warning" : "info"
    );
    if (dataMode === "supabase") {
      void requestApiJson(`/api/animals/${encodeURIComponent(animalId)}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
    }
  };

  const deleteAnimal: DemoStoreValue["deleteAnimal"] = (animalId) => {
    if (!isAdmin) {
      return {
        ok: false,
        error: "İlan silme işlemi yalnızca Yönetim Kurulu (Admin) yetkisindedir.",
      };
    }
    const targetAnimal = animals.find((item) => item.id === animalId);
    setAnimals((prev) => prev.filter((item) => item.id !== animalId));
    appendAuditLog(
      "sahiplendirme",
      "Hayvan İlanı Silindi",
      `İlan: ${targetAnimal?.name ?? animalId}`,
      "critical"
    );
    if (dataMode === "supabase") {
      void requestApiJson(`/api/animals/${encodeURIComponent(animalId)}`, {
        method: "DELETE",
      });
    }
    return { ok: true };
  };

  const addCampaign: DemoStoreValue["addCampaign"] = async (payload) => {
    if (!isAdmin) {
      return {
        ok: false,
        error: "Yeni bağış kampanyasını yalnızca Admin oluşturabilir.",
      };
    }
    const parsed = adminCampaignCreateSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Lütfen kampanya bilgilerini kontrol ediniz.",
      };
    }
    const baseSlug =
      slugifyTurkish(parsed.data.slug ?? parsed.data.title) || "kampanya";
    const uniqueSlug = campaigns.some((c) => c.slug === baseSlug)
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const created: DonationCampaign = {
      id: `camp-${Date.now().toString().slice(-5)}`,
      slug: uniqueSlug,
      title: parsed.data.title,
      description: parsed.data.description,
      targetAmountTry: parsed.data.targetAmountTry,
      collectedAmountTry: parsed.data.collectedAmountTry,
      permitReference: parsed.data.permitReference,
      category: parsed.data.category,
    };

    if (dataMode === "supabase") {
      const res = await requestApiJson<{ campaign?: DonationCampaign }>(
        "/api/donations",
        {
          method: "POST",
          body: JSON.stringify({
            ...parsed.data,
            slug: uniqueSlug,
          }),
        }
      );
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      if (res.data?.campaign) {
        created.id = res.data.campaign.id;
        created.slug = res.data.campaign.slug;
      }
    }

    setCampaigns((prev) => [created, ...prev]);
    appendAuditLog(
      "bagis",
      "Yeni Bağış Kampanyası Oluşturuldu",
      `${created.title} · Hedef: ${created.targetAmountTry} TL`,
      "warning"
    );
    return { ok: true };
  };

  const updateCampaign: DemoStoreValue["updateCampaign"] = (
    campaignId,
    updates
  ) => {
    if (!isAdmin) {
      return {
        ok: false,
        error: "Bağış kampanyalarını yalnızca Admin düzenleyebilir.",
      };
    }
    const parsed = adminCampaignUpdateSchema.safeParse(updates);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Lütfen kampanya bilgilerini kontrol ediniz.",
      };
    }
    setCampaigns((prev) =>
      prev.map((camp) =>
        camp.id === campaignId ? { ...camp, ...parsed.data } : camp
      )
    );
    appendAuditLog(
      "bagis",
      "Bağış Kampanyası Güncellendi",
      `${parsed.data.title} · ${parsed.data.collectedAmountTry}/${parsed.data.targetAmountTry} TL`,
      "warning"
    );
    if (dataMode === "supabase") {
      void requestApiJson("/api/donations", {
        method: "PATCH",
        body: JSON.stringify({ campaignId, ...parsed.data }),
      });
    }
    return { ok: true };
  };

  const deleteCampaign: DemoStoreValue["deleteCampaign"] = (campaignId) => {
    if (!isAdmin) {
      return {
        ok: false,
        error: "Bağış fonlarını yalnızca Yönetim Kurulu (Admin) silebilir.",
      };
    }
    const target = campaigns.find((c) => c.id === campaignId);
    setCampaigns((prev) => prev.filter((camp) => camp.id !== campaignId));
    appendAuditLog(
      "bagis",
      "Bağış Kampanyası Silindi",
      target?.title ?? campaignId,
      "critical"
    );
    if (dataMode === "supabase") {
      void requestApiJson(
        `/api/donations?campaignId=${encodeURIComponent(campaignId)}`,
        { method: "DELETE" }
      );
    }
    return { ok: true };
  };

  const updateDonationSettings: DemoStoreValue["updateDonationSettings"] = (
    payload
  ) => {
    if (!isAdmin) {
      return {
        ok: false,
        error: "Bağış kanalı ve IBAN ayarlarını yalnızca Admin güncelleyebilir.",
      };
    }
    setDonationPlatformUrl(payload.donationPlatformUrl.trim());
    setDonationPlatformLabel(payload.donationPlatformLabel.trim());
    setIbanNumber(payload.ibanNumber.trim());
    setIbanAccountHolder(payload.ibanAccountHolder.trim());
    setBankName(payload.bankName.trim());
    setDonationPermitNumber(payload.donationPermitNumber.trim());
    const nextPreviewEnabled =
      typeof payload.onlineDonationPreviewEnabled === "boolean"
        ? payload.onlineDonationPreviewEnabled
        : onlineDonationPreviewEnabled;
    setOnlineDonationPreviewEnabledState(nextPreviewEnabled);
    appendAuditLog(
      "bagis",
      "Bağış Kanalı, IBAN & 2860 Ayarları Güncellendi",
      `IBAN: ${maskIban(payload.ibanNumber)} · Platform: ${payload.donationPlatformLabel}`,
      "critical"
    );
    if (dataMode === "supabase") {
      void requestApiJson("/api/donations", {
        method: "PUT",
        body: JSON.stringify({
          ...payload,
          onlineDonationPreviewEnabled: nextPreviewEnabled,
        }),
      });
    }
    return { ok: true };
  };

  const setOnlineDonationPreviewEnabled: DemoStoreValue["setOnlineDonationPreviewEnabled"] =
    async (enabled) => {
      if (!isAdmin) {
        return {
          ok: false,
          error: "Bu işlem yalnızca Admin yetkisiyle yapılabilir.",
        };
      }
      if (dataMode === "supabase") {
        const res = await requestApiJson<{
          onlineDonationPreviewEnabled?: boolean;
        }>("/api/donations", {
          method: "PATCH",
          body: JSON.stringify({
            kind: "preview_toggle",
            onlineDonationPreviewEnabled: enabled,
          }),
        });
        if (!res.ok) {
          return { ok: false, error: res.error };
        }
      }
      setOnlineDonationPreviewEnabledState(enabled);
      appendAuditLog(
        "bagis",
        "Site İçi Online Bağış Önizlemesi Güncellendi",
        `Önizleme formu ${enabled ? "açıldı (/bagis sayfasında görünür)" : "kapatıldı (/bagis sayfasında gizli)"}`,
        "warning"
      );
      return { ok: true };
    };

  const addNewsPost: DemoStoreValue["addNewsPost"] = (payload) => {
    if (!isAdmin) {
      return { ok: false, error: "Haber ekleme yetkisi yalnızca Admin'dedir." };
    }
    const parsed = adminNewsSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Lütfen haber bilgilerini kontrol edin.",
      };
    }
    const safePhotos = sanitizeImageArray(parsed.data.photos);
    const created: NewsPost = {
      id: `news-${Date.now().toString().slice(-5)}`,
      slug: `${slugifyTurkish(parsed.data.title)}-${Date.now().toString().slice(-3)}`,
      title: parsed.data.title,
      excerpt: parsed.data.excerpt,
      content: parsed.data.content,
      category: parsed.data.category,
      publishedAt: new Date().toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      readTime: estimateReadTime(parsed.data.excerpt, parsed.data.content),
      photos: safePhotos.length > 0 ? safePhotos : undefined,
    };
    setNewsPosts((prev) => [created, ...prev]);
    appendAuditLog(
      "icerik",
      "Haber / Duyuru Yayınlandı",
      `${created.category}: ${created.title}`,
      "info"
    );
    if (dataMode === "supabase") {
      void requestApiJson<{ post?: NewsPost }>("/api/news", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      }).then((res) => {
        if (res.ok && res.data?.post) {
          const saved = res.data.post;
          setNewsPosts((prev) =>
            prev.map((p) => (p.id === created.id ? saved : p))
          );
        }
      });
    }
    return { ok: true };
  };

  const updateNewsPost: DemoStoreValue["updateNewsPost"] = (
    postId,
    payload
  ) => {
    if (!isAdmin) {
      return {
        ok: false,
        error: "Haber düzenleme yetkisi yalnızca Admin'dedir.",
      };
    }
    const parsed = adminNewsSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Lütfen haber bilgilerini kontrol edin.",
      };
    }
    const safePhotos = sanitizeImageArray(parsed.data.photos);
    setNewsPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              title: parsed.data.title,
              excerpt: parsed.data.excerpt,
              content: parsed.data.content,
              category: parsed.data.category,
              readTime: estimateReadTime(
                parsed.data.excerpt,
                parsed.data.content
              ),
              photos: safePhotos.length > 0 ? safePhotos : undefined,
            }
          : post
      )
    );
    appendAuditLog(
      "icerik",
      "Haber / Duyuru Güncellendi",
      `${parsed.data.category}: ${parsed.data.title}`,
      "info"
    );
    if (dataMode === "supabase") {
      void requestApiJson(`/api/news/${encodeURIComponent(postId)}`, {
        method: "PATCH",
        body: JSON.stringify(parsed.data),
      });
    }
    return { ok: true };
  };

  const deleteNewsPost: DemoStoreValue["deleteNewsPost"] = (postId) => {
    if (!isAdmin) {
      return { ok: false, error: "Haber silme yetkisi yalnızca Admin'dedir." };
    }
    const targetPost = newsPosts.find((p) => p.id === postId);
    setNewsPosts((prev) => prev.filter((p) => p.id !== postId));
    appendAuditLog(
      "icerik",
      "Haber / Duyuru Kaldırıldı",
      targetPost?.title ?? postId,
      "warning"
    );
    if (dataMode === "supabase") {
      void requestApiJson(`/api/news/${encodeURIComponent(postId)}`, {
        method: "DELETE",
      });
    }
    return { ok: true };
  };

  const updateManagedUserRole: DemoStoreValue["updateManagedUserRole"] = (
    userId,
    nextRole
  ) => {
    if (!isAdmin) {
      return {
        ok: false,
        error: "Üye rollerini yalnızca Yönetim Kurulu (Admin) değiştirebilir.",
      };
    }
    if (currentUser?.id === userId && nextRole !== "admin") {
      return {
        ok: false,
        error:
          "Güvenlik gereği kendi aktif Admin oturumunuzun yetkisini düşüremezsiniz.",
      };
    }
    const targetUser = managedUsers.find((u) => u.id === userId);
    setManagedUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: nextRole } : u))
    );
    appendAuditLog(
      "yetki",
      "Kullanıcı Rolü Güncellendi",
      `Kullanıcı: ${maskEmailAddress(
        targetUser?.email ?? userId
      )} (${targetUser?.role ?? "?"} -> ${nextRole})`,
      nextRole === "admin" ? "critical" : "warning"
    );
    if (dataMode === "supabase") {
      void requestApiJson("/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({ userId, role: nextRole }),
      });
    }
    return { ok: true };
  };

  const addRehomingRequest: DemoStoreValue["addRehomingRequest"] = (
    payload
  ) => {
    const safeGallery = sanitizeImageArray(payload.galleryUrls);
    const created: RehomingRequest = {
      ...payload,
      galleryUrls: safeGallery.length > 0 ? safeGallery : undefined,
      id: `rehome-${Date.now().toString().slice(-5)}`,
      status: "incelemede",
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setRehomingRequests((prev) => [created, ...prev]);
    appendAuditLog(
      "sahiplendirme",
      "Yeni Yuva Arama Talebi",
      `${created.animalName} · Sahip: ${maskPersonName(created.ownerName)}`,
      "info"
    );
    if (dataMode === "supabase") {
      void requestApiJson<{ request?: RehomingRequest }>("/api/rehoming", {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          galleryUrls: safeGallery,
        }),
      }).then((res) => {
        if (res.ok && res.data?.request) {
          const saved = res.data.request;
          setRehomingRequests((prev) =>
            prev.map((r) => (r.id === created.id ? saved : r))
          );
        }
      });
    }
    return created;
  };

  const reviewRehomingRequest: DemoStoreValue["reviewRehomingRequest"] = (
    requestId,
    nextStatus,
    reviewerNote
  ) => {
    if (!isStaff) {
      return { ok: false, error: "Bu işlem için yetkiniz yok." };
    }
    if (!isAdmin && (nextStatus === "yayinlandi" || nextStatus === "reddedildi")) {
      return {
        ok: false,
        error:
          "Kullanıcı ilan taleplerini kataloğa yayınlama veya reddetme yetkisi yalnızca Admin'dedir.",
      };
    }

    if (
      reviewerNote !== undefined &&
      hasDangerousInjectionPattern(reviewerNote)
    ) {
      return {
        ok: false,
        error: "Değerlendirme notunda HTML/betik ifadelerine izin verilmez.",
      };
    }

    const sanitizedNote =
      reviewerNote !== undefined
        ? sanitizeSafeText(reviewerNote).slice(0, 500)
        : undefined;

    const targetReq = rehomingRequests.find((r) => r.id === requestId);
    if (!targetReq) {
      return { ok: false, error: "İlan talebi bulunamadı." };
    }

    let publishedSlug = targetReq.publishedAnimalSlug;
    if (dataMode === "local" && nextStatus === "yayinlandi" && !publishedSlug) {
      const addedRes = addAnimal({
        name: targetReq.animalName,
        species: targetReq.species,
        ageMonths: targetReq.ageMonths,
        gender: targetReq.gender,
        sizeLabel: targetReq.sizeLabel,
        locationNote: targetReq.locationNote,
        sterilized: targetReq.sterilized,
        vaccinated: targetReq.vaccinated,
        vaccines: targetReq.vaccines,
        hasMicrochip: targetReq.hasMicrochip,
        hasPassport: targetReq.hasPassport,
        energyLevel: targetReq.energyLevel,
        specialCareNote: targetReq.specialCareNote,
        catFriendly: targetReq.catFriendly,
        dogFriendly: targetReq.dogFriendly,
        apartmentFriendly: targetReq.apartmentFriendly,
        status: targetReq.urgency === "acil" ? "acil" : "hazir",
        temperamentSummary: targetReq.temperamentSummary,
        story: `${targetReq.story} (Topluluk üzerinden gelen sahiplendirme talebi)`,
        galleryUrls: targetReq.galleryUrls,
      });
      if (!addedRes.ok || !addedRes.animal) {
        return { ok: false, error: addedRes.error ?? "İlan oluşturulamadı." };
      }
      publishedSlug = addedRes.animal.slug;
    }

    setRehomingRequests((prev) =>
      prev.map((req) =>
        req.id === requestId
          ? {
              ...req,
              status: nextStatus,
              publishedAnimalSlug: publishedSlug,
              reviewerNote:
                sanitizedNote !== undefined ? sanitizedNote : req.reviewerNote,
            }
          : req
      )
    );

    appendAuditLog(
      "sahiplendirme",
      `Yuva Arama Talebi: ${nextStatus}`,
      `Talep #${requestId} (${targetReq.animalName})${
        sanitizedNote ? " · Değerlendirme notu güncellendi" : ""
      }`,
      nextStatus === "yayinlandi" || nextStatus === "reddedildi"
        ? "critical"
        : "info"
    );

    if (dataMode === "supabase") {
      void requestApiJson<{
        rehomingRequest?: RehomingRequest;
        publishedAnimal?: Animal;
        animal?: Animal;
        publishedSlug?: string;
      }>(`/api/rehoming/${encodeURIComponent(requestId)}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          reviewerNote: sanitizedNote,
        }),
      }).then((res) => {
        if (!res.ok || !res.data) return;
        const createdAnimal = res.data.publishedAnimal ?? res.data.animal;
        if (createdAnimal) {
          setAnimals((prev) =>
            prev.some((a) => a.id === createdAnimal.id)
              ? prev
              : [createdAnimal, ...prev]
          );
        }
        const serverReq = res.data.rehomingRequest;
        const serverSlug =
          serverReq?.publishedAnimalSlug ??
          res.data.publishedSlug ??
          createdAnimal?.slug;
        if (serverReq) {
          setRehomingRequests((prev) =>
            prev.map((r) => (r.id === requestId ? serverReq : r))
          );
        } else if (serverSlug) {
          setRehomingRequests((prev) =>
            prev.map((r) =>
              r.id === requestId
                ? { ...r, publishedAnimalSlug: serverSlug }
                : r
            )
          );
        }
      });
    }

    return { ok: true, publishedSlug };
  };

  const updateSiteContent: DemoStoreValue["updateSiteContent"] = (payload) => {
    if (!isAdmin) {
      return {
        ok: false,
        error: "Sayfa içeriklerini yalnızca Yönetim Kurulu (Admin) düzenleyebilir.",
      };
    }
    const parsed = adminSiteContentSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Lütfen sayfa içerik alanlarını kontrol ediniz.",
      };
    }
    setSiteContent(parsed.data);
    appendAuditLog(
      "icerik",
      "Sayfa İçerikleri Güncellendi",
      `İletişim: ${maskEmailAddress(parsed.data.contactEmail)} · Besleme noktası: ${parsed.data.feedingPointsCount}`,
      "warning"
    );
    if (dataMode === "supabase") {
      void requestApiJson("/api/site-content", {
        method: "PUT",
        body: JSON.stringify(parsed.data),
      });
    }
    return { ok: true };
  };

  const resetSiteContent: DemoStoreValue["resetSiteContent"] = () => {
    if (!isAdmin) {
      return {
        ok: false,
        error: "Varsayılan sayfa içeriklerine yalnızca Admin döndürebilir.",
      };
    }
    setSiteContent(DEFAULT_SITE_CONTENT);
    appendAuditLog(
      "icerik",
      "Sayfa İçerikleri Varsayılana Döndürüldü",
      "Tüm yapılandırılmış alanlar sıfırlandı",
      "warning"
    );
    if (dataMode === "supabase") {
      void requestApiJson("/api/site-content", {
        method: "PUT",
        body: JSON.stringify(DEFAULT_SITE_CONTENT),
      });
    }
    return { ok: true };
  };

  const updateProfileAndPreferences: DemoStoreValue["updateProfileAndPreferences"] =
    (payload) => {
      if (!currentUser) {
        return {
          ok: false,
          error: "Profil ayarlarını kaydetmek için oturum açmanız gerekir.",
        };
      }
      const parsed = userProfileSettingsSchema.safeParse(payload);
      if (!parsed.success) {
        return {
          ok: false,
          error:
            parsed.error.issues[0]?.message ??
            "Lütfen profil ve tercih alanlarını kontrol ediniz.",
        };
      }

      const updatedUser: DemoUser = {
        ...currentUser,
        name: parsed.data.fullName,
        phone: parsed.data.phone || undefined,
        department: parsed.data.department || undefined,
        preferences: parsed.data.preferences,
      };

      setCurrentUser(updatedUser);
      setManagedUsers((prev) =>
        prev.map((u) => (u.id === updatedUser.id ? updatedUser : u))
      );
      setAppPreferences(parsed.data.preferences);
      appendAuditLog(
        "yetki",
        "Hesap Profili & Tercihler Güncellendi",
        `Üye: ${maskEmailAddress(updatedUser.email)} · Tema: ${parsed.data.preferences.theme}`,
        "info",
        updatedUser
      );
      if (dataMode === "supabase") {
        void requestApiJson("/api/account", {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        });
      }
      return { ok: true };
    };

  const updateDisplayPreferences: DemoStoreValue["updateDisplayPreferences"] = (
    partial
  ) => {
    const nextPreferences: UserPreferences = {
      ...appPreferences,
      ...partial,
    };
    setAppPreferences(nextPreferences);
    if (currentUser) {
      const updatedUser: DemoUser = {
        ...currentUser,
        preferences: nextPreferences,
      };
      setCurrentUser(updatedUser);
      setManagedUsers((users) =>
        users.map((u) => (u.id === updatedUser.id ? updatedUser : u))
      );
      if (dataMode === "supabase") {
        void requestApiJson("/api/account", {
          method: "PATCH",
          body: JSON.stringify({ preferences: nextPreferences }),
        });
      }
    }
  };

  const submitContactMessage: DemoStoreValue["submitContactMessage"] = async (
    payload
  ) => {
    const parsed = contactFormSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Lütfen iletişim formu alanlarını kontrol ediniz.",
      };
    }

    if (dataMode === "supabase") {
      const res = await requestApiJson("/api/contact", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
    }

    appendAuditLog(
      "sistem",
      "İletişim Mesajı Gönderildi",
      `Konu: ${parsed.data.topic} · Gönderen: ${maskPersonName(parsed.data.fullName)}`,
      "info"
    );
    return { ok: true };
  };

  const createKvkkDeletionRequest: DemoStoreValue["createKvkkDeletionRequest"] =
    async (reason) => {
      if (!currentUser) {
        return {
          ok: false,
          error: "KVKK silme talebi için oturum açmanız gerekir.",
        };
      }
      const parsed = kvkkDeletionRequestSchema.safeParse({ reason });
      if (!parsed.success) {
        return {
          ok: false,
          error:
            parsed.error.issues[0]?.message ??
            "Talep gerekçesi geçersiz karakterler içeriyor.",
        };
      }
      const alreadyPending = kvkkRequests.some(
        (r) => r.userId === currentUser.id && r.status === "beklemede"
      );
      if (alreadyPending) {
        return {
          ok: false,
          error:
            "Zaten beklemede olan bir KVKK silme / anonimleştirme talebiniz bulunuyor.",
        };
      }

      const created: KvkkDeletionRequest = {
        id: `kvkk-${Date.now().toString().slice(-5)}`,
        userId: currentUser.id,
        userNameMasked: maskPersonName(currentUser.name),
        status: "beklemede",
        reason: parsed.data.reason,
        createdAt: formatLocalAuditTimestamp(),
      };

      if (dataMode === "supabase") {
        const res = await requestApiJson<{ request?: KvkkDeletionRequest }>(
          "/api/account/kvkk",
          {
            method: "POST",
            body: JSON.stringify({ reason: parsed.data.reason }),
          }
        );
        if (!res.ok) {
          return { ok: false, error: res.error };
        }
        if (res.data?.request) {
          created.id = res.data.request.id;
        }
      }

      setKvkkRequests((prev) => [created, ...prev]);
      appendAuditLog(
        "sistem",
        "KVKK Md. 7/11 Veri Silme Talebi",
        `Üye: ${maskPersonName(currentUser.name)} (${maskEmailAddress(
          currentUser.email
        )})`,
        "warning"
      );
      return { ok: true };
    };

  const resolveKvkkDeletionRequest: DemoStoreValue["resolveKvkkDeletionRequest"] =
    async (requestId) => {
      if (!isAdmin) {
        return {
          ok: false,
          error:
            "KVKK taleplerini yalnızca Yönetim Kurulu (Admin) sonuçlandırabilir.",
        };
      }
      if (dataMode === "supabase") {
        const res = await requestApiJson("/api/account/kvkk", {
          method: "PATCH",
          body: JSON.stringify({ requestId, status: "tamamlandi" }),
        });
        if (!res.ok) {
          return { ok: false, error: res.error };
        }
      }
      setKvkkRequests((prev) =>
        prev.map((req) =>
          req.id === requestId ? { ...req, status: "tamamlandi" } : req
        )
      );
      appendAuditLog(
        "sistem",
        "KVKK Silme Talebi Sonuçlandırıldı",
        `Talep #${requestId} tamamlandı olarak işaretlendi`,
        "warning"
      );
      return { ok: true };
    };

  const recordKvkkExportLog = () => {
    if (!currentUser) return;
    appendAuditLog(
      "sistem",
      "KVKK Md. 11 Veri Dışa Aktarma",
      `Üye kendi JSON kaydını indirdi (${maskEmailAddress(currentUser.email)})`,
      "info"
    );
  };

  const loadAdminData = useCallback(
    async (role: "volunteer" | "admin") => {
      if (dataMode !== "supabase") return;

      try {
        const staffRequests = [
          fetch("/api/applications", { cache: "no-store" }),
          fetch("/api/rehoming", { cache: "no-store" }),
          fetch("/api/news", { cache: "no-store" }),
        ];
        const adminRequests =
          role === "admin"
            ? [
                fetch("/api/admin/users", { cache: "no-store" }),
                fetch("/api/admin/audit-logs", { cache: "no-store" }),
              ]
            : [];

        const [appsRes, rehomingRes, newsRes, usersRes, auditRes] =
          await Promise.all([...staffRequests, ...adminRequests]);

        if (appsRes?.ok) {
          const body = (await appsRes.json().catch(() => ({}))) as {
            ok?: boolean;
            applications?: AdoptionApplication[];
          };
          if (body.ok !== false && Array.isArray(body.applications)) {
            setApplications(body.applications);
          }
        }

        if (rehomingRes?.ok) {
          const body = (await rehomingRes.json().catch(() => ({}))) as {
            ok?: boolean;
            rehomingRequests?: RehomingRequest[];
          };
          if (body.ok !== false && Array.isArray(body.rehomingRequests)) {
            setRehomingRequests(body.rehomingRequests);
          }
        }

        if (newsRes?.ok) {
          const body = (await newsRes.json().catch(() => ({}))) as {
            ok?: boolean;
            newsPosts?: NewsPost[];
          };
          if (body.ok !== false && Array.isArray(body.newsPosts)) {
            setNewsPosts(body.newsPosts);
          }
        }

        if (role === "admin") {
          if (usersRes?.ok) {
            const body = (await usersRes.json().catch(() => ({}))) as {
              ok?: boolean;
              users?: DemoUser[];
              kvkkRequests?: KvkkDeletionRequest[];
            };
            if (body.ok !== false) {
              if (Array.isArray(body.users)) {
                setManagedUsers(body.users);
              }
              if (Array.isArray(body.kvkkRequests)) {
                setKvkkRequests(body.kvkkRequests);
              }
            }
          }

          if (auditRes?.ok) {
            const body = (await auditRes.json().catch(() => ({}))) as {
              ok?: boolean;
              auditLogs?: AuditLogEntry[];
            };
            if (body.ok !== false && Array.isArray(body.auditLogs)) {
              setAuditLogs(body.auditLogs.slice(0, 200));
            }
          }
        }
      } catch {
        // Ignore transient fetch failures; existing state remains intact
      }
    },
    [dataMode]
  );

  const resetDemoData = async () => {
    if (dataMode === "supabase") {
      await refreshFromBootstrap();
      return;
    }
    const mock = await import("@/data/mock-data");
    setCurrentUser(mock.DEMO_USERS.member);
    setAnimals(mock.INITIAL_ANIMALS);
    setApplications(mock.INITIAL_APPLICATIONS);
    setCampaigns(mock.DONATION_CAMPAIGNS);
    setNewsPosts(mock.NEWS_POSTS);
    setManagedUsers(mock.INITIAL_MANAGED_USERS);
    setRehomingRequests(mock.INITIAL_REHOMING_REQUESTS);
    setKvkkRequests([]);
    setDonationPermitNumber(siteConfig.donationPermitNumber);
    setDonationPlatformUrl(siteConfig.donationPlatformUrl);
    setDonationPlatformLabel(siteConfig.donationPlatformLabel);
    setIbanNumber(siteConfig.ibanPlaceholder);
    setIbanAccountHolder(siteConfig.ibanAccountHolder);
    setBankName(siteConfig.bankName);
    setOnlineDonationPreviewEnabledState(false);
    setSiteContent(DEFAULT_SITE_CONTENT);
    setAuditLogs(mock.INITIAL_AUDIT_LOGS);
    setAppPreferences(DEFAULT_USER_PREFERENCES);
    storageWarningRef.current = null;
    setStorageWarning(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      if (demoAuthEnabled) {
        await fetch("/api/demo-role", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: "member" }),
        });
      }
    } catch {
      // ignore
    }
  };

  return (
    <DemoStoreContext.Provider
      value={{
        dataMode,
        demoAuthEnabled,
        storageWarning,
        bootstrapError,
        currentUser,
        animals,
        applications,
        campaigns,
        newsPosts,
        managedUsers,
        rehomingRequests,
        kvkkRequests,
        donationPermitNumber,
        donationPlatformUrl,
        donationPlatformLabel,
        ibanNumber,
        ibanAccountHolder,
        bankName,
        onlineDonationPreviewEnabled,
        siteContent,
        auditLogs,
        appPreferences,
        resolvedTheme,
        isHydrated,
        loginAsRole,
        loginAsCustomMember,
        loginWithPassword,
        registerWithPassword,
        logout,
        addApplication,
        withdrawApplication,
        updateApplicationStatus,
        addAnimal,
        updateAnimal,
        updateAnimalStatus,
        deleteAnimal,
        addCampaign,
        updateCampaign,
        deleteCampaign,
        updateDonationSettings,
        setOnlineDonationPreviewEnabled,
        addNewsPost,
        updateNewsPost,
        deleteNewsPost,
        updateManagedUserRole,
        addRehomingRequest,
        reviewRehomingRequest,
        updateSiteContent,
        resetSiteContent,
        updateProfileAndPreferences,
        updateDisplayPreferences,
        submitContactMessage,
        createKvkkDeletionRequest,
        resolveKvkkDeletionRequest,
        recordKvkkExportLog,
        loadAdminData,
        resetDemoData,
      }}
    >
      {children}
    </DemoStoreContext.Provider>
  );
}

export function useDemoStore(): DemoStoreValue {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used inside DemoStoreProvider");
  }
  return ctx;
}
