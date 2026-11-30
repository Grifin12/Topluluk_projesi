"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pencil, X } from "lucide-react";
import { Animal, AnimalStatus, EnergyLevel, VaccineKey } from "@/types/domain";
import { useDemoStore } from "@/lib/demo-store";
import { adminAnimalSchema } from "@/lib/schemas/forms";
import { PhotoPickerField } from "@/components/PhotoPickerField";
import { AnimalHealthFields } from "@/components/AnimalHealthFields";
import { useAccessibleDialog } from "@/hooks/useAccessibleDialog";

interface AnimalEditModalProps {
  animal: Animal;
  isOpen: boolean;
  onClose: () => void;
}

export function AnimalEditModal({
  animal,
  isOpen,
  onClose,
}: AnimalEditModalProps) {
  const { updateAnimal } = useDemoStore();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useAccessibleDialog({
    isOpen,
    onClose,
    dialogRef,
  });

  const [name, setName] = useState(animal.name);
  const [species, setSpecies] = useState<"kedi" | "kopek">(animal.species);
  const [ageMonthsInput, setAgeMonthsInput] = useState(
    String(animal.ageMonths)
  );
  const [gender, setGender] = useState<"disi" | "erkek">(animal.gender);
  const [sizeLabel, setSizeLabel] = useState(animal.sizeLabel);
  const [locationNote, setLocationNote] = useState(animal.locationNote);
  const [sterilized, setSterilized] = useState(animal.sterilized);
  const [vaccines, setVaccines] = useState<VaccineKey[]>(
    animal.vaccines ?? (animal.vaccinated ? ["karma", "ic_dis_parazit"] : [])
  );
  const [hasMicrochip, setHasMicrochip] = useState(
    Boolean(animal.hasMicrochip)
  );
  const [hasPassport, setHasPassport] = useState(Boolean(animal.hasPassport));
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel>(
    animal.energyLevel ?? "orta"
  );
  const [specialCareNote, setSpecialCareNote] = useState(
    animal.specialCareNote ?? ""
  );
  const [catFriendly, setCatFriendly] = useState(animal.catFriendly);
  const [dogFriendly, setDogFriendly] = useState(animal.dogFriendly);
  const [apartmentFriendly, setApartmentFriendly] = useState(
    animal.apartmentFriendly
  );
  const [status, setStatus] = useState<AnimalStatus>(animal.status);
  const [temperamentSummary, setTemperamentSummary] = useState(
    animal.temperamentSummary
  );
  const [story, setStory] = useState(animal.story);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(
    animal.galleryUrls && animal.galleryUrls.length > 0
      ? animal.galleryUrls
      : [animal.imageUrl]
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setName(animal.name);
    setSpecies(animal.species);
    setAgeMonthsInput(String(animal.ageMonths));
    setGender(animal.gender);
    setSizeLabel(animal.sizeLabel);
    setLocationNote(animal.locationNote);
    setSterilized(animal.sterilized);
    setVaccines(
      animal.vaccines ?? (animal.vaccinated ? ["karma", "ic_dis_parazit"] : [])
    );
    setHasMicrochip(Boolean(animal.hasMicrochip));
    setHasPassport(Boolean(animal.hasPassport));
    setEnergyLevel(animal.energyLevel ?? "orta");
    setSpecialCareNote(animal.specialCareNote ?? "");
    setCatFriendly(animal.catFriendly);
    setDogFriendly(animal.dogFriendly);
    setApartmentFriendly(animal.apartmentFriendly);
    setStatus(animal.status);
    setTemperamentSummary(animal.temperamentSummary);
    setStory(animal.story);
    setGalleryUrls(
      animal.galleryUrls && animal.galleryUrls.length > 0
        ? animal.galleryUrls
        : [animal.imageUrl]
    );
    setErrors({});
  }, [animal, isOpen]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAge =
      ageMonthsInput.trim() === "" ? Number.NaN : Number(ageMonthsInput);

    const parsed = adminAnimalSchema.safeParse({
      name,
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
      status,
      temperamentSummary,
      story,
      galleryUrls,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0] ?? "form")] = issue.message;
      }
      setErrors(next);
      return;
    }

    const res = updateAnimal(animal.id, parsed.data);
    if (!res.ok) {
      setErrors({ form: res.error ?? "Güncelleme başarısız." });
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-animal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl focus:outline-none"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2">
            <Pencil className="h-4 w-4 text-[#242464]" aria-hidden="true" />
            <h2
              id="edit-animal-title"
              className="font-display text-lg font-bold text-[#141829]"
            >
              İlanı Düzenle: {animal.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Düzenleme penceresini kapat"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} noValidate className="p-6 space-y-4">
          {errors.form && (
            <div
              role="alert"
              className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800"
            >
              {errors.form}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="edit-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Adı *
              </label>
              <input
                id="edit-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "edit-name-error" : undefined}
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  errors.name ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {errors.name && (
                <p
                  id="edit-name-error"
                  role="alert"
                  className="mt-1 text-xs text-rose-600"
                >
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="edit-species"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Tür
              </label>
              <select
                id="edit-species"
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
                htmlFor="edit-age"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Yaş (Ay) *
              </label>
              <input
                id="edit-age"
                type="number"
                min={0}
                max={300}
                value={ageMonthsInput}
                onChange={(e) => setAgeMonthsInput(e.target.value)}
                aria-invalid={Boolean(errors.ageMonths)}
                aria-describedby={
                  errors.ageMonths ? "edit-age-error" : undefined
                }
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  errors.ageMonths ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {errors.ageMonths && (
                <p
                  id="edit-age-error"
                  role="alert"
                  className="mt-1 text-xs text-rose-600"
                >
                  {errors.ageMonths}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="edit-gender"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Cinsiyet
              </label>
              <select
                id="edit-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as "disi" | "erkek")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="disi">Dişi</option>
                <option value="erkek">Erkek</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-size"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Boyut / Omuz *
              </label>
              <input
                id="edit-size"
                type="text"
                value={sizeLabel}
                onChange={(e) => setSizeLabel(e.target.value)}
                aria-invalid={Boolean(errors.sizeLabel)}
                aria-describedby={
                  errors.sizeLabel ? "edit-size-error" : undefined
                }
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  errors.sizeLabel ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {errors.sizeLabel && (
                <p
                  id="edit-size-error"
                  role="alert"
                  className="mt-1 text-xs text-rose-600"
                >
                  {errors.sizeLabel}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="edit-location"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Bulunduğu Alan *
              </label>
              <input
                id="edit-location"
                type="text"
                value={locationNote}
                onChange={(e) => setLocationNote(e.target.value)}
                aria-invalid={Boolean(errors.locationNote)}
                aria-describedby={
                  errors.locationNote ? "edit-location-error" : undefined
                }
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  errors.locationNote ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {errors.locationNote && (
                <p
                  id="edit-location-error"
                  role="alert"
                  className="mt-1 text-xs text-rose-600"
                >
                  {errors.locationNote}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-status"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              İlan Durumu
            </label>
            <select
              id="edit-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as AnimalStatus)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="hazir">Sahiplendirmeye Hazır</option>
              <option value="acil">Acil Yuva Arıyor</option>
              <option value="tedavide">Tedavi Sürecinde</option>
              <option value="yuva_buldu">Yuva Buldu</option>
            </select>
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

          <div>
            <label
              htmlFor="edit-temp"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Karakter Özeti *
            </label>
            <input
              id="edit-temp"
              type="text"
              value={temperamentSummary}
              onChange={(e) => setTemperamentSummary(e.target.value)}
              aria-invalid={Boolean(errors.temperamentSummary)}
              aria-describedby={
                errors.temperamentSummary ? "edit-temp-error" : undefined
              }
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.temperamentSummary
                  ? "border-rose-500"
                  : "border-slate-300"
              }`}
            />
            {errors.temperamentSummary && (
              <p
                id="edit-temp-error"
                role="alert"
                className="mt-1 text-xs text-rose-600"
              >
                {errors.temperamentSummary}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-story"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Hikayesi *
            </label>
            <textarea
              id="edit-story"
              rows={4}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              aria-invalid={Boolean(errors.story)}
              aria-describedby={errors.story ? "edit-story-error" : undefined}
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.story ? "border-rose-500" : "border-slate-300"
              }`}
            />
            {errors.story && (
              <p
                id="edit-story-error"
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
            label="Hayvan Fotoğrafları & Kolaj"
            helperText="İlk sıradaki fotoğraf kapak görseli olarak kullanılır; yıldız ikonuyla kapak fotoğrafını değiştirebilirsiniz."
          />
          {errors.galleryUrls && (
            <p role="alert" className="text-xs text-rose-600">
              {errors.galleryUrls}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-lg bg-[#242464] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1A1A4E]"
            >
              Değişiklikleri Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
