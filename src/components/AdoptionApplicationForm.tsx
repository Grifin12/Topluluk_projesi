"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Info, Lock, UserCheck } from "lucide-react";
import { Animal } from "@/types/domain";
import { useDemoStore } from "@/lib/demo-store";
import { formatTurkishPhoneBody } from "@/lib/security";
import { getApplicationStatusMeta } from "@/lib/formatters";
import { adoptionApplicationSchema } from "@/lib/schemas/forms";
import { TurkishPhoneInput } from "@/components/TurkishPhoneInput";

export function AdoptionApplicationForm({ animal }: { animal: Animal }) {
  const {
    currentUser,
    applications,
    appPreferences,
    demoAuthEnabled,
    loginAsRole,
    addApplication,
  } = useDemoStore();
  const effectivePrefs = currentUser?.preferences ?? appPreferences;

  const [applicantName, setApplicantName] = useState(currentUser?.name ?? "");
  const [applicantEmail, setApplicantEmail] = useState(
    currentUser?.email ?? ""
  );
  const [applicantPhone, setApplicantPhone] = useState(
    currentUser?.phone ? formatTurkishPhoneBody(currentUser.phone) : ""
  );
  const [housingType, setHousingType] = useState<
    "apartman" | "bahceli_ev" | "ogrenci_evi" | "diger"
  >(effectivePrefs.defaultHousingType);
  const [hasOtherPets, setHasOtherPets] = useState(
    effectivePrefs.hasOtherPetsDefault
  );
  const [experienceNote, setExperienceNote] = useState("");
  const [kvkkConsent, setKvkkConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setApplicantName((prev) => prev || currentUser.name);
      setApplicantEmail((prev) => prev || currentUser.email);
      if (currentUser.phone) {
        const formatted = formatTurkishPhoneBody(currentUser.phone);
        setApplicantPhone((prev) => prev || formatted);
      }
      if (currentUser.preferences) {
        setHousingType(currentUser.preferences.defaultHousingType);
        setHasOtherPets(currentUser.preferences.hasOtherPetsDefault);
      }
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Lock
            className="h-5 w-5 text-[#C2590C] mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div>
            <h3 className="font-display font-bold text-[#141829]">
              Başvuru Takibi İçin Üye Girişi Gerekir
            </h3>
            <p className="mt-1 text-sm text-[#334155]">
              Başvurunuzu <strong>Hesabım</strong> ekranından takip edebilmeniz
              için üye oturumu gerekir.
              {demoAuthEnabled
                ? " Sayfadan ayrılmadan tek tıkla demo üye olarak devam edebilirsiniz."
                : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {demoAuthEnabled && (
            <button
              type="button"
              onClick={() => loginAsRole("member")}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#242464] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1A1A4E]"
            >
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              <span>Tek Tıkla Üye Olarak Devam Et (Ayşe Yılmaz)</span>
            </button>
          )}
          <Link
            href="/giris"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#242464]/30 bg-white px-4 py-2.5 text-sm font-medium text-[#242464] hover:bg-[#F5F7FA]"
          >
            {demoAuthEnabled ? "Farklı Rol Seç (/giris)" : "Üye Girişi Yap (/giris)"}
          </Link>
        </div>
      </div>
    );
  }

  if (animal.status === "yuva_buldu") {
    return (
      <div className="rounded-xl border border-[#DDE3EE] bg-slate-100 p-6 text-sm text-[#334155]">
        <strong>{animal.name}</strong> ömürlük yuvasına kavuştuğu için yeni
        başvuru alınmamaktadır.
      </div>
    );
  }

  const existingApplication = !submittedId
    ? applications.find(
        (app) =>
          app.animalId === animal.id &&
          app.applicantId === currentUser.id &&
          app.status !== "reddedildi"
      )
    : undefined;

  if (existingApplication) {
    const statusMeta = getApplicationStatusMeta(existingApplication.status);
    return (
      <div
        role="status"
        className="rounded-xl border border-[#242464]/25 bg-[#242464]/5 p-6 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-[#141829]">
            <Info className="h-5 w-5 text-[#242464]" aria-hidden="true" />
            <span>
              {animal.name} İçin Aktif Başvurunuz Bulunuyor (#
              {existingApplication.id})
            </span>
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
        </div>
        <p className="text-sm text-[#334155]">
          Aynı dostumuz için mükerrer başvuru alınmaz. Mevcut başvurunuzun
          durumunu görüntülemek veya inceleme aşamasında geri çekmek için{" "}
          <Link
            href="/hesabim"
            className="font-semibold text-[#242464] underline"
          >
            Hesabım
          </Link>{" "}
          sayfasını ziyaret edebilirsiniz.
        </p>
      </div>
    );
  }

  if (submittedId) {
    return (
      <div
        role="status"
        className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 space-y-3"
      >
        <div className="flex items-center gap-2 text-emerald-900 font-bold text-lg">
          <CheckCircle2
            className="h-5 w-5 text-emerald-700"
            aria-hidden="true"
          />
          <span>Başvurunuz Alındı ({submittedId})</span>
        </div>
        <p className="text-sm text-emerald-900/90">
          <strong>{animal.name}</strong> için sahiplendirme başvurunuz sisteme
          kaydedildi. Başvuru sürecinizi{" "}
          <Link href="/hesabim" className="underline font-semibold">
            Hesabım
          </Link>{" "}
          sayfasından takip edebilirsiniz.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = adoptionApplicationSchema.safeParse({
      applicantName,
      applicantEmail,
      applicantPhone,
      housingType,
      hasOtherPets,
      experienceNote,
      kvkkConsent,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const created = await Promise.resolve(
      addApplication({
        animalId: animal.id,
        animalName: animal.name,
        animalSlug: animal.slug,
        applicantId: currentUser.id,
        applicantName: parsed.data.applicantName,
        applicantEmail: parsed.data.applicantEmail,
        applicantPhone: parsed.data.applicantPhone,
        housingType: parsed.data.housingType,
        hasOtherPets: parsed.data.hasOtherPets,
        experienceNote: parsed.data.experienceNote,
        kvkkConsent: parsed.data.kvkkConsent,
      })
    );
    setSubmittedId(created.id);
  };

  const nameErrorId = `app-name-err-${animal.id}`;
  const emailErrorId = `app-email-err-${animal.id}`;
  const housingErrorId = `app-housing-err-${animal.id}`;
  const noteErrorId = `app-note-err-${animal.id}`;
  const kvkkErrorId = `app-kvkk-err-${animal.id}`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4"
    >
      <h3 className="font-display text-lg font-bold text-[#141829]">
        {animal.name} İçin Sahiplenme Ön Başvurusu
      </h3>
      <p className="text-xs text-[#475569]">
        Veri minimizasyonu gereği yalnızca değerlendirme için zorunlu bilgiler
        alınır. T.C. Kimlik No istenmez.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`app-name-${animal.id}`}
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Ad Soyad *
          </label>
          <input
            id={`app-name-${animal.id}`}
            type="text"
            maxLength={100}
            value={applicantName}
            onChange={(e) => setApplicantName(e.target.value)}
            aria-invalid={Boolean(errors.applicantName)}
            aria-describedby={errors.applicantName ? nameErrorId : undefined}
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:border-[#242464] focus:outline-none ${
              errors.applicantName ? "border-rose-500" : "border-slate-300"
            }`}
          />
          {errors.applicantName && (
            <p id={nameErrorId} role="alert" className="mt-1 text-xs text-rose-600">
              {errors.applicantName}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`app-email-${animal.id}`}
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            E-posta *
          </label>
          <input
            id={`app-email-${animal.id}`}
            type="email"
            maxLength={120}
            value={applicantEmail}
            onChange={(e) => setApplicantEmail(e.target.value)}
            aria-invalid={Boolean(errors.applicantEmail)}
            aria-describedby={errors.applicantEmail ? emailErrorId : undefined}
            className={`w-full rounded-lg border px-3 py-2 text-sm focus:border-[#242464] focus:outline-none ${
              errors.applicantEmail ? "border-rose-500" : "border-slate-300"
            }`}
          />
          {errors.applicantEmail && (
            <p
              id={emailErrorId}
              role="alert"
              className="mt-1 text-xs text-rose-600"
            >
              {errors.applicantEmail}
            </p>
          )}
        </div>

        <TurkishPhoneInput
          id={`app-phone-${animal.id}`}
          value={applicantPhone}
          onChange={setApplicantPhone}
          error={errors.applicantPhone}
        />

        <div>
          <label
            htmlFor={`app-housing-${animal.id}`}
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Yaşam Alanı *
          </label>
          <select
            id={`app-housing-${animal.id}`}
            value={housingType}
            onChange={(e) =>
              setHousingType(
                e.target.value as
                  | "apartman"
                  | "bahceli_ev"
                  | "ogrenci_evi"
                  | "diger"
              )
            }
            aria-invalid={Boolean(errors.housingType)}
            aria-describedby={errors.housingType ? housingErrorId : undefined}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#242464] focus:outline-none"
          >
            <option value="apartman">Apartman Dairesi</option>
            <option value="ogrenci_evi">Öğrenci Evi</option>
            <option value="bahceli_ev">Bahçeli Ev</option>
            <option value="diger">Diğer</option>
          </select>
          {errors.housingType && (
            <p
              id={housingErrorId}
              role="alert"
              className="mt-1 text-xs text-rose-600"
            >
              {errors.housingType}
            </p>
          )}
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-sm text-[#334155] cursor-pointer">
        <input
          type="checkbox"
          checked={hasOtherPets}
          onChange={(e) => setHasOtherPets(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-[#242464]"
        />
        <span>Evde halihazırda başka evcil hayvan bulunuyor</span>
      </label>

      <div>
        <label
          htmlFor={`app-note-${animal.id}`}
          className="block text-xs font-medium text-[#334155] mb-1"
        >
          Bakım Deneyimi &amp; Yaşam Düzeniniz *
        </label>
        <textarea
          id={`app-note-${animal.id}`}
          rows={3}
          maxLength={1000}
          value={experienceNote}
          onChange={(e) => setExperienceNote(e.target.value)}
          aria-invalid={Boolean(errors.experienceNote)}
          aria-describedby={errors.experienceNote ? noteErrorId : undefined}
          placeholder="Pencere güvenlik önlemleriniz, günlük ayırabileceğiniz süre ve varsa önceki deneyimleriniz..."
          className={`w-full rounded-lg border px-3 py-2 text-sm focus:border-[#242464] focus:outline-none ${
            errors.experienceNote ? "border-rose-500" : "border-slate-300"
          }`}
        />
        {errors.experienceNote && (
          <p id={noteErrorId} role="alert" className="mt-1 text-xs text-rose-600">
            {errors.experienceNote}
          </p>
        )}
      </div>

      <div className="rounded-lg bg-[#F5F7FA] p-3 border border-[#DDE3EE]">
        <label className="flex items-start gap-2.5 text-xs text-[#141829] cursor-pointer">
          <input
            id={`app-kvkk-${animal.id}`}
            type="checkbox"
            checked={kvkkConsent}
            onChange={(e) => setKvkkConsent(e.target.checked)}
            aria-invalid={Boolean(errors.kvkkConsent)}
            aria-describedby={errors.kvkkConsent ? kvkkErrorId : undefined}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#242464]"
          />
          <span>
            <Link
              href="/kvkk"
              className="font-semibold text-[#242464] underline"
            >
              6698 Sayılı KVKK Aydınlatma Metni
            </Link>
            &apos;ni okudum; sahiplendirme ön değerlendirmesi amacıyla iletişim
            bilgilerimin işlenmesini onaylıyorum.
          </span>
        </label>
        {errors.kvkkConsent && (
          <p
            id={kvkkErrorId}
            role="alert"
            className="mt-1.5 text-xs text-rose-600"
          >
            {errors.kvkkConsent}
          </p>
        )}
      </div>

      <button
        type="submit"
        className="w-full min-h-[44px] rounded-lg bg-[#C2590C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C2590C]"
      >
        Ön Başvuruyu Gönder
      </button>
    </form>
  );
}
