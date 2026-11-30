import type { SiteContentSettings, UserPreferences } from "@/types/domain";

export const siteConfig = {
  name: "Ege Hayvan Hakları",
  shortCode: "EÜ HHT · 2017",
  fullName: "Ege Üniversitesi Hayvan Hakları Topluluğu",
  shortTagline: "Ege Üniversitesi kampüsündeki tüm canlılar için tür ayrımı gözetmeyen yaşam hakkı, tedavi ve şeffaf sahiplendirme dayanışması.",
  city: "İzmir / Bornova — Ege Üniversitesi Kampüsü",
  email: "euhayvanhaklari@gmail.com",
  emergencyPhone: process.env.NEXT_PUBLIC_EMERGENCY_PHONE?.trim() || "",
  authorities: {
    metropolitan: {
      name: "İzmir Büyükşehir Belediyesi — Veteriner İşleri Şube Müdürlüğü",
      aloLine: "ALO 153 (Hemşehri İletişim Merkezi)",
      afterHoursPhone: "0232 293 39 80 (Mesai dışı, hafta sonu ve resmî tatil acil müdahale)",
      switchboard: "0232 293 12 00",
    },
    district: {
      name: "Bornova Belediyesi — Veteriner İşleri Müdürlüğü",
      phone: "0232 999 19 19",
      switchboard: "0232 999 29 29",
      email: "iletisimmerkezi@bornova.bel.tr",
      address: "Kazım Dirik Mah. Fevzi Çakmak Cad. No: 38, Bornova / İzmir",
    },
    civilSociety: {
      name: "T.C. İzmir Valiliği — İl Sivil Toplumla İlişkiler Müdürlüğü",
      phones: "0232 482 15 46 · 0232 483 28 60",
      email: "info@izmirdernekler.gov.tr",
      address: "Alsancak Mah. 1469 Sokak No: 9-11, Konak / İzmir",
    },
  },
  donationPermitNumber:
    process.env.NEXT_PUBLIC_DONATION_PERMIT_NUMBER?.trim() ||
    "2860 sayılı Kanun kapsamında yetkili makam izin bilgisi yönetim panelinden tanımlanır.",
  donationPlatformUrl:
    "https://www.mamakumbarasi.com/ege-universitesi-hayvan-haklari-toplulugu",
  donationPlatformLabel:
    "MamaKumbarası — Ege Üniversitesi Hayvan Hakları Topluluğu",
  ibanPlaceholder: "",
  ibanAccountHolder: "Ege Üniversitesi Hayvan Hakları Topluluğu",
  bankName: "",
  navItems: [
    { label: "Anasayfa", href: "/" },
    { label: "Sahiplendirme", href: "/sahiplendirme" },
    { label: "Barınağımız", href: "/barinagimiz" },
    { label: "Bağış & Destek", href: "/bagis" },
    { label: "Haberler", href: "/haberler" },
    { label: "Hakkımızda", href: "/hakkimizda" },
    { label: "İletişim", href: "/iletisim" },
  ] as const,
};

export const DEFAULT_SITE_CONTENT: SiteContentSettings = {
  contactEmail: siteConfig.email,
  emergencyPhone: siteConfig.emergencyPhone,
  cityLocation: siteConfig.city,
  homeHeroTitleLead: "Kampüsteki her canlı için",
  homeHeroTitleHighlight: "tür ayrımı gözetmeyen",
  homeHeroTitleEnd: "yaşam hakkı ve şeffaf dayanışma.",
  homeHeroSubtitle: siteConfig.shortTagline,
  feedingPointsCount: 18,
  homeShelterCardTitle: "Tedavi, Kısırlaştırma ve Geçici Yuva Ağı",
  homeShelterCardBody:
    "Bornova kampüs içi acil durumlarda ilk müdahaleyi anlaşmalı veteriner kliniklerimizde yapıyor, iyileşme sürecinde gönüllü öğrenci evlerinde güvenli bakım sağlıyoruz.",
  shelterPageTitle: "Barınağımız ve Geçici Yuva Sistemimiz",
  shelterPageIntro:
    "Klasik kapalı kafes barınaklar yerine; tedavi sonrası iyileşme alanı, kampüs içi güvenli besleme noktaları ve gönüllü öğrenci geçici yuva ağı ile çalışıyoruz.",
  shelterVisitingHours:
    "Hafta sonları 13:00–16:00 saatleri arasında gönüllü koordinasyonu ile tanışma ve sosyalleştirme ziyaretleri düzenlenir.",
  shelterVolunteerCtaTitle:
    "Geçici Yuva veya Besleme Gönüllüsü Olmak İster misiniz?",
  shelterVolunteerCtaBody:
    "Haftada birkaç saatinizi ayırarak bir canın iyileşme sürecine doğrudan destek olabilirsiniz.",
  aboutMissionParagraph:
    "2017 yılından bu yana Ege Üniversitesi kampüsünde ve çevresinde yaşayan tüm canlıların (kedi, köpek, kuş ve küçük canlılar) beslenme, aşılama, kısırlaştırma, tedavi ve sorumlu sahiplendirme süreçlerini gönüllü öğrenciler ve uzman veteriner hekimlerle birlikte yürütmektedir.",
  aboutSealParagraph:
    "Dairesel akademik mührümüzde yer alan köpek, kedi, kuşlar ve negatif alandaki tavşan/küçük canlı silüetleri topluluğumuzun tür ayrımı gözetmeyen yaşam hakkı savunusunu simgeler.",
};

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  defaultHousingType: "apartman",
  hasOtherPetsDefault: false,
  volunteerInterested: false,
  campusZone: "Bornova Kampüs Geneli",
  volunteerActivities: [],
  availability: "esnek",
  notifyApplicationUpdates: true,
  notifyUrgentAndLost: true,
  notifyEvents: false,
  theme: "light",
  fontScale: "normal",
  highContrast: false,
  reduceMotion: false,
};
