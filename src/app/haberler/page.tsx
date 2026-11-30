import type { Metadata } from "next";
import { NewsListSection } from "@/components/NewsListSection";

export const metadata: Metadata = {
  title: "Haberler & Duyurular",
};

export default function HaberlerPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2">
        <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          Faaliyet Raporları &amp; Etkinlikler
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141829]">
          Haberler ve Duyurular
        </h1>
        <p className="text-[#475569]">
          Kısırlaştırma raporları, besleme gönüllüsü çağrıları ve mutlu son
          hikayeleri.
        </p>
      </header>

      <NewsListSection />
    </div>
  );
}
