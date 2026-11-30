"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, Send, UserCheck } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { formatTurkishPhoneBody } from "@/lib/security";
import { rehomingRequestSchema } from "@/lib/schemas/forms";
import { TurkishPhoneInput } from "@/components/TurkishPhoneInput";
import { AnimalHealthFields } from "@/components/AnimalHealthFields";
import { PhotoPickerField } from "@/components/PhotoPickerField";
import { EnergyLevel, VaccineKey } from "@/types/domain";

export function RehomingRequestForm() {
  const { currentUser, demoAuthEnabled, loginAsRole, addRehomingRequest } =
    useDemoStore();

  const [ownerName, setOwnerName] = useState(currentUser?.name ?? "");
  const [ownerEmail, setOwnerEmail] = useState(currentUser?.email ?? "");
  const [ownerPhone, setOwnerPhone] = useState(
    currentUser?.phone ? formatTurkishPhoneBody(currentUser.phone) : ""
  );
  const [animalName, setAnimalName] = useState("");
  const [species, setSpecies] = useState<"kedi" | "kopek">("kedi");
  const [ageMonthsInput, setAgeMonthsInput] = useState("12");
  const [gender, setGender] = useState<"disi" | "erkek">("disi");
  const [sizeLabel, setSizeLabel] = useState("Orta Yapılı");
  const [locationNote, setLocationNote] = useState("Bornova / İzmir");
  const [urgency, setUrgency] = useState<"normal" | "acil">("normal");
  const [sterilized, setSterilized] = useState(false);
  const [vaccines, setVaccines] = useState<VaccineKey[]>([
    "karma",
    "ic_dis_parazit",
  ]);
  const [hasMicrochip, setHasMicrochip] = useState(false);
  const [hasPassport, setHasPassport] = useState(true);
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel>("orta");
  const [specialCareNote, setSpecialCareNote] = useState("");
  const [catFriendly, setCatFriendly] = useState(true);
  const [dogFriendly, setDogFriendly] = useState(false);
  const [apartmentFriendly, setApartmentFriendly] = useState(true);
  const [rehomingReason, setRehomingReason] = useState("");
  const [temperamentSummary, setTemperamentSummary] = useState("");
  const [story, setStory] = useState("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [kvkkConsent, setKvkkConsent] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setOwnerName((prev) => prev || currentUser.name);
      setOwnerEmail((prev) => prev || currentUser.email);
      if (currentUser.phone) {
        const formatted = formatTurkishPhoneBody(currentUser.phone);
        setOwnerPhone((prev) => prev || formatted);
      }
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="rounded-xl border border-[#C2590C]/35 bg-[#FFF4EB] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Lock
            className="h-5 w-5 text-[#C2590C] mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div>
            <h3 className="font-display font-bold text-[#141829]">
              İlan Talebinizi Takip Edebilmeniz İçin Üye Girişi Gerekir
            </h3>
            <p className="mt-1 text-sm text-[#334155]">
              Kendi hayvanınız veya kampüste kurtardığınız bir can için
              oluşturacağınız sahiplendirme ilan talebini{" "}
              <strong>Hesabım</strong> ekranından takip edebilmek için üye
              oturumu açmanız gerekir.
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
          <span>Sahiplendirme İlan Talebiniz Alındı ({submittedId})</span>
        </div>
        <p className="text-sm text-emerald-900/90">
          <strong>{animalName}</strong> için oluşturduğunuz yuva arayışı
          talebi gönüllü ve yönetim incelemesine iletildi. Durumunu{" "}
          <Link href="/hesabim" className="underline font-semibold">
            Hesabım
          </Link>{" "}
          sayfasından takip edebilirsiniz; onaylandığında doğrudan
          sahiplendirme kataloğunda yayınlanacaktır.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmittedId(null);
            setAnimalName("");
            setRehomingReason("");
            setTemperamentSummary("");
            setStory("");
            setGalleryUrls([]);
          }}
          className="text-xs font-semibold text-[#242464] underline"
        >
          Yeni Bir Talep Oluştur
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAge =
      ageMonthsInput.trim() === "" ? Number.NaN : Number(ageMonthsInput);

    const parsed = rehomingRequestSchema.safeParse({
      ownerName,
      ownerEmail,
      ownerPhone,
      animalName,
      species,
      ageMonths: numericAge,
      gender,
      sizeLabel,
      locationNote,
      sterilized,
      vaccinated: vaccines.length > 0,
      vaccines,
      hasMicrochip,
      hasPassport,
      energyLevel,
      specialCareNote: specialCareNote.trim() || undefined,
      catFriendly,
      dogFriendly,
      apartmentFriendly,
      urgency,
      rehomingReason,
      temperamentSummary,
      story,
      galleryUrls: galleryUrls.length > 0 ? galleryUrls : undefined,
      kvkkConsent,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0] ?? "form")] = issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    const created = await Promise.resolve(
      addRehomingRequest({
        requesterId: currentUser.id,
        ...parsed.data,
      })
    );
    setSubmittedId(created.id);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-[#DDE3EE] bg-white p-6 sm:p-8 shadow-sm space-y-6"
    >
      <div className="border-b border-[#DDE3EE] pb-4 space-y-1">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#141829]">
          Kendi / Kurtardığınız Hayvan İçin Sahiplendirme Talebi
        </h2>
        <p className="text-xs text-[#475569]">
          Evdeki dostunuza veya kampüste bakımını üstlendiğiniz bir cana
          güvenli yuva bulmak için ilan talebi gönderin. Gönüllü ön
          kontrolü ve Admin onayı sonrası katalogda yayınlanır.
        </p>
      </div>

      {/* 1. İletişim Bilgileri */}
      <div className="space-y-3">
        <h3 className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          1. İlan Sahibi / İletişim (Yalnızca Zorunlu Veriler)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="reh-owner-name"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Ad Soyad *
            </label>
            <input
              id="reh-owner-name"
              type="text"
              maxLength={100}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              aria-invalid={Boolean(errors.ownerName)}
              aria-describedby={
                errors.ownerName ? "reh-owner-name-error" : undefined
              }
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.ownerName ? "border-rose-500" : "border-slate-300"
              }`}
            />
            {errors.ownerName && (
              <p
                id="reh-owner-name-error"
                role="alert"
                className="mt-1 text-xs text-rose-600"
              >
                {errors.ownerName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reh-owner-email"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              E-posta *
            </label>
            <input
              id="reh-owner-email"
              type="email"
              maxLength={120}
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              aria-invalid={Boolean(errors.ownerEmail)}
              aria-describedby={
                errors.ownerEmail ? "reh-owner-email-error" : undefined
              }
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.ownerEmail ? "border-rose-500" : "border-slate-300"
              }`}
            />
            {errors.ownerEmail && (
              <p
                id="reh-owner-email-error"
                role="alert"
                className="mt-1 text-xs text-rose-600"
              >
                {errors.ownerEmail}
              </p>
            )}
          </div>

          <TurkishPhoneInput
            id="reh-owner-phone"
            value={ownerPhone}
            onChange={setOwnerPhone}
            error={errors.ownerPhone}
          />
        </div>
      </div>

      {/* 2. Hayvanın Temel Bilgileri */}
      <div className="space-y-3 pt-2 border-t border-[#DDE3EE]">
        <h3 className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          2. Hayvan Profili &amp; Sağlık Durumu
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="reh-animal-name"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Dostumuzun Adı *
            </label>
            <input
              id="reh-animal-name"
              type="text"
              maxLength={60}
              value={animalName}
              onChange={(e) => setAnimalName(e.target.value)}
              aria-invalid={Boolean(errors.animalName)}
              aria-describedby={
                errors.animalName ? "reh-animal-name-error" : undefined
              }
              placeholder="Örn. Tarçın"
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.animalName ? "border-rose-500" : "border-slate-300"
              }`}
            />
            {errors.animalName && (
              <p
                id="reh-animal-name-error"
                role="alert"
                className="mt-1 text-xs text-rose-600"
              >
                {errors.animalName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reh-species"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Tür
            </label>
            <select
              id="reh-species"
              value={species}
              onChange={(e) => setSpecies(e.target.value as "kedi" | "kopek")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="kedi">Kedi</option>
              <option value="kopek">Köpek</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="reh-age"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Yaş (Ay) *
            </label>
            <input
              id="reh-age"
              type="number"
              min={0}
              max={300}
              value={ageMonthsInput}
              onChange={(e) => setAgeMonthsInput(e.target.value)}
              aria-invalid={Boolean(errors.ageMonths)}
              aria-describedby={errors.ageMonths ? "reh-age-error" : undefined}
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.ageMonths ? "border-rose-500" : "border-slate-300"
              }`}
            />
            {errors.ageMonths && (
              <p
                id="reh-age-error"
                role="alert"
                className="mt-1 text-xs text-rose-600"
              >
                {errors.ageMonths}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reh-gender"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Cinsiyet
            </label>
            <select
              id="reh-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as "disi" | "erkek")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="disi">Dişi</option>
              <option value="erkek">Erkek</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="reh-size"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Boyut / Yapı *
            </label>
            <input
              id="reh-size"
              type="text"
              value={sizeLabel}
              onChange={(e) => setSizeLabel(e.target.value)}
              aria-invalid={Boolean(errors.sizeLabel)}
              aria-describedby={errors.sizeLabel ? "reh-size-error" : undefined}
              placeholder="Örn. Küçük Irk / Orta Yapılı"
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.sizeLabel ? "border-rose-500" : "border-slate-300"
              }`}
            />
            {errors.sizeLabel && (
              <p
                id="reh-size-error"
                role="alert"
                className="mt-1 text-xs text-rose-600"
              >
                {errors.sizeLabel}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reh-location"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Bulunduğu İlçe / Kampüs *
            </label>
            <input
              id="reh-location"
              type="text"
              value={locationNote}
              onChange={(e) => setLocationNote(e.target.value)}
              aria-invalid={Boolean(errors.locationNote)}
              aria-describedby={
                errors.locationNote ? "reh-location-error" : undefined
              }
              placeholder="Örn. Bornova / Evka-3"
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.locationNote ? "border-rose-500" : "border-slate-300"
              }`}
            />
            {errors.locationNote && (
              <p
                id="reh-location-error"
                role="alert"
                className="mt-1 text-xs text-rose-600"
              >
                {errors.locationNote}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reh-urgency"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Aciliyet Durumu
            </label>
            <select
              id="reh-urgency"
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as "normal" | "acil")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="normal">Normal Süreç</option>
              <option value="acil">Acil Yuva İhtiyacı</option>
            </select>
          </div>
        </div>

        <AnimalHealthFields
          species={species}
          sterilized={sterilized}
          onSterilizedChange={setSterilized}
          vaccines={vaccines}
          onVaccinesChange={setVaccines}
          hasMicrochip={hasMicrochip}
          onHasMicrochipChange={setHasMicrochip}
          hasPassport={hasPassport}
          onHasPassportChange={setHasPassport}
          energyLevel={energyLevel}
          onEnergyLevelChange={setEnergyLevel}
          specialCareNote={specialCareNote}
          onSpecialCareNoteChange={setSpecialCareNote}
          catFriendly={catFriendly}
          onCatFriendlyChange={setCatFriendly}
          dogFriendly={dogFriendly}
          onDogFriendlyChange={setDogFriendly}
          apartmentFriendly={apartmentFriendly}
          onApartmentFriendlyChange={setApartmentFriendly}
          specialCareError={errors.specialCareNote}
        />
      </div>

      {/* 3. Neden, Hikaye & Fotoğraflar */}
      <div className="space-y-4 pt-2 border-t border-[#DDE3EE]">
        <div>
          <label
            htmlFor="reh-reason"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Sahiplendirme Nedeni / Mevcut Durum *
          </label>
          <textarea
            id="reh-reason"
            rows={2}
            maxLength={400}
            value={rehomingReason}
            onChange={(e) => setRehomingReason(e.target.value)}
            aria-invalid={Boolean(errors.rehomingReason)}
            aria-describedby={
              errors.rehomingReason ? "reh-reason-error" : undefined
            }
            placeholder="Örn. Kampüste yaralı bulup tedavisini tamamladık, geçici süremiz dolduğu için ömürlük yuva arıyoruz..."
            className={`w-full rounded-lg border px-3 py-2 text-sm ${
              errors.rehomingReason ? "border-rose-500" : "border-slate-300"
            }`}
          />
          {errors.rehomingReason && (
            <p
              id="reh-reason-error"
              role="alert"
              className="mt-1 text-xs text-rose-600"
            >
              {errors.rehomingReason}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="reh-temp"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Kısa Karakter Özeti *
          </label>
          <input
            id="reh-temp"
            type="text"
            maxLength={160}
            value={temperamentSummary}
            onChange={(e) => setTemperamentSummary(e.target.value)}
            aria-invalid={Boolean(errors.temperamentSummary)}
            aria-describedby={
              errors.temperamentSummary ? "reh-temp-error" : undefined
            }
            placeholder="Örn. Uysal, kum eğitimli, çocuklarla uyumlu"
            className={`w-full rounded-lg border px-3 py-2 text-sm ${
              errors.temperamentSummary ? "border-rose-500" : "border-slate-300"
            }`}
          />
          {errors.temperamentSummary && (
            <p
              id="reh-temp-error"
              role="alert"
              className="mt-1 text-xs text-rose-600"
            >
              {errors.temperamentSummary}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="reh-story"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Detaylı Hikayesi &amp; Alışkanlıkları *
          </label>
          <textarea
            id="reh-story"
            rows={3}
            maxLength={1200}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            aria-invalid={Boolean(errors.story)}
            aria-describedby={errors.story ? "reh-story-error" : undefined}
            placeholder="Sağlık geçmişi, beslenme düzeni, karakteri..."
            className={`w-full rounded-lg border px-3 py-2 text-sm ${
              errors.story ? "border-rose-500" : "border-slate-300"
            }`}
          />
          {errors.story && (
            <p
              id="reh-story-error"
              role="alert"
              className="mt-1 text-xs text-rose-600"
            >
              {errors.story}
            </p>
          )}
        </div>

        <PhotoPickerField
          photos={galleryUrls}
          onChange={setGalleryUrls}
          label="Hayvan Fotoğrafları (Opsiyonel · En fazla 6 adet)"
          helperText="Dostumuzun güncel JPG/PNG/WebP fotoğraflarını ekleyebilirsiniz; ilan onaylandığında kataloğa otomatik aktarılır."
        />
        {errors.galleryUrls && (
          <p role="alert" className="text-xs text-rose-600">
            {errors.galleryUrls}
          </p>
        )}
      </div>

      {/* KVKK */}
      <div className="rounded-lg bg-[#F5F7FA] p-3.5 border border-[#DDE3EE]">
        <label className="flex items-start gap-2.5 text-xs text-[#141829] cursor-pointer">
          <input
            id="reh-kvkk"
            type="checkbox"
            checked={kvkkConsent}
            onChange={(e) => setKvkkConsent(e.target.checked)}
            aria-invalid={Boolean(errors.kvkkConsent)}
            aria-describedby={
              errors.kvkkConsent ? "reh-kvkk-error" : undefined
            }
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#242464]"
          />
          <span>
            <Link
              href="/kvkk"
              className="font-semibold text-[#242464] underline"
            >
              6698 Sayılı KVKK Aydınlatma Metni
            </Link>
            &apos;ni okudum; ilan talebimin değerlendirilmesi amacıyla iletişim
            ve hayvan bilgilerinin işlenmesini onaylıyorum.
          </span>
        </label>
        {errors.kvkkConsent && (
          <p
            id="reh-kvkk-error"
            role="alert"
            className="mt-1.5 text-xs text-rose-600"
          >
            {errors.kvkkConsent}
          </p>
        )}
      </div>

      <button
        type="submit"
        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#C2590C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        <span>Sahiplendirme Talebini Gönder</span>
      </button>
    </form>
  );
}
