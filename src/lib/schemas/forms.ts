import { z } from "zod";
import {
  formatTurkishIban,
  hasDangerousInjectionPattern,
  IBAN_FORMATTED_MAX_LENGTH,
  isValidTurkishIban,
  isValidTurkishPhoneBody,
  MAX_COLLAGE_PHOTOS,
  parseSafeHttpUrl,
  parseSafeImageSource,
  PHONE_BODY_MAX_LENGTH,
  sanitizeSafeText,
  toCanonicalTurkishPhone,
  URL_MAX_LENGTH,
} from "@/lib/security";

function safeText(minLen: number, maxLen: number, label: string) {
  return z
    .string()
    .transform(sanitizeSafeText)
    .refine((val) => !hasDangerousInjectionPattern(val), {
      message: `${label} alanında güvenlik nedeniyle HTML/betik etiketlerine izin verilmez.`,
    })
    .refine((val) => val.length >= minLen, {
      message: `${label} en az ${minLen} karakter olmalıdır.`,
    })
    .refine((val) => val.length <= maxLen, {
      message: `${label} en fazla ${maxLen} karakter olabilir.`,
    });
}

const safeEmailField = z
  .string()
  .transform(sanitizeSafeText)
  .refine((val) => val.length <= 120, {
    message: "E-posta adresi en fazla 120 karakter olabilir.",
  })
  .refine((val) => !hasDangerousInjectionPattern(val), {
    message: "Geçersiz karakter tespit edildi.",
  })
  .pipe(z.string().email("Geçerli bir e-posta adresi giriniz."));

const safePhoneField = z
  .string()
  .transform(sanitizeSafeText)
  .refine((val) => val.length <= PHONE_BODY_MAX_LENGTH + 5, {
    message: "Telefon numarası karakter sınırını aşıyor.",
  })
  .refine(isValidTurkishPhoneBody, {
    message:
      "Başında 0 olmadan 10 haneli geçerli numara giriniz (örn. 555 222 3212). Başındaki 0 otomatik eklenir.",
  })
  .transform(toCanonicalTurkishPhone);

export const adoptionApplicationSchema = z.object({
  applicantName: safeText(2, 100, "Ad soyad"),
  applicantEmail: safeEmailField,
  applicantPhone: safePhoneField,
  housingType: z.enum(["apartman", "bahceli_ev", "ogrenci_evi", "diger"], {
    errorMap: () => ({ message: "Lütfen yaşam alanınızı seçiniz." }),
  }),
  hasOtherPets: z.boolean(),
  experienceNote: safeText(15, 1000, "Bakım deneyimi açıklaması"),
  kvkkConsent: z.literal(true, {
    errorMap: () => ({
      message: "Başvuru göndermek için KVKK Aydınlatma Metni onayı zorunludur.",
    }),
  }),
});

export type AdoptionApplicationInput = z.infer<typeof adoptionApplicationSchema>;

export const contactFormSchema = z.object({
  fullName: safeText(2, 100, "Ad soyad"),
  email: safeEmailField,
  topic: z.enum(["gonulluluk", "sahiplendirme", "yarali_hayvan", "isbirligi"], {
    errorMap: () => ({ message: "Lütfen konu seçiniz." }),
  }),
  message: safeText(10, 1500, "Mesaj"),
  kvkkConsent: z.literal(true, {
    errorMap: () => ({
      message: "KVKK Aydınlatma Metni onayı gereklidir.",
    }),
  }),
});

export type ContactFormInput = z.infer<typeof contactFormSchema>;

export const donationIntentSchema = z.object({
  frequency: z.enum(["tek_sefer", "aylik"]),
  fund: z.enum(["tedavi", "mama", "kisirlastirma"]),
  amountTry: z
    .number()
    .int()
    .min(50, "Minimum destek tutarı 50 TL olarak belirlenmiştir.")
    .max(100000, "Tek seferde en fazla 100.000 TL seçilebilir."),
  donorName: safeText(2, 100, "Ad soyad veya Rumuz"),
  donorEmail: safeEmailField,
  kvkkConsent: z.literal(true, {
    errorMap: () => ({
      message: "Bağış bildirimi için KVKK Aydınlatma Metni onayı zorunludur.",
    }),
  }),
});

