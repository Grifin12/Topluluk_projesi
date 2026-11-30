import type { Metadata } from "next";
import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import { AdoptionCatalog } from "@/components/AdoptionCatalog";

export const metadata: Metadata = {
  title: "Sahiplendirme İlanları",
};

export default function SahiplendirmePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl space-y-2">
          <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
            Ömürlük Yuva Arayanlar
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141829]">
            Sahiplendirme İlanları
          </h1>
          <p className="text-[#475569]">
            Her dostumuzun yaşı, boyutu, kısırlaştırma durumu ve uyum bilgileri
            güncel sağlık kontrollerine göre 4 etiketli standart kartlarla
            listelenmiştir.
          </p>
        </div>
        <Link
          href="/sahiplendirme-talebi"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C2590C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors shrink-0"
        >
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          <span>Kendi Hayvanım İçin Sahiplendirme Talebi</span>
        </Link>
      </header>

      <AdoptionCatalog />
    </div>
  );
}
