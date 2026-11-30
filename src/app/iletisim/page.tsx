import { Suspense } from "react";
import type { Metadata } from "next";
import { IletisimClient } from "@/components/IletisimClient";

export const metadata: Metadata = {
  title: "İletişim & Gönüllü Başvurusu",
  description:
    "Ege Üniversitesi Hayvan Hakları Topluluğu acil ihbar hatları, yetkili belediye/valilik numaraları ve gönüllü iletişim formu.",
};

export default function IletisimPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#475569]">
          İletişim formu yükleniyor...
        </div>
      }
    >
      <IletisimClient />
    </Suspense>
  );
}
