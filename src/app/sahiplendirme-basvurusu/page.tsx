import type { Metadata } from "next";
import { StandaloneApplicationPage } from "@/components/StandaloneApplicationPage";

export const metadata: Metadata = {
  title: "Sahiplendirme Başvurusu",
};

export default async function SahiplendirmeBasvurusuPage({
  searchParams,
}: {
  searchParams: Promise<{ hayvan?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="max-w-3xl space-y-2">
        <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          Ön Başvuru Merkezi · 6698 KVKK Uyumlu
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141829]">
          Sahiplendirme Başvurusu
        </h1>
        <p className="text-[#475569]">
          Yuva bekleyen kampüs dostlarımızdan birini seçerek doğrudan ön
          başvurunuzu oluşturabilirsiniz.
        </p>
      </header>

      <StandaloneApplicationPage initialAnimalSlug={params.hayvan} />
    </div>
  );
}
