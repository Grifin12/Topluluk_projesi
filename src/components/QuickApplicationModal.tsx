"use client";

import React, { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { Animal } from "@/types/domain";
import { formatAgeMonths, getAnimalStatusMeta } from "@/lib/formatters";
import { AdoptionApplicationForm } from "@/components/AdoptionApplicationForm";
import { useAccessibleDialog } from "@/hooks/useAccessibleDialog";

interface QuickApplicationModalProps {
  animal: Animal;
  isOpen: boolean;
  onClose: () => void;
}

export function QuickApplicationModal({
  animal,
  isOpen,
  onClose,
}: QuickApplicationModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useAccessibleDialog({
    isOpen,
    onClose,
    dialogRef,
  });

  if (!isOpen) return null;

  const statusMeta = getAnimalStatusMeta(animal.status);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-app-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DDE3EE] bg-[#F5F7FA] shadow-xl focus:outline-none"
      >
        {/* Üst Hayvan Özeti Şeridi */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#DDE3EE] bg-white px-5 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <Image
              src={animal.imageUrl}
              alt={animal.name}
              width={56}
              height={42}
              className="h-11 w-14 rounded-lg object-cover border border-[#DDE3EE] shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="quick-app-title"
                  className="font-display text-base font-bold text-[#141829] truncate"
                >
                  {animal.name} — Hızlı Ön Başvuru
                </h2>
                <span
                  className={`hidden sm:inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.badgeClass}`}
                >
                  {statusMeta.label}
                </span>
              </div>
              <p className="text-xs text-[#475569] truncate">
                {animal.species === "kedi" ? "Kedi" : "Köpek"} ·{" "}
                {formatAgeMonths(animal.ageMonths)} ·{" "}
                {animal.gender === "disi" ? "Dişi" : "Erkek"} ·{" "}
                {animal.sterilized ? "Kısırlaştırılmış" : "Takipli"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/sahiplendirme/${animal.slug}`}
              onClick={onClose}
              className="hidden sm:inline-flex min-h-11 items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span>Tam Profil</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Başvuru penceresini kapat"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-5">
          <AdoptionApplicationForm animal={animal} />
        </div>
      </div>
    </div>
  );
}
