import { Suspense } from "react";
import type { Metadata } from "next";
import { GirisClient } from "@/components/GirisClient";

export const metadata: Metadata = {
  title: "Üye Girişi & Kayıt",
  description:
    "Ege Üniversitesi Hayvan Hakları Topluluğu üye girişi, kayıt ve başvuru takip erişimi.",
};

export default function GirisPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#475569]">
          Giriş ekranı yükleniyor...
        </div>
      }
    >
      <GirisClient />
    </Suspense>
  );
}