export type DonationIntentInput = z.infer<typeof donationIntentSchema>;

const safePhotoListField = z
  .array(
    z
      .string()
      .refine((val) => parseSafeImageSource(val) !== null, {
        message:
          "Geçersiz görsel kaynağı. Yalnızca JPEG, PNG, WebP veya güvenli https:// bağlantıları eklenebilir.",
      })
      .transform((val) => parseSafeImageSource(val) ?? val)
  )
  .max(
    MAX_COLLAGE_PHOTOS,
    `En fazla ${MAX_COLLAGE_PHOTOS} fotoğraf eklenebilir.`
  )
  .optional();

const vaccineKeySchema = z.enum([
  "karma",
  "kuduz",
  "ic_dis_parazit",
  "losemi",
  "bronsin",
]);

const optionalSafeCareNote = z
  .string()
  .transform(sanitizeSafeText)
  .refine((val) => !hasDangerousInjectionPattern(val), {
    message:
      "Özel bakım notunda güvenlik nedeniyle HTML/betik etiketlerine izin verilmez.",
  })
  .refine((val) => val.length <= 240, {
    message: "Özel bakım notu en fazla 240 karakter olabilir.",
  })
  .optional();

export const adminAnimalSchema = z.object({
  name: safeText(2, 60, "Hayvan adı"),
  species: z.enum(["kedi", "kopek"]),
  ageMonths: z
    .number()
    .int()
    .min(0, "Yaş 0 ay veya daha büyük olmalıdır.")
    .max(300),
  gender: z.enum(["disi", "erkek"]),
  sizeLabel: safeText(2, 60, "Boyut bilgisi"),
  locationNote: safeText(2, 80, "Bulunduğu alan"),
  sterilized: z.boolean(),
  vaccinated: z.boolean(),
  vaccines: z.array(vaccineKeySchema).max(5).optional(),
  hasMicrochip: z.boolean().optional(),
  hasPassport: z.boolean().optional(),
  energyLevel: z.enum(["sakin", "orta", "hareketli"]).optional(),
  specialCareNote: optionalSafeCareNote,
  catFriendly: z.boolean(),
  dogFriendly: z.boolean(),
  apartmentFriendly: z.boolean(),
  status: z.enum(["hazir", "acil", "tedavide", "yuva_buldu"]),
  temperamentSummary: safeText(5, 160, "Karakter özeti"),
  story: safeText(20, 1200, "Hikaye"),
  galleryUrls: safePhotoListField,
});

export type AdminAnimalInput = z.infer<typeof adminAnimalSchema>;

export const adminNewsSchema = z.object({
  title: safeText(5, 140, "Duyuru başlığı"),
  excerpt: safeText(15, 500, "Duyuru özeti"),
  content: z
    .string()
    .transform(sanitizeSafeText)
    .refine((val) => val.length === 0 || !hasDangerousInjectionPattern(val), {
      message:
        "Haber metni alanında güvenlik nedeniyle HTML/betik etiketlerine izin verilmez.",
    })
    .refine((val) => val.length === 0 || val.length >= 20, {
      message: "Haber metni girildiğinde en az 20 karakter olmalıdır.",
    })
    .refine((val) => val.length <= 4000, {
      message: "Haber metni en fazla 4000 karakter olabilir.",
    })
    .transform((val) => (val.length === 0 ? undefined : val))
    .optional(),
  category: z.enum(["Duyuru", "Etkinlik", "Saha", "Kayıp İlanı", "Mutlu Son"]),
  photos: safePhotoListField,
});

export type AdminNewsInput = z.infer<typeof adminNewsSchema>;

