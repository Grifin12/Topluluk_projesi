"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  Eye,
  HeartHandshake,
  Monitor,
  Moon,
  RotateCcw,
  Save,
  Sun,
  UserCog,
} from "lucide-react";
import { DEFAULT_USER_PREFERENCES } from "@/config/site";
import { useDemoStore } from "@/lib/demo-store";
import { formatTurkishPhoneBody } from "@/lib/security";
import { userProfileSettingsSchema } from "@/lib/schemas/forms";
import { TurkishPhoneInput } from "@/components/TurkishPhoneInput";
import {
  FontScalePreference,
  HousingType,
  ThemePreference,
  UserPreferences,
  VolunteerActivityType,
} from "@/types/domain";

const VOLUNTEER_ACTIVITIES: ReadonlyArray<{
  key: VolunteerActivityType;
  label: string;
}> = [
  { key: "besleme", label: "Besleme Vardiyası" },
  { key: "gecici_yuva", label: "Geçici Yuva" },
  { key: "klinik_ulasim", label: "Klinik Ulaşım Desteği" },
  { key: "etkinlik_stant", label: "Stant & Etkinlik" },
];

export function AccountSettingsSection() {
  const {
    currentUser,
    appPreferences,
    updateProfileAndPreferences,
    updateDisplayPreferences,
  } = useDemoStore();

  const effectiveInitialPrefs = currentUser?.preferences ?? appPreferences;

  const [fullName, setFullName] = useState(currentUser?.name ?? "");
  const [phoneBody, setPhoneBody] = useState(
    currentUser?.phone ? formatTurkishPhoneBody(currentUser.phone) : ""
  );
  const [department, setDepartment] = useState(currentUser?.department ?? "");
  const [prefs, setPrefs] = useState<UserPreferences>(effectiveInitialPrefs);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    setFullName(currentUser.name);
    setPhoneBody(
      currentUser.phone ? formatTurkishPhoneBody(currentUser.phone) : ""
    );
    setDepartment(currentUser.department ?? "");
    setPrefs(currentUser.preferences ?? appPreferences);
  }, [currentUser, appPreferences]);

  if (!currentUser) return null;

  const updatePref = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
    if (
      key === "theme" ||
      key === "fontScale" ||
      key === "highContrast" ||
      key === "reduceMotion"
    ) {
      updateDisplayPreferences({ [key]: value } as Partial<
        Pick<
          UserPreferences,
          "theme" | "fontScale" | "highContrast" | "reduceMotion"
        >
      >);
    }
  };

  const toggleVolunteerActivity = (key: VolunteerActivityType) => {
    const exists = prefs.volunteerActivities.includes(key);
    const next = exists
      ? prefs.volunteerActivities.filter((item) => item !== key)
      : [...prefs.volunteerActivities, key];
    updatePref("volunteerActivities", next);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = userProfileSettingsSchema.safeParse({
      fullName,
      phone: phoneBody,
      department: department.trim() ? department : undefined,
      preferences: prefs,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0] ?? "form")] = issue.message;
      }
      setErrors(next);
      setSavedNotice(null);
      return;
    }

    setErrors({});
    const res = updateProfileAndPreferences(parsed.data);
    if (!res.ok) {
      setErrors({ form: res.error ?? "Ayarlar kaydedilemedi." });
      setSavedNotice(null);
      return;
    }
    setSavedNotice(
      "Profil bilgileriniz, başvuru ön doldurma tercihleriniz ve erişilebilirlik ayarlarınız kaydedildi."
    );
  };

  const handleResetAccessibility = () => {
    const resetDisplay = {
      theme: DEFAULT_USER_PREFERENCES.theme,
      fontScale: DEFAULT_USER_PREFERENCES.fontScale,
      highContrast: DEFAULT_USER_PREFERENCES.highContrast,
      reduceMotion: DEFAULT_USER_PREFERENCES.reduceMotion,
    };
    setPrefs((prev) => ({ ...prev, ...resetDisplay }));
    updateDisplayPreferences(resetDisplay);
    setSavedNotice("Görünüm ve erişilebilirlik tercihleri varsayılana döndü.");
  };

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6">
      {errors.form && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
        >
          {errors.form}
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          {savedNotice}
        </div>
      )}

      {/* 1. Profil & Başvuru Eşleşmesi */}
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <UserCog className="h-5 w-5 text-[#242464]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#141829]">
              1. Profil &amp; Başvuru Eşleşmesi
            </h2>
            <p className="text-xs text-[#475569]">
              Buradaki bilgiler üst menü, yönetim listesi ve sahiplendirme
              başvuru formlarıyla otomatik senkronize edilir.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="acc-fullname"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Ad Soyad *
            </label>
            <input
              id="acc-fullname"
              type="text"
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={
                errors.fullName ? "acc-fullname-error" : undefined
              }
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.fullName ? "border-rose-500" : "border-slate-300"
              }`}
            />
            {errors.fullName && (
              <p
                id="acc-fullname-error"
                role="alert"
                className="mt-1 text-xs text-rose-600"
              >
                {errors.fullName}
              </p>
            )}
          </div>

          <TurkishPhoneInput
            id="acc-phone"
            label="Telefon (Başvurularda Ön Doldurulur)"
            value={phoneBody}
            onChange={setPhoneBody}
            error={errors.phone}
          />

          <div>
            <label
              htmlFor="acc-department"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Fakülte / Bölüm veya Durum
            </label>
            <input
              id="acc-department"
              type="text"
              maxLength={100}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              aria-invalid={Boolean(errors.department)}
              aria-describedby={
                errors.department ? "acc-department-error" : undefined
              }
              placeholder="Örn. Biyoloji Bölümü · 3. Sınıf"
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.department ? "border-rose-500" : "border-slate-300"
              }`}
            />
            {errors.department && (
              <p
                id="acc-department-error"
                role="alert"
                className="mt-1 text-xs text-rose-600"
              >
                {errors.department}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="acc-housing"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Varsayılan Yaşam Alanı
            </label>
            <select
              id="acc-housing"
              value={prefs.defaultHousingType}
              onChange={(e) =>
                updatePref("defaultHousingType", e.target.value as HousingType)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="apartman">Apartman Dairesi</option>
              <option value="ogrenci_evi">Öğrenci Evi</option>
              <option value="bahceli_ev">Bahçeli Ev</option>
              <option value="diger">Diğer</option>
            </select>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
          <input
            type="checkbox"
            checked={prefs.hasOtherPetsDefault}
            onChange={(e) =>
              updatePref("hasOtherPetsDefault", e.target.checked)
            }
          />
          <span>
            Evimde halihazırda başka bir evcil hayvan bulunuyor (başvurularda
            otomatik işaretlenir)
          </span>
        </label>
      </section>

      {/* 2. Gönüllülük & Kampüs Saha Tercihleri */}
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <HeartHandshake
            className="h-5 w-5 text-[#C2590C]"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-display text-lg font-bold text-[#141829]">
              2. Gönüllülük &amp; Kampüs Saha Tercihleri (Opsiyonel)
            </h2>
            <p className="text-xs text-[#475569]">
              Açık ev adresi veya ders programı istenmez; yalnızca gönüllü
              koordinasyonu için genel kampüs bölgesi kaydedilir.
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#141829] cursor-pointer">
          <input
            type="checkbox"
            checked={prefs.volunteerInterested}
            onChange={(e) => updatePref("volunteerInterested", e.target.checked)}
          />
          <span>
            Kampüs içi besleme, geçici yuva veya etkinlik gönüllülüğüne
            katılmak istiyorum
          </span>
        </label>

        {prefs.volunteerInterested && (
          <div className="space-y-4 rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="acc-campus-zone"
                  className="block text-xs font-medium text-[#334155] mb-1"
                >
                  Tercih Edilen Kampüs / Saha Bölgesi
                </label>
                <input
                  id="acc-campus-zone"
                  type="text"
                  maxLength={80}
                  value={prefs.campusZone}
                  onChange={(e) => updatePref("campusZone", e.target.value)}
                  placeholder="Örn. Mühendislik & Kütüphane Çevresi"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="acc-availability"
                  className="block text-xs font-medium text-[#334155] mb-1"
                >
                  Genel Müsaitlik
                </label>
                <select
                  id="acc-availability"
                  value={prefs.availability}
                  onChange={(e) =>
                    updatePref(
                      "availability",
                      e.target.value as UserPreferences["availability"]
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="esnek">Esnek / Her Zaman</option>
                  <option value="hafta_ici">Hafta İçi</option>
                  <option value="hafta_sonu">Hafta Sonu</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#334155]">
                Destek Verebileceğiniz Alanlar
              </p>
              <div className="flex flex-wrap gap-2">
                {VOLUNTEER_ACTIVITIES.map((act) => {
                  const active = prefs.volunteerActivities.includes(act.key);
                  return (
                    <button
                      key={act.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleVolunteerActivity(act.key)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-[#242464] bg-[#242464] text-white"
                          : "border-[#DDE3EE] bg-white text-[#141829] hover:border-[#242464]/50"
                      }`}
                    >
                      {act.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. KVKK & Bildirim Tercihleri */}
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-[#242464]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#141829]">
              3. KVKK &amp; Bildirim Tercihleri
            </h2>
            <p className="text-xs text-[#475569]">
              6698 sayılı KVKK açık rıza ilkesine göre her bildirim kanalı ayrı
              yönetilir; bildirim tercihleriniz hesabınızla birlikte kaydedilir.
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-xs text-[#334155]">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.notifyApplicationUpdates}
              onChange={(e) =>
                updatePref("notifyApplicationUpdates", e.target.checked)
              }
            />
            <span>
              Sahiplendirme başvurum veya ilan talebim güncellendiğinde bildirim
              almak istiyorum
            </span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.notifyUrgentAndLost}
              onChange={(e) =>
                updatePref("notifyUrgentAndLost", e.target.checked)
              }
            />
            <span>
              Kampüs içi <strong>Kayıp İlanı</strong> ve <strong>Acil</strong>{" "}
              durum çağrılarında bilgilendirilmek istiyorum
            </span>
          </label>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.notifyEvents}
              onChange={(e) => updatePref("notifyEvents", e.target.checked)}
            />
            <span>
              Topluluk etkinlikleri ve tanışma toplantıları hakkında duyuru almak
              istiyorum
            </span>
          </label>
        </div>
      </section>

      {/* 4. Görünüm & Erişilebilirlik (Anında Uygulanır) */}
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-[#242464]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#141829]">
                4. Görünüm &amp; Erişilebilirlik Ayarları
              </h2>
              <p className="text-xs text-[#475569]">
                Seçimleriniz anında tüm sayfalara uygulanır (WCAG 2.2 AA/AAA
                uyumlu).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAccessibility}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#242464] hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Görünümü Sıfırla</span>
          </button>
        </div>

        {/* Tema Seçici */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#141829]">Tema Modu</p>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { key: "light", label: "Açık Tema", icon: Sun },
                { key: "dark", label: "Koyu Tema", icon: Moon },
                { key: "system", label: "Sistem", icon: Monitor },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = prefs.theme === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updatePref("theme", opt.key as ThemePreference)}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#242464] bg-[#242464] text-white"
                      : "border-[#DDE3EE] bg-[#F5F7FA] text-[#141829] hover:border-[#242464]/50"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Yazı Boyutu */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#141829]">
            Yazı Boyutu Ölçeği
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                { key: "normal", label: "Normal (%100)" },
                { key: "large", label: "Büyük (%112)" },
                { key: "xlarge", label: "Çok Büyük (%125)" },
              ] as const
            ).map((opt) => {
              const active = prefs.fontScale === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    updatePref("fontScale", opt.key as FontScalePreference)
                  }
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#242464] bg-[#242464] text-white"
                      : "border-[#DDE3EE] bg-[#F5F7FA] text-[#141829] hover:border-[#242464]/50"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Yüksek Kontrast & Hareketi Azalt */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <label className="flex items-start gap-2.5 rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-3.5 text-xs text-[#141829] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.highContrast}
              onChange={(e) => updatePref("highContrast", e.target.checked)}
              className="mt-0.5"
            />
            <span>
              <strong className="block">Yüksek Kontrast Modu</strong>
              <span className="text-[#475569]">
                Metin/kenarlık kontrastını artırır, tüm linkleri altı çizili
                yapar ve odak çerçevesini kalınlaştırır.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-3.5 text-xs text-[#141829] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.reduceMotion}
              onChange={(e) => updatePref("reduceMotion", e.target.checked)}
              className="mt-0.5"
            />
            <span>
              <strong className="block">Animasyonları Azalt</strong>
              <span className="text-[#475569]">
                Sayaç artışı, görsel yakınlaştırma ve geçiş efektlerini
                devre dışı bırakır.
              </span>
            </span>
          </label>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C2590C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>Profil ve Tercihleri Kaydet</span>
        </button>
      </div>
    </form>
  );
}
