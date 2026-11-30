import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RehomingRequestForm } from "@/components/RehomingRequestForm";

export const metadata: Metadata = {
  title: "Sahiplendirme Talebi Oluştur",
};

export default function SahiplendirmeTalebiPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/sahiplendirme"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#242464] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Sahiplendirme İlanlarına Dön</span>
        </Link>
      </div>

      <header className="space-y-2">
        <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          Topluluk Destekli Yuvalandırma
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141829]">
          Sahiplendirme Talebi Oluştur
        </h1>
        <p className="text-[#475569]">
          Kendi hayvanınız veya kampüste bakımını üstlendiğiniz bir can için
          sahiplendirme ilanı talebi gönderin; gönüllü kontrolü sonrası
          kataloğumuzda yayınlayalım.
        </p>
      </header>

      <RehomingRequestForm />
    </div>
  );
}
