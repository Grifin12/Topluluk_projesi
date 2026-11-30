"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // KVKK: Hata ayrıntıları veya PII konsola/ekrana yazdırılmaz.
    void error;
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-5">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF4EB] text-[#C2590C]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
        Beklenmeyen Bir Durum Oluştu
      </p>
      <h1 className="font-display text-3xl font-bold text-[#141829]">
        İşlem şu anda tamamlanamadı
      </h1>
      <p className="text-sm text-[#475569] leading-relaxed">
        Sayfa yüklenirken geçici bir teknik sorun yaşandı. Kişisel verileriniz
        korunmaktadır; sayfayı yeniden deneyebilir veya anasayfaya
        dönebilirsiniz.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C2590C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Tekrar Dene</span>
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#242464] bg-white px-5 py-2.5 text-sm font-semibold text-[#242464] hover:bg-[#242464]/5 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Anasayfaya Dön</span>
        </Link>
      </div>
    </div>
  );
}
