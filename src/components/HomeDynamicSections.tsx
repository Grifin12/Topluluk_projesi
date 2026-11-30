"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  HeartHandshake,
  Newspaper,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { getNewsCategoryMeta } from "@/lib/formatters";
import { AnimalCard } from "@/components/AnimalCard";
import { PhotoCollage } from "@/components/PhotoCollage";
import { AnimalStatus } from "@/types/domain";

function AnimatedPercentCounter({
  target,
  durationMs = 1100,
  reduceMotion = false,
}: {
  target: number;
  durationMs?: number;
  reduceMotion?: boolean;
}) {
  const [displayValue, setDisplayValue] = useState<number>(target);

  useEffect(() => {
    if (
      reduceMotion ||
      (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      setDisplayValue(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    setDisplayValue(0);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * target));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs, reduceMotion]);

  return (
    <span className="tabular-nums" aria-label={`%${target}`}>
      <span aria-hidden="true">%{displayValue}</span>
      <span className="sr-only">%{target}</span>
    </span>
  );
}

export function HomeHeroSection() {
  const { siteContent, appPreferences, resolvedTheme } = useDemoStore();
  const isDark = resolvedTheme === "dark";

  return (
    <section className="border-b border-[#DDE3EE] bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#242464]/10 border border-[#242464]/20 px-3.5 py-1 text-xs font-semibold text-[#242464]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Ege Üniversitesi Hayvan Hakları Topluluğu ·{" "}
                <span className="font-mono-label">2017</span>
              </span>
            </span>

            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#141829] leading-[1.12]">
              {siteContent.homeHeroTitleLead}{" "}
              <span className="text-[#242464]">
                {siteContent.homeHeroTitleHighlight}
              </span>{" "}
              {siteContent.homeHeroTitleEnd}
            </h1>

            <p className="text-lg text-[#334155] max-w-2xl leading-relaxed">
              {siteContent.homeHeroSubtitle} Standartlaştırılmış 4 etiketli
              sahiplendirme kartlarıyla dostlarımızı tanıyın, doğrudan{" "}
              <strong>Sahiplen</strong> butonuyla ön başvurunuzu iletin.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/sahiplendirme"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C2590C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors"
              >
                <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                <span>Sahiplen &amp; Başvur</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/bagis"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#242464] bg-white px-5 py-3 text-sm font-semibold text-[#242464] hover:bg-[#242464]/5 transition-colors"
              >
                <span>Destek Ol (Bağış &amp; Mama)</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[#DDE3EE] bg-[#F5F7FA] p-5 flex items-center gap-4">
              <div className="flex items-center -space-x-2 shrink-0">
                <Image
                  src="/brand/ege-uni-logo.svg"
                  alt="Ege Üniversitesi 1955 Resmi Logosu"
                  width={68}
                  height={68}
                  className="h-16 w-16 rounded-full bg-white ring-2 ring-white shadow-xs"
                />
                <Image
                  src={isDark ? "/brand/logo-white.svg" : "/brand/logo-full.svg"}
                  alt="Ege Üniversitesi Hayvan Hakları Topluluğu 2017 Resmi Mühür Logosu"
                  width={72}
                  height={72}
                  className={`h-[4.25rem] w-[4.25rem] rounded-full shadow-xs ${
                    isDark
                      ? "bg-[#131c2e] ring-2 ring-[#2b3954]"
                      : "bg-white ring-2 ring-white"
                  }`}
                />
              </div>
              <div>
                <p className="font-mono-label text-[11px] font-semibold uppercase tracking-wider text-[#242464]">
                  Ege Üniversitesi (1955) · Topluluk (2017)
                </p>
                <p className="font-display text-base font-bold text-[#141829] mt-0.5">
                  Tür Ayrımı Gözetmeyen Koruma
                </p>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  Köpek, kedi, kuş ve küçük canlılar dahil kampüsün tüm
                  sakinleri için tedavi, kısırlaştırma ve yuva ağı.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-5">
                <p className="font-mono-label text-2xl font-bold text-[#242464]">
                  {siteContent.feedingPointsCount}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#141829]">
                  Besleme Noktası
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Her gün gönüllü öğrenci vardiyalarıyla kontrol edilir.
                </p>
              </div>
              <div className="rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-5">
                <p className="font-mono-label text-2xl font-bold text-[#C2590C]">
                  <AnimatedPercentCounter
                    target={100}
                    reduceMotion={appPreferences.reduceMotion}
                  />
                </p>
                <p className="mt-1 text-sm font-semibold text-[#141829]">
                  Kısırlaştırma Takibi
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Yetişkinler kısırlaştırılmış, yavrular takipli yuvalanır.
                </p>
              </div>
              <div className="rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-5">
                <p className="font-mono-label text-2xl font-bold text-[#141829]">
                  6698
                </p>
                <p className="mt-1 text-sm font-semibold text-[#141829]">
                  KVKK Uyumlu
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  Minimum veri ilkesiyle yalnızca gerekli bilgiler alınır.
                </p>
              </div>
              <div className="rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-5">
                <p className="font-mono-label text-2xl font-bold text-[#242464]">
                  2860
                </p>
                <p className="mt-1 text-sm font-semibold text-[#141829]">
                  Şeffaf Bağış
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  İzin referanslı kampanya ve açık gelir/gider takibi.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeShelterCard() {
  const { siteContent } = useDemoStore();

  return (
    <div className="lg:col-span-5 rounded-2xl bg-[#242464] text-white p-8 flex flex-col justify-between">
      <div className="space-y-4">
        <Stethoscope className="h-8 w-8 text-amber-300" aria-hidden="true" />
        <h2 className="font-display text-2xl font-bold text-white">
          {siteContent.homeShelterCardTitle}
        </h2>
        <p className="text-sm text-slate-200 leading-relaxed">
          {siteContent.homeShelterCardBody}
        </p>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/barinagimiz"
          className="inline-flex min-h-11 items-center rounded-lg bg-[#C2590C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9E4608] transition-colors"
        >
          Yaşam Alanımızı Tanıyın
        </Link>
        <Link
          href="/giris"
          className="inline-flex min-h-11 items-center rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
        >
          Üye / Gönüllü Girişi
        </Link>
      </div>
    </div>
  );
}

const STATUS_PRIORITY: Record<AnimalStatus, number> = {
  acil: 0,
  hazir: 1,
  tedavide: 2,
  yuva_buldu: 3,
};

export function HomeFeaturedAnimals() {
  const { animals } = useDemoStore();
  const featured = [...animals]
    .filter((a) => a.status !== "yuva_buldu")
    .sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status])
    .slice(0, 3);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {featured.map((animal) => (
        <AnimalCard key={animal.id} animal={animal} />
      ))}
    </div>
  );
}

export function HomeNewsFeed() {
  const { newsPosts } = useDemoStore();

  return (
    <div className="lg:col-span-7 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Newspaper className="h-5 w-5 text-[#242464]" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold text-[#141829]">
            Son Haberler &amp; Duyurular
          </h2>
        </div>
        <Link
          href="/haberler"
          className="inline-flex items-center gap-1 text-sm font-semibold text-[#242464] hover:underline"
        >
          <span>Tümünü Gör</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="divide-y divide-[#DDE3EE] rounded-xl border border-[#DDE3EE] bg-[#F5F7FA]">
        {newsPosts.slice(0, 3).map((post) => (
          <article key={post.id} className="p-5">
            <div className="flex items-center gap-3 text-xs text-[#475569] mb-1.5">
              <span
                className={`rounded border px-2 py-0.5 font-semibold ${
                  getNewsCategoryMeta(post.category).badgeClass
                }`}
              >
                {post.category}
              </span>
              <span className="font-mono-label">{post.publishedAt}</span>
              <span>· {post.readTime}</span>
            </div>
            <h3 className="font-display font-bold text-[#141829]">
              <Link
                href={`/haberler/${post.slug}`}
                className="rounded hover:text-[#242464] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
              >
                {post.title}
              </Link>
            </h3>
            <p className="mt-1 text-sm text-[#334155]">{post.excerpt}</p>
            {post.photos && post.photos.length > 0 && (
              <PhotoCollage
                photos={post.photos}
                altPrefix={post.title}
                compact
                className="mt-3"
              />
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
