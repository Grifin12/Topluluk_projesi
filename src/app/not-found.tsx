import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
      <p className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
        404 · Sayfa Bulunamadı
      </p>
      <h1 className="font-display text-3xl font-bold text-[#141829]">
        Aradığınız sayfa bulunamadı
      </h1>
      <p className="text-sm text-[#475569]">
        Sayfa adresi değişmiş veya kaldırılmış olabilir. Anasayfaya dönerek
        ilanları ve topluluk duyurularını inceleyebilirsiniz.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-lg bg-[#242464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1A1A4E]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Anasayfaya Dön</span>
      </Link>
    </div>
  );
}
