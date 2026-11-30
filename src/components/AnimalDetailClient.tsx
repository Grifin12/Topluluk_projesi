"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  Pencil,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import {
  formatAgeMonths,
  getAnimalStatusMeta,
  getEnergyLevelLabel,
  getRoleLabel,
  getVaccineLabel,
} from "@/lib/formatters";
import { AdoptionApplicationForm } from "@/components/AdoptionApplicationForm";
import { AnimalEditModal } from "@/components/AnimalEditModal";
import { PhotoSlider } from "@/components/PhotoSlider";
import { Animal, AnimalStatus, DataMode } from "@/types/domain";

interface AnimalDetailClientProps {
  slug: string;
  initialAnimal: Animal | null;
  dataMode: DataMode;
}

export function AnimalDetailClient({
  slug,
  initialAnimal,
  dataMode,
}: AnimalDetailClientProps) {
  const router = useRouter();
  const {
    animals,
    currentUser,
    isHydrated,
    updateAnimalStatus,
    deleteAnimal,
  } = useDemoStore();
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const storeAnimal = animals.find((a) => a.slug === slug);
  const animal = storeAnimal ?? initialAnimal;

  if (!animal && !isHydrated && dataMode === "local") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-sm text-[#475569]">
        İlan bilgileri yükleniyor...
      </div>
    );
  }

  if (!animal) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <p className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          404 · İlan Bulunamadı
        </p>
        <h1 className="font-display text-3xl font-bold text-[#141829]">
          Aradığınız ilan bulunamadı
        </h1>
        <p className="text-sm text-[#475569]">
          Aradığınız hayvan profili kaldırılmış, yuvalanmış veya bağlantı adresi
          hatalı olabilir.
        </p>
        <Link
          href="/sahiplendirme"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#242464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1A1A4E]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Sahiplendirme Sayfasına Dön</span>
        </Link>
      </div>
    );
  }

  const statusMeta = getAnimalStatusMeta(animal.status);
  const isStaff =
    currentUser?.role === "volunteer" || currentUser?.role === "admin";
  const isAdmin = currentUser?.role === "admin";

  const handleConfirmDelete = async () => {
    setDeleteError(null);
    const res = await Promise.resolve(deleteAnimal(animal.id));
    if (res.ok) {
      router.push("/sahiplendirme");
      router.refresh();
    } else {
      setDeleteError(res.error ?? "İlan silinemedi.");
      setConfirmDelete(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/sahiplendirme"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#242464] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Tüm İlanlara Dön</span>
        </Link>

        {/* Mobilde hızlı başvuru atlama */}
        {animal.status !== "yuva_buldu" && (
          <a
            href="#on-basvuru-penceresi"
            className="lg:hidden inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#C2590C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#9E4608]"
          >
            <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ön Başvuru Formuna Git</span>
          </a>
        )}
      </div>

      {/* 1C: Gönüllü & Admin Yerinde Düzenleme Araç Çubuğu */}
      {isStaff && currentUser && (
        <div className="rounded-xl border border-[#242464]/30 bg-[#242464] text-white px-5 py-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <ShieldCheck
                className="h-4 w-4 text-amber-300 shrink-0"
                aria-hidden="true"
              />
              <span>
                <strong>{getRoleLabel(currentUser.role)}</strong> Yetkili Çubuğu
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Hızlı durum değiştir"
                value={animal.status}
                onChange={(e) =>
                  updateAnimalStatus(animal.id, e.target.value as AnimalStatus)
                }
                className="min-h-10 rounded-lg border border-white/25 bg-[#141829] px-2.5 py-1.5 text-xs text-white"
              >
                <option value="hazir">Durum: Hazır</option>
                <option value="acil">Durum: Acil</option>
                <option value="tedavide">Durum: Tedavide</option>
                <option value="yuva_buldu">Durum: Yuva Buldu</option>
              </select>

              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#C2590C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9E4608]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>İlanı Düzenle</span>
              </button>

              {isAdmin ? (
                confirmDelete ? (
                  <div className="inline-flex items-center gap-2 rounded-lg bg-rose-950/80 px-2.5 py-1 border border-rose-400/40">
                    <span className="text-xs font-medium text-rose-100">
                      Silinsin mi?
                    </span>
                    <button
                      type="button"
                      onClick={handleConfirmDelete}
                      className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      Evet, Sil
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded border border-white/30 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      Vazgeç
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>İlanı Sil</span>
                  </button>
                )
              ) : (
                <span className="text-xs text-slate-200">
                  (Silme yetkisi yalnızca Admin&apos;dedir)
                </span>
              )}
            </div>
          </div>

          {deleteError && (
            <p role="alert" className="text-xs text-rose-200">
              {deleteError}
            </p>
          )}
        </div>
      )}

      {/* 2C: Sol Sütunda Profil & Hikaye, Sağ Sütunda Üstten İtibaren Hızlı Künye + Ön Başvuru Formu */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-[#DDE3EE] bg-white p-2.5 shadow-sm">
            <PhotoSlider
              photos={
                animal.galleryUrls && animal.galleryUrls.length > 0
                  ? animal.galleryUrls
                  : [animal.imageUrl]
              }
              altPrefix={`${animal.name} profil görseli`}
              variant="detail"
            />
          </div>

          <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#141829]">
              Hikayesi &amp; Karakteri
            </h2>
            <p className="text-sm font-medium text-[#242464]">
              {animal.temperamentSummary}
            </p>
            <p className="text-sm text-[#334155] leading-relaxed">
              {animal.story}
            </p>
          </div>

          <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#141829]">
              Uyumluluk &amp; Sağlık
            </h2>
            <ul className="space-y-2 text-sm">
              {[
                { label: "Kısırlaştırılmış", ok: animal.sterilized },
                { label: "Aşıları Tam / Takipli", ok: animal.vaccinated },
                { label: "Mikroçipli", ok: Boolean(animal.hasMicrochip) },
                {
                  label: "Aşı Karneli / Pasaportlu",
                  ok: Boolean(animal.hasPassport),
                },
                { label: "Kedi ile Uyumlu", ok: animal.catFriendly },
                { label: "Köpek ile Uyumlu", ok: animal.dogFriendly },
                {
                  label: "Apartman Yaşamına Uygun",
                  ok: animal.apartmentFriendly,
                },
              ].map((row) => (
                <li
                  key={row.label}
                  className="flex items-center justify-between text-[#334155]"
                >
                  <span>{row.label}</span>
                  {row.ok ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Evet
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Hayır / Belirsiz
                    </span>
                  )}
                </li>
              ))}
            </ul>

            <div className="border-t border-[#DDE3EE] pt-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#141829]">
                  Enerji Düzeyi
                </span>
                <span className="rounded-full bg-[#242464]/10 px-2.5 py-0.5 font-semibold text-[#242464]">
                  {getEnergyLevelLabel(animal.energyLevel)}
                </span>
              </div>

              <div className="space-y-1.5">
                <p className="font-semibold text-[#141829]">Yapılan Aşılar</p>
                {animal.vaccines && animal.vaccines.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {animal.vaccines.map((v) => (
                      <span
                        key={v}
                        className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                      >
                        {getVaccineLabel(v)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[#475569]">
                    {animal.vaccinated
                      ? "Aşı takibi aktif (detay bekleniyor)."
                      : "Henüz aşı kaydı girilmedi."}
                  </p>
                )}
              </div>

              {animal.specialCareNote && (
                <div className="rounded-lg border border-[#C2590C]/25 bg-[#FFF4EB] p-3 text-[#7C2D12]">
                  <p className="font-semibold">Özel Bakım / İlaç Notu</p>
                  <p className="mt-0.5 text-[#334155]">
                    {animal.specialCareNote}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sağ Sütun: Kompakt Künye + Hemen Altında Ön Başvuru Formu */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-3xl font-bold text-[#141829]">
                {animal.name}
              </h1>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#334155]">
              <span>
                <strong>Tür:</strong>{" "}
                {animal.species === "kedi" ? "Kedi" : "Köpek"}
              </span>
              <span>
                <strong>Yaş:</strong> {formatAgeMonths(animal.ageMonths)}
              </span>
              <span>
                <strong>Cinsiyet:</strong>{" "}
                {animal.gender === "disi" ? "Dişi" : "Erkek"}
              </span>
              <span>
                <strong>Boyut:</strong> {animal.sizeLabel}
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
              <MapPin
                className="h-3.5 w-3.5 text-[#242464]"
                aria-hidden="true"
              />
              <span>Bulunduğu Alan: {animal.locationNote}</span>
            </div>
          </div>

          <div id="on-basvuru-penceresi" className="scroll-mt-24">
            <AdoptionApplicationForm animal={animal} />
          </div>
        </div>
      </div>

      {isStaff && (
        <AnimalEditModal
          animal={animal}
          isOpen={editOpen}
          onClose={() => setEditOpen(false)}
        />
      )}
    </div>
  );
}
