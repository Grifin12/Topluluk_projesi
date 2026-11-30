import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  HomeFeaturedAnimals,
  HomeHeroSection,
  HomeNewsFeed,
  HomeShelterCard,
} from "@/components/HomeDynamicSections";

export default function HomePage() {
  return (
    <div>
      <HomeHeroSection />

      {/* Öne Çıkan Sahiplendirme İlanları */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#141829]">
              Yuva Bekleyen Dostlarımız
            </h2>
            <p className="mt-1 text-[#475569]">
              Kart üzerinden doğrudan <strong>Sahiplen</strong> ile ön başvuru
              penceresini açabilir veya detayları inceleyebilirsiniz.
            </p>
          </div>
          <Link
            href="/sahiplendirme"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#242464] hover:underline"
          >
            <span>Tüm İlanları Filtrele</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <HomeFeaturedAnimals />
      </section>

      {/* Barınak & Haberler Özeti */}
      <section className="border-t border-[#DDE3EE] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <HomeShelterCard />
          <HomeNewsFeed />
        </div>
      </section>
    </div>
  );
}