export const adminCampaignUpdateSchema = z
  .object({
    title: safeText(5, 120, "Kampanya başlığı"),
    permitReference: safeText(3, 80, "2860 izin referansı"),
    targetAmountTry: z
      .number()
      .int()
      .min(1000, "Hedef en az 1.000 TL olmalıdır.")
      .max(50000000, "Hedef tutar sınırı aşıldı."),
    collectedAmountTry: z
      .number()
      .int()
      .min(0)
      .max(50000000, "Toplanan tutar sınırı aşıldı."),
  })
  .refine((d) => d.collectedAmountTry <= d.targetAmountTry, {
    message: "Toplanan tutar hedef tutarı aşamaz.",
    path: ["collectedAmountTry"],
  });

export type AdminCampaignUpdateInput = z.infer<typeof adminCampaignUpdateSchema>;

export const adminCampaignCreateSchema = z
  .object({
    slug: safeText(3, 80, "Kampanya bağlantısı (slug)").optional(),
    title: safeText(5, 120, "Kampanya başlığı"),
    description: safeText(15, 600, "Kampanya açıklaması"),
    permitReference: safeText(3, 80, "2860 izin referansı"),
    category: z.enum(["tedavi", "mama", "kisirlastirma"]),
    targetAmountTry: z
      .number()
      .int()
      .min(1000, "Hedef en az 1.000 TL olmalıdır.")
      .max(50000000, "Hedef tutar sınırı aşıldı."),
    collectedAmountTry: z
      .number()
      .int()
      .min(0)
      .max(50000000, "Toplanan tutar sınırı aşıldı."),
  })
  .refine((d) => d.collectedAmountTry <= d.targetAmountTry, {
    message: "Toplanan tutar hedef tutarı aşamaz.",
    path: ["collectedAmountTry"],
  });

export type AdminCampaignCreateInput = z.infer<typeof adminCampaignCreateSchema>;

export const adminDonationSettingsSchema = z.object({
  donationPlatformUrl: z
    .string()
    .transform(sanitizeSafeText)
    .refine((val) => val.length <= URL_MAX_LENGTH, {
      message: `Bağış adresi en fazla ${URL_MAX_LENGTH} karakter olabilir.`,
    })
    .refine((val) => parseSafeHttpUrl(val) !== null, {
      message:
        "Geçerli ve güvenli bir bağış URL'i giriniz (yalnızca https:// veya http://).",
    })
    .transform((val) => parseSafeHttpUrl(val) ?? val),
  donationPlatformLabel: safeText(3, 120, "Platform başlığı"),
  ibanNumber: z
    .string()
    .transform(formatTurkishIban)
    .refine((val) => val.length <= IBAN_FORMATTED_MAX_LENGTH, {
      message: `IBAN en fazla ${IBAN_FORMATTED_MAX_LENGTH} karakter olabilir.`,
    })
    .refine(isValidTurkishIban, {
      message:
        "Geçerli bir Türkiye IBAN'ı giriniz: TR ile başlamalı ve ardından tam 24 rakam gelmelidir (toplam 26 karakter).",
    }),
  ibanAccountHolder: safeText(3, 120, "Alıcı adı"),
  bankName: safeText(3, 120, "Banka adı"),
  donationPermitNumber: safeText(5, 140, "2860 izin referansı"),
  onlineDonationPreviewEnabled: z.boolean().optional().default(false),
});

export type AdminDonationSettingsInput = z.infer<
  typeof adminDonationSettingsSchema
>;

export const donationPreviewToggleSchema = z.object({
  onlineDonationPreviewEnabled: z.boolean(),
});

export type DonationPreviewToggleInput = z.infer<
  typeof donationPreviewToggleSchema
>;

