import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function AnimalNotFound() {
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
