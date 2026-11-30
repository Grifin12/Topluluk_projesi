export type UserRole = "guest" | "member" | "volunteer" | "admin";

export type HousingType = "apartman" | "bahceli_ev" | "ogrenci_evi" | "diger";
export type ThemePreference = "light" | "dark" | "system";
export type FontScalePreference = "normal" | "large" | "xlarge";
export type VolunteerActivityType =
  | "besleme"
  | "gecici_yuva"
  | "klinik_ulasim"
  | "etkinlik_stant";

export interface UserPreferences {
  defaultHousingType: HousingType;
  hasOtherPetsDefault: boolean;
  volunteerInterested: boolean;
  campusZone: string;
  volunteerActivities: VolunteerActivityType[];
  availability: "hafta_ici" | "hafta_sonu" | "esnek";
  notifyApplicationUpdates: boolean;
  notifyUrgentAndLost: boolean;
  notifyEvents: boolean;
  theme: ThemePreference;
  fontScale: FontScalePreference;
  highContrast: boolean;
  reduceMotion: boolean;
}

export type AnimalSpecies = "kedi" | "kopek";
export type AnimalGender = "disi" | "erkek";
export type AnimalStatus = "hazir" | "acil" | "tedavide" | "yuva_buldu";
export type VaccineKey =
  | "karma"
  | "kuduz"
  | "ic_dis_parazit"
  | "losemi"
  | "bronsin";
export type EnergyLevel = "sakin" | "orta" | "hareketli";
export type NewsCategory =
  | "Duyuru"
  | "Etkinlik"
  | "Saha"
  | "Kayıp İlanı"
  | "Mutlu Son";

export interface Animal {
  id: string;
  slug: string;
  name: string;
  species: AnimalSpecies;
  ageMonths: number;
  gender: AnimalGender;
  shoulderHeightCm: number | null;
  sizeLabel: string;
  sterilized: boolean;
  vaccinated: boolean;
  vaccines?: VaccineKey[];
  hasMicrochip?: boolean;
  hasPassport?: boolean;
  energyLevel?: EnergyLevel;
  specialCareNote?: string;
  catFriendly: boolean;
  dogFriendly: boolean;
  apartmentFriendly: boolean;
  temperamentSummary: string;
  story: string;
  locationNote: string;
  status: AnimalStatus;
  imageUrl: string;
  galleryUrls?: string[];
  r2ImageKey?: string;
}

export type ApplicationStatus =
  | "inceleniyor"
  | "on_gorusme"
  | "onaylandi"
  | "reddedildi";

export interface AdoptionApplication {
  id: string;
  animalId: string;
  animalName: string;
  animalSlug: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  housingType: string;
  hasOtherPets: boolean;
  experienceNote: string;
  kvkkConsent: boolean;
  status: ApplicationStatus;
  reviewerNote?: string;
  createdAt: string;
}

export interface DonationCampaign {
  id: string;
  slug: string;
  title: string;
  description: string;
  targetAmountTry: number;
  collectedAmountTry: number;
  permitReference: string;
  category: "tedavi" | "mama" | "kisirlastirma";
}

export interface NewsPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  category: NewsCategory;
  publishedAt: string;
  readTime: string;
  photos?: string[];
}

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  phone?: string;
  preferences?: UserPreferences;
}

export type RehomingRequestStatus = "incelemede" | "yayinlandi" | "reddedildi";

export interface RehomingRequest {
  id: string;
  requesterId: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  animalName: string;
  species: AnimalSpecies;
  ageMonths: number;
  gender: AnimalGender;
  sizeLabel: string;
  locationNote: string;
  sterilized: boolean;
  vaccinated: boolean;
  vaccines?: VaccineKey[];
  hasMicrochip?: boolean;
  hasPassport?: boolean;
  energyLevel?: EnergyLevel;
  specialCareNote?: string;
  catFriendly: boolean;
  dogFriendly: boolean;
  apartmentFriendly: boolean;
  urgency: "normal" | "acil";
  rehomingReason: string;
  temperamentSummary: string;
  story: string;
  galleryUrls?: string[];
  kvkkConsent: boolean;
  status: RehomingRequestStatus;
  publishedAnimalSlug?: string;
  reviewerNote?: string;
  createdAt: string;
}

export interface SiteContentSettings {
  contactEmail: string;
  emergencyPhone: string;
  cityLocation: string;
  homeHeroTitleLead: string;
  homeHeroTitleHighlight: string;
  homeHeroTitleEnd: string;
  homeHeroSubtitle: string;
  feedingPointsCount: number;
  homeShelterCardTitle: string;
  homeShelterCardBody: string;
  shelterPageTitle: string;
  shelterPageIntro: string;
  shelterVisitingHours: string;
  shelterVolunteerCtaTitle: string;
  shelterVolunteerCtaBody: string;
  aboutMissionParagraph: string;
  aboutSealParagraph: string;
}

export type AuditLogCategory =
  | "yetki"
  | "sahiplendirme"
  | "bagis"
  | "icerik"
  | "sistem";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorMasked: string;
  actorRole: UserRole;
  category: AuditLogCategory;
  action: string;
  targetSummary: string;
  severity: "info" | "warning" | "critical";
}

export type ContactTopic =
  | "gonulluluk"
  | "sahiplendirme"
  | "yarali_hayvan"
  | "isbirligi";

export interface ContactMessage {
  id: string;
  fullName: string;
  email: string;
  topic: ContactTopic;
  message: string;
  kvkkConsent: boolean;
  createdAt: string;
}

export interface KvkkDeletionRequest {
  id: string;
  userId: string;
  userNameMasked: string;
  status: "beklemede" | "tamamlandi";
  reason?: string;
  createdAt: string;
}

export type DataMode = "supabase" | "local";