export const rehomingRequestSchema = z.object({
  ownerName: safeText(2, 100, "Ad soyad"),
  ownerEmail: safeEmailField,
  ownerPhone: safePhoneField,
  animalName: safeText(2, 60, "Hayvan adı"),
  species: z.enum(["kedi", "kopek"]),
  ageMonths: z
    .number()
    .int()
    .min(0, "Yaş 0 ay veya daha büyük olmalıdır.")
    .max(300),
  gender: z.enum(["disi", "erkek"]),
  sizeLabel: safeText(2, 60, "Boyut bilgisi"),
  locationNote: safeText(2, 80, "Bulunduğu ilçe / kampüs"),
  sterilized: z.boolean(),
  vaccinated: z.boolean(),
  vaccines: z.array(vaccineKeySchema).max(5).optional(),
  hasMicrochip: z.boolean().optional(),
  hasPassport: z.boolean().optional(),
  energyLevel: z.enum(["sakin", "orta", "hareketli"]).optional(),
  specialCareNote: optionalSafeCareNote,
  catFriendly: z.boolean(),
  dogFriendly: z.boolean(),
  apartmentFriendly: z.boolean(),
  urgency: z.enum(["normal", "acil"]),
  rehomingReason: safeText(10, 400, "Sahiplendirme nedeni"),
  temperamentSummary: safeText(5, 160, "Karakter özeti"),
  story: safeText(20, 1200, "Hikaye"),
  galleryUrls: safePhotoListField,
  kvkkConsent: z.literal(true, {
    errorMap: () => ({
      message:
        "Sahiplendirme talebi göndermek için KVKK Aydınlatma Metni onayı zorunludur.",
    }),
  }),
});

export type RehomingRequestInput = z.infer<typeof rehomingRequestSchema>;

export const adminSiteContentSchema = z.object({
  contactEmail: safeEmailField,
  emergencyPhone: z
    .string()
    .transform(sanitizeSafeText)
    .refine((val) => !hasDangerousInjectionPattern(val), {
      message:
        "Acil ihbar hattı alanında güvenlik nedeniyle HTML/betik etiketlerine izin verilmez.",
    })
    .refine((val) => val.length === 0 || val.length >= 6, {
      message: "Acil ihbar hattı girildiğinde en az 6 karakter olmalıdır.",
    })
    .refine((val) => val.length <= 80, {
      message: "Acil ihbar hattı en fazla 80 karakter olabilir.",
    }),
  cityLocation: safeText(5, 140, "Konum / Kampüs bilgisi"),
  homeHeroTitleLead: safeText(4, 90, "Anasayfa ana başlık (1. bölüm)"),
  homeHeroTitleHighlight: safeText(4, 60, "Anasayfa vurgulanan başlık"),
  homeHeroTitleEnd: safeText(4, 90, "Anasayfa ana başlık (3. bölüm)"),
  homeHeroSubtitle: safeText(15, 320, "Anasayfa alt açıklaması"),
  feedingPointsCount: z
    .number()
    .int()
    .min(1, "Besleme noktası sayısı en az 1 olmalıdır.")
    .max(500, "Besleme noktası sayısı en fazla 500 olabilir."),
  homeShelterCardTitle: safeText(5, 120, "Anasayfa barınak kart başlığı"),
  homeShelterCardBody: safeText(20, 400, "Anasayfa barınak kart açıklaması"),
  shelterPageTitle: safeText(5, 120, "Barınağımız sayfa başlığı"),
  shelterPageIntro: safeText(20, 400, "Barınağımız giriş açıklaması"),
  shelterVisitingHours: safeText(10, 260, "Ziyaret saatleri metni"),
  shelterVolunteerCtaTitle: safeText(5, 140, "Gönüllü çağrı başlığı"),
  shelterVolunteerCtaBody: safeText(15, 320, "Gönüllü çağrı açıklaması"),
  aboutMissionParagraph: safeText(30, 800, "Hakkımızda misyon metni"),
  aboutSealParagraph: safeText(20, 600, "Hakkımızda mühür açıklaması"),
});

export type AdminSiteContentInput = z.infer<typeof adminSiteContentSchema>;

export const demoLoginSchema = z.object({
  email: safeEmailField,
  password: z
    .string()
    .min(8, "Şifre en az 8 karakter olmalıdır.")
    .max(100, "Şifre en fazla 100 karakter olabilir."),
});

