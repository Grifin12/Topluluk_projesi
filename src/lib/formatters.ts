import {
  AnimalSpecies,
  AnimalStatus,
  ApplicationStatus,
  EnergyLevel,
  NewsCategory,
  RehomingRequestStatus,
  UserRole,
  VaccineKey,
} from "@/types/domain";

export const VACCINE_OPTIONS: ReadonlyArray<{
  key: VaccineKey;
  label: string;
  speciesHint?: AnimalSpecies;
}> = [
  { key: "karma", label: "Karma Aşı" },
  { key: "kuduz", label: "Kuduz Aşısı" },
  { key: "ic_dis_parazit", label: "İç & Dış Parazit" },
  { key: "losemi", label: "Lösemi (FeLV)", speciesHint: "kedi" },
  { key: "bronsin", label: "Bronşin / Corona", speciesHint: "kopek" },
];

export const NEWS_CATEGORIES: readonly NewsCategory[] = [
  "Duyuru",
  "Etkinlik",
  "Saha",
  "Kayıp İlanı",
  "Mutlu Son",
];

export function getVaccineLabel(key: VaccineKey): string {
  return VACCINE_OPTIONS.find((v) => v.key === key)?.label ?? key;
}

export function getEnergyLevelLabel(level?: EnergyLevel): string {
  switch (level) {
    case "sakin":
      return "Sakin";
    case "hareketli":
      return "Hareketli";
    case "orta":
    default:
      return "Orta Enerji";
  }
}

export function getNewsCategoryMeta(category: NewsCategory): {
  badgeClass: string;
} {
  switch (category) {
    case "Kayıp İlanı":
      return {
        badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
      };
    case "Mutlu Son":
      return {
        badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
      };
    case "Saha":
      return {
        badgeClass: "bg-sky-50 text-[#0C4A6E] border-sky-200",
      };
    case "Etkinlik":
      return {
        badgeClass: "bg-[#FFF3E8] text-[#7C2D12] border-[#C2590C]/30",
      };
    case "Duyuru":
    default:
      return {
        badgeClass: "bg-[#242464]/10 text-[#242464] border-[#242464]/20",
      };
  }
}

export function formatAgeMonths(months: number): string {
  if (months < 12) {
    return `${months} Aylık`;
  }
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (rem === 0) {
    return `${years} Yaş`;
  }
  return `${years} Yaş ${rem} Ay`;
}

export function getAnimalStatusMeta(status: AnimalStatus): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case "acil":
      return {
        label: "Acil Yuva Arıyor",
        badgeClass: "bg-[#FFF3E8] text-[#7C2D12] border-[#C2590C]/40",
      };
    case "hazir":
      return {
        label: "Sahiplendirmeye Hazır",
        badgeClass: "bg-[#EEF1FB] text-[#242464] border-[#242464]/30",
      };
    case "tedavide":
      return {
        label: "Tedavi Sürecinde",
        badgeClass: "bg-sky-50 text-[#0C4A6E] border-sky-300",
      };
    case "yuva_buldu":
      return {
        label: "Yuva Buldu",
        badgeClass: "bg-slate-200 text-[#141829] border-slate-300",
      };
  }
}

export function getApplicationStatusMeta(status: ApplicationStatus): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case "inceleniyor":
      return {
        label: "İnceleniyor",
        badgeClass: "bg-slate-100 text-slate-800 border-slate-300",
      };
    case "on_gorusme":
      return {
        label: "Ön Görüşme Planlandı",
        badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
      };
    case "onaylandi":
      return {
        label: "Onaylandı",
        badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-300",
      };
    case "reddedildi":
      return {
        label: "Uygun Görülmedi",
        badgeClass: "bg-rose-100 text-rose-900 border-rose-300",
      };
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "guest":
      return "Ziyaretçi";
    case "member":
      return "Üye";
    case "volunteer":
      return "Gönüllü";
    case "admin":
      return "Admin";
  }
}

export function getHousingLabel(housing: string): string {
  switch (housing) {
    case "apartman":
      return "Apartman Dairesi";
    case "bahceli_ev":
      return "Bahçeli Ev";
    case "ogrenci_evi":
      return "Öğrenci Evi";
    default:
      return "Diğer";
  }
}

export function formatLocalAuditTimestamp(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

export function getRehomingStatusMeta(status: RehomingRequestStatus): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case "incelemede":
      return {
        label: "İnceleniyor",
        badgeClass: "bg-[#FFF3E8] text-[#7C2D12] border-[#C2590C]/40",
      };
    case "yayinlandi":
      return {
        label: "Katalogda Yayınlandı",
        badgeClass: "bg-[#EEF1FB] text-[#242464] border-[#242464]/30",
      };
    case "reddedildi":
      return {
        label: "Uygun Görülmedi",
        badgeClass: "bg-rose-100 text-rose-900 border-rose-300",
      };
  }
}
