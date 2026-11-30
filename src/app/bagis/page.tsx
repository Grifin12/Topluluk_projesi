import type { Metadata } from "next";
import { DonationInteractive } from "@/components/DonationInteractive";

export const metadata: Metadata = {
  title: "Bağış & Destek",
};

export default function BagisPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="max-w-3xl space-y-2">
        <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          Şeffaf Dayanışma
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141829]">
          Bağış &amp; Destek Seçenekleri
        </h1>
        <p className="text-[#475569]">
          Ege Üniversitesi kampüs dostlarımızın mama, aşılama, kısırlaştırma ve
          acil veteriner müdahale giderlerine destek olun.
        </p>
      </header>

      <DonationInteractive />
    </div>
  );
}