export type DemoLoginInput = z.infer<typeof demoLoginSchema>;

export const demoRegisterSchema = z.object({
  fullName: safeText(2, 100, "Ad soyad"),
  email: safeEmailField,
  department: z
    .string()
    .transform(sanitizeSafeText)
    .refine((val) => !hasDangerousInjectionPattern(val), {
      message:
        "Bölüm alanında güvenlik nedeniyle HTML/betik etiketlerine izin verilmez.",
    })
    .refine((val) => val.length <= 100, {
      message: "Bölüm bilgisi en fazla 100 karakter olabilir.",
    })
    .optional(),
  password: z
    .string()
    .min(8, "Şifre en az 8 karakter olmalıdır.")
    .max(100, "Şifre en fazla 100 karakter olabilir."),
  kvkkConsent: z.literal(true, {
    errorMap: () => ({
      message: "Kayıt olmak için KVKK Aydınlatma Metni onayı zorunludur.",
    }),
  }),
});

export type DemoRegisterInput = z.infer<typeof demoRegisterSchema>;

const optionalSafePhoneField = z
  .string()
  .transform(sanitizeSafeText)
  .refine(
    (val) => {
      if (!val) return true;
      return (
        val.length <= PHONE_BODY_MAX_LENGTH + 5 && isValidTurkishPhoneBody(val)
      );
    },
    {
      message:
        "Başında 0 olmadan 10 haneli geçerli numara giriniz (örn. 555 222 3212).",
    }
  )
  .transform((val) => (val ? toCanonicalTurkishPhone(val) : ""));

export const userPreferencesSchema = z.object({
  defaultHousingType: z.enum(["apartman", "bahceli_ev", "ogrenci_evi", "diger"]),
  hasOtherPetsDefault: z.boolean(),
  volunteerInterested: z.boolean(),
  campusZone: safeText(2, 80, "Kampüs / Saha bölgesi"),
  volunteerActivities: z
    .array(
      z.enum(["besleme", "gecici_yuva", "klinik_ulasim", "etkinlik_stant"])
    )
    .max(4),
  availability: z.enum(["hafta_ici", "hafta_sonu", "esnek"]),
  notifyApplicationUpdates: z.boolean(),
  notifyUrgentAndLost: z.boolean(),
  notifyEvents: z.boolean(),
  theme: z.enum(["light", "dark", "system"]),
  fontScale: z.enum(["normal", "large", "xlarge"]),
  highContrast: z.boolean(),
  reduceMotion: z.boolean(),
});

export const userProfileSettingsSchema = z.object({
  fullName: safeText(2, 100, "Ad soyad"),
  phone: optionalSafePhoneField.optional(),
  department: z
    .string()
    .transform(sanitizeSafeText)
    .refine((val) => !hasDangerousInjectionPattern(val), {
      message:
        "Bölüm alanında güvenlik nedeniyle HTML/betik etiketlerine izin verilmez.",
    })
    .refine((val) => val.length <= 100, {
      message: "Bölüm bilgisi en fazla 100 karakter olabilir.",
    })
    .optional(),
  preferences: userPreferencesSchema,
});

export type UserProfileSettingsInput = z.infer<typeof userProfileSettingsSchema>;

export const kvkkDeletionRequestSchema = z.object({
  reason: z
    .string()
    .transform(sanitizeSafeText)
    .refine((val) => val.length === 0 || !hasDangerousInjectionPattern(val), {
      message:
        "Talep gerekçesinde güvenlik nedeniyle HTML/betik etiketlerine izin verilmez.",
    })
    .refine((val) => val.length <= 500, {
      message: "Talep gerekçesi en fazla 500 karakter olabilir.",
    })
    .transform((val) => (val.length === 0 ? undefined : val))
    .optional(),
});

export type KvkkDeletionRequestInput = z.infer<typeof kvkkDeletionRequestSchema>;
