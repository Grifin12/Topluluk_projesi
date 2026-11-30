"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, HeartHandshake, Images, Pencil } from "lucide-react";
import { Animal } from "@/types/domain";
import { formatAgeMonths, getAnimalStatusMeta } from "@/lib/formatters";
import { useDemoStore } from "@/lib/demo-store";
import { QuickApplicationModal } from "@/components/QuickApplicationModal";
import { AnimalEditModal } from "@/components/AnimalEditModal";
import { PhotoSlider } from "@/components/PhotoSlider";

function getCompatibilitySummary(animal: Animal): string {
  const tags: string[] = [];
  if (animal.catFriendly) tags.push("Kedi");
  if (animal.dogFriendly) tags.push("Köpek");
  if (animal.apartmentFriendly) tags.push("Apartman");
  return tags.length > 0 ? tags.join(" · ") : "Bireysel Yuva";
}

function getSterilizationLabel(animal: Animal): string {
  if (animal.sterilized) return "Kısırlaştırılmış";
  return animal.ageMonths < 12 ? "Takipli (Yavru)" : "Kısırlaştırma Takipli";
}

export function AnimalCard({ animal }: { animal: Animal }) {
  const { currentUser } = useDemoStore();
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const statusMeta = getAnimalStatusMeta(animal.status);
  const isStaff =
    currentUser?.role === "volunteer" || currentUser?.role === "admin";
  const canApply = animal.status !== "yuva_buldu";

  return (
    <>
      <article className="group flex flex-col overflow-hidden rounded-xl border border-[#DDE3EE] bg-white shadow-sm transition-shadow hover:shadow-md">
        {/* 4:3 kaydırmalı galeri (Faz 2'de Cloudflare R2 WebP) */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F7FA]">
          <PhotoSlider
            photos={
              animal.galleryUrls && animal.galleryUrls.length > 0
                ? animal.galleryUrls
                : [animal.imageUrl]
            }
            altPrefix={`${animal.name} (${animal.species === "kedi" ? "Kedi" : "Köpek"})`}
            variant="card"
          />
          <Link
            href={`/sahiplendirme/${animal.slug}`}
            aria-label={`${animal.name} profil detayını incele`}
            className="absolute inset-0 z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#242464]"
          />
          <span
            className={`pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            {isStaff && (
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                aria-label={`${animal.name} ilanını düzenle`}
                className="inline-flex min-h-8 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#141829] shadow-sm hover:bg-[#242464] hover:text-white border border-[#242464]/30 transition-colors"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                <span>Düzenle</span>
              </button>
            )}
            <span className="pointer-events-none rounded-full bg-[#141829]/90 px-2.5 py-0.5 text-xs font-medium text-white">
              {animal.species === "kedi" ? "Kedi" : "Köpek"}
            </span>
          </div>
          {animal.galleryUrls && animal.galleryUrls.length > 1 && (
            <span className="pointer-events-none absolute bottom-3 right-3 z-20 inline-flex items-center gap-1 rounded-full bg-[#141829]/85 px-2.5 py-0.5 text-[11px] font-medium text-white">
              <Images className="h-3 w-3" aria-hidden="true" />
              <span>{animal.galleryUrls.length} fotoğraf</span>
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-xl font-bold text-[#141829]">
              <Link
                href={`/sahiplendirme/${animal.slug}`}
                className="rounded hover:text-[#242464] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
              >
                {animal.name}
              </Link>
            </h3>
            <span className="font-mono-label text-xs font-medium text-[#242464]">
              {animal.gender === "disi" ? "Dişi" : "Erkek"}
            </span>
          </div>

          <p className="mt-1.5 text-sm text-[#475569] line-clamp-2">
            {animal.temperamentSummary}
          </p>

          {/* @ui-designer kuralı: Kartta en fazla 4 yapılandırılmış etiket (Yaş, Boyut, Kısırlaştırma, Uyum) */}
          <dl className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#DDE3EE] pt-3.5 text-xs">
            <div className="rounded-lg bg-[#F5F7FA] px-2.5 py-2">
              <dt className="font-mono-label text-[10px] uppercase tracking-wider text-[#475569]">
                Yaş
              </dt>
              <dd className="mt-0.5 font-semibold text-[#141829]">
                {formatAgeMonths(animal.ageMonths)}
              </dd>
            </div>
            <div className="rounded-lg bg-[#F5F7FA] px-2.5 py-2">
              <dt className="font-mono-label text-[10px] uppercase tracking-wider text-[#475569]">
                Boyut
              </dt>
              <dd className="mt-0.5 font-semibold text-[#141829] truncate">
                {animal.sizeLabel}
              </dd>
            </div>
            <div className="rounded-lg bg-[#F5F7FA] px-2.5 py-2">
              <dt className="font-mono-label text-[10px] uppercase tracking-wider text-[#475569]">
                Kısırlaştırma
              </dt>
              <dd className="mt-0.5 font-semibold text-[#141829]">
                {getSterilizationLabel(animal)}
              </dd>
            </div>
            <div className="rounded-lg bg-[#F5F7FA] px-2.5 py-2">
              <dt className="font-mono-label text-[10px] uppercase tracking-wider text-[#475569]">
                Uyum
              </dt>
              <dd className="mt-0.5 font-semibold text-[#141829] truncate">
                {getCompatibilitySummary(animal)}
              </dd>
            </div>
          </dl>

          {/* Karttan Detay + Hızlı Başvur İkili Aksiyonu */}
          <div className="mt-5 pt-4 border-t border-[#DDE3EE] grid grid-cols-2 gap-2.5">
            <Link
              href={`/sahiplendirme/${animal.slug}`}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#242464]/35 bg-white px-3 py-2.5 text-xs sm:text-sm font-semibold text-[#242464] transition-colors hover:bg-[#242464]/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
            >
              <Eye className="h-4 w-4 text-[#242464]" aria-hidden="true" />
              <span>Detaylar</span>
            </Link>

            <button
              type="button"
              disabled={!canApply}
              onClick={() => setApplyModalOpen(true)}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs sm:text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C2590C] ${
                canApply
                  ? "bg-[#C2590C] text-white hover:bg-[#9E4608]"
                  : "bg-slate-200 text-[#475569] cursor-not-allowed"
              }`}
            >
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              <span>{canApply ? "Sahiplen" : "Yuva Buldu"}</span>
            </button>
          </div>
        </div>
      </article>

      <QuickApplicationModal
        animal={animal}
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
      />

      {isStaff && (
        <AnimalEditModal
          animal={animal}
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
        />
      )}
    </>
  );
}
