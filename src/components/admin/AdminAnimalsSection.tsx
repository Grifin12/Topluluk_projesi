"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ImageUp,
  Pencil,
  PlusCircle,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { adminAnimalSchema } from "@/lib/schemas/forms";
import { formatAgeMonths, getAnimalStatusMeta } from "@/lib/formatters";
import { Animal, AnimalStatus, EnergyLevel, VaccineKey } from "@/types/domain";
import { PhotoPickerField } from "@/components/PhotoPickerField";
import { AnimalHealthFields } from "@/components/AnimalHealthFields";

interface AdminAnimalsSectionProps {
  isAdmin: boolean;
  onEditAnimal: (animal: Animal) => void;
  onNotify: (msg: string) => void;
}

export function AdminAnimalsSection({
  isAdmin,
  onEditAnimal,
  onNotify,
}: AdminAnimalsSectionProps) {
  const { animals, addAnimal, updateAnimalStatus, deleteAnimal } =
    useDemoStore();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Yeni ilan formu state
  const [name, setName] = useState("");
  const [species, setSpecies] = useState<"kedi" | "kopek">("kedi");
  const [ageMonthsInput, setAgeMonthsInput] = useState("12");
  const [gender, setGender] = useState<"disi" | "erkek">("disi");
  const [sizeLabel, setSizeLabel] = useState("");
  const [locationNote, setLocationNote] = useState("");
  const [sterilized, setSterilized] = useState(true);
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
  const [status, setStatus] = useState<AnimalStatus>("hazir");
  const [temperamentSummary, setTemperamentSummary] = useState("");
  const [story, setStory] = useState("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const filteredAnimals = useMemo(() => {
    return animals.filter((ani) => {
      if (statusFilter !== "all" && ani.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${ani.name} ${ani.locationNote} ${ani.sizeLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [animals, searchQuery, statusFilter]);

  const handleCreateAnimal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAgeMonths =
      ageMonthsInput.trim() === "" ? Number.NaN : Number(ageMonthsInput);
    const parsed = adminAnimalSchema.safeParse({
      name,
      species,
      ageMonths: parsedAgeMonths,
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
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) {
          next[key] = issue.message;
        }
      }
      setFormErrors(next);
      return;
    }

    setFormErrors({});
    const res = addAnimal(parsed.data);
    if (!res.ok || !res.animal) {
      const msg = res.error ?? "İlan eklenemedi. Yetkinizi kontrol ediniz.";
      setFormErrors({ form: msg });
      onNotify(msg);
      return;
    }
    onNotify(`${res.animal.name} ilanı kataloğa eklendi.`);
    setName("");
    setAgeMonthsInput("12");
    setSizeLabel("");
    setLocationNote("");
    setTemperamentSummary("");
    setStory("");
    setSpecialCareNote("");
    setGalleryUrls([]);
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Üst Arama, Filtre ve Yeni İlan Ekle Butonu */}
      <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="İsim veya kampüs alanı ara..."
              aria-label="İlanlarda ara"
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs focus:border-[#242464] focus:outline-none"
            />
          </div>

          <select
            aria-label="İlan durumu filtresi"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#141829]"
          >
            <option value="all">Tüm Durumlar ({animals.length})</option>
            <option value="hazir">Sahiplendirmeye Hazır</option>
            <option value="acil">Acil Yuva</option>
            <option value="tedavide">Tedavi Sürecinde</option>
            <option value="yuva_buldu">Yuva Buldu</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            showCreateForm
              ? "border border-[#DDE3EE] bg-[#F5F7FA] text-[#141829]"
              : "bg-[#C2590C] text-white hover:bg-[#9E4608]"
          }`}
        >
          {showCreateForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Formu Kapat</span>
            </>
          ) : (
            <>
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Yeni Sahiplendirme İlanı Ekle</span>
            </>
          )}
        </button>
      </div>

      {/* Açılır Yeni İlan Ekleme Paneli */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateAnimal}
          noValidate
          className="rounded-xl border-2 border-[#242464]/20 bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#DDE3EE] pb-3">
            <div className="flex items-center gap-2">
              <PlusCircle
                className="h-5 w-5 text-[#242464]"
                aria-hidden="true"
              />
              <h2 className="font-display text-lg font-bold text-[#141829]">
                Yeni Sahiplendirme İlanı Oluştur
              </h2>
            </div>
            <span className="font-mono-label text-[11px] text-[#475569]">
              Gönüllü &amp; Admin Yetkisi
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="adm-name"
                className="block text-xs font-medium text-[#334155] mb-1"
              >
                Adı *
              </label>
              <input
                id="adm-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn. Badem"
                aria-invalid={Boolean(formErrors.name)}
                aria-describedby={formErrors.name ? "adm-name-error" : undefined}
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  formErrors.name ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {formErrors.name && (
                <p id="adm-name-error" role="alert" className="mt-1 text-xs text-rose-600">
                  {formErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adm-species"
                className="block text-xs font-medium text-[#334155] mb-1"
              >
                Tür
              </label>
              <select
                id="adm-species"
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
                htmlFor="adm-age"
                className="block text-xs font-medium text-[#334155] mb-1"
              >
                Yaş (Ay) *
              </label>
              <input
                id="adm-age"
                type="number"
                min={0}
                max={300}
                value={ageMonthsInput}
                onChange={(e) => setAgeMonthsInput(e.target.value)}
                aria-invalid={Boolean(formErrors.ageMonths)}
                aria-describedby={formErrors.ageMonths ? "adm-age-error" : undefined}
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  formErrors.ageMonths ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {formErrors.ageMonths && (
                <p id="adm-age-error" role="alert" className="mt-1 text-xs text-rose-600">
                  {formErrors.ageMonths}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adm-gender"
                className="block text-xs font-medium text-[#334155] mb-1"
              >
                Cinsiyet
              </label>
              <select
                id="adm-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as "disi" | "erkek")}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="disi">Dişi</option>
                <option value="erkek">Erkek</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="adm-size"
                className="block text-xs font-medium text-[#334155] mb-1"
              >
                Boyut / Omuz *
              </label>
              <input
                id="adm-size"
                type="text"
                value={sizeLabel}
                onChange={(e) => setSizeLabel(e.target.value)}
                placeholder="Örn. Orta Yapılı"
                aria-invalid={Boolean(formErrors.sizeLabel)}
                aria-describedby={formErrors.sizeLabel ? "adm-size-error" : undefined}
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  formErrors.sizeLabel ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {formErrors.sizeLabel && (
                <p id="adm-size-error" role="alert" className="mt-1 text-xs text-rose-600">
                  {formErrors.sizeLabel}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="adm-location"
                className="block text-xs font-medium text-[#334155] mb-1"
              >
                Bulunduğu Alan *
              </label>
              <input
                id="adm-location"
                type="text"
                value={locationNote}
                onChange={(e) => setLocationNote(e.target.value)}
                placeholder="Örn. Bornova Kampüsü Yaşam Alanı"
                aria-invalid={Boolean(formErrors.locationNote)}
                aria-describedby={formErrors.locationNote ? "adm-location-error" : undefined}
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  formErrors.locationNote ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {formErrors.locationNote && (
                <p id="adm-location-error" role="alert" className="mt-1 text-xs text-rose-600">
                  {formErrors.locationNote}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="adm-status"
                className="block text-xs font-medium text-[#334155] mb-1"
              >
                İlan Durumu
              </label>
              <select
                id="adm-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as AnimalStatus)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="hazir">Sahiplendirmeye Hazır</option>
                <option value="acil">Acil Yuva</option>
                <option value="tedavide">Tedavide</option>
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
            specialCareError={formErrors.specialCareNote}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="adm-temp"
                className="block text-xs font-medium text-[#334155] mb-1"
              >
                Karakter Özeti *
              </label>
              <input
                id="adm-temp"
                type="text"
                value={temperamentSummary}
                onChange={(e) => setTemperamentSummary(e.target.value)}
                placeholder="Örn. Uysal, kum eğitimli, insan canlısı"
                aria-invalid={Boolean(formErrors.temperamentSummary)}
                aria-describedby={formErrors.temperamentSummary ? "adm-temp-error" : undefined}
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  formErrors.temperamentSummary ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {formErrors.temperamentSummary && (
                <p id="adm-temp-error" role="alert" className="mt-1 text-xs text-rose-600">
                  {formErrors.temperamentSummary}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adm-story"
                className="block text-xs font-medium text-[#334155] mb-1"
              >
                Hikayesi *
              </label>
              <textarea
                id="adm-story"
                rows={2}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Sağlık geçmişi ve kampüsteki hikayesi..."
                aria-invalid={Boolean(formErrors.story)}
                aria-describedby={formErrors.story ? "adm-story-error" : undefined}
                className={`w-full rounded-lg border px-3 py-2 text-sm ${
                  formErrors.story ? "border-rose-500" : "border-slate-300"
                }`}
              />
              {formErrors.story && (
                <p id="adm-story-error" role="alert" className="mt-1 text-xs text-rose-600">
                  {formErrors.story}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <PhotoPickerField
              photos={galleryUrls}
              onChange={setGalleryUrls}
              label="Hayvan Fotoğraf Kolajı (İlk fotoğraf kapak olur)"
              helperText="Birden fazla fotoğraf yüklerseniz ilan detayında kolaj ve galeri olarak gösterilir."
            />
            {formErrors.galleryUrls && (
              <p id="adm-gallery-error" role="alert" className="text-xs text-rose-600">
                {formErrors.galleryUrls}
              </p>
            )}
          </div>

          {formErrors.form && (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {formErrors.form}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DDE3EE]">
            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <ImageUp
                className="h-4 w-4 text-[#242464] shrink-0"
                aria-hidden="true"
              />
              <span>
                Kapak seçimi için yıldız ikonunu kullanabilirsiniz; boş
                bırakılırsa varsayılan illüstrasyon atanır.
              </span>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#C2590C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4608]"
            >
              İlanı Kataloğa Ekle
            </button>
          </div>
        </form>
      )}

      {/* Yayındaki İlanlar Listesi */}
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#141829]">
            Yayındaki Sahiplendirme İlanları ({filteredAnimals.length})
          </h2>
          {!isAdmin && (
            <span className="text-[11px] text-[#475569]">
              Gönüllü rolü: Düzenleme açık, silme Admin yetkisindedir.
            </span>
          )}
        </div>

        {filteredAnimals.length === 0 ? (
          <p className="text-sm text-[#475569] py-6 text-center">
            Arama veya durum filtresine uyan ilan bulunamadı.
          </p>
        ) : (
          <div className="divide-y divide-[#DDE3EE]/60">
            {filteredAnimals.map((ani) => {
              const stMeta = getAnimalStatusMeta(ani.status);
              return (
                <div
                  key={ani.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/sahiplendirme/${ani.slug}`}
                        className="font-semibold text-[#141829] hover:text-[#242464]"
                      >
                        {ani.name}
                      </Link>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${stMeta.badgeClass}`}
                      >
                        {stMeta.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569]">
                      {ani.species === "kedi" ? "Kedi" : "Köpek"} ·{" "}
                      {formatAgeMonths(ani.ageMonths)} · {ani.sizeLabel} ·{" "}
                      {ani.locationNote}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`${ani.name} ilan durumu`}
                      value={ani.status}
                      onChange={(e) =>
                        updateAnimalStatus(
                          ani.id,
                          e.target.value as AnimalStatus
                        )
                      }
                      className="rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="hazir">Hazır</option>
                      <option value="acil">Acil</option>
                      <option value="tedavide">Tedavide</option>
                      <option value="yuva_buldu">Yuva Buldu</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => onEditAnimal(ani)}
                      className="inline-flex items-center gap-1 rounded border border-[#DDE3EE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#141829] hover:bg-[#F5F7FA]"
                    >
                      <Pencil
                        className="h-3.5 w-3.5 text-[#242464]"
                        aria-hidden="true"
                      />
                      <span>Düzenle</span>
                    </button>

                    {isAdmin &&
                      (confirmDeleteId === ani.id ? (
                        <div className="inline-flex items-center gap-1.5 rounded border border-rose-300 bg-rose-50 px-2 py-1">
                          <span className="text-[11px] font-semibold text-rose-900">
                            Silinsin mi?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const res = deleteAnimal(ani.id);
                              setConfirmDeleteId(null);
                              if (res.ok) {
                                onNotify(`${ani.name} ilanı silindi.`);
                              } else {
                                onNotify(res.error ?? "İlan silinemedi.");
                              }
                            }}
                            className="rounded bg-rose-700 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-800"
                          >
                            Evet, Sil
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-[#141829] hover:bg-slate-50"
                          >
                            İptal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ani.id)}
                          className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sil</span>
                        </button>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
