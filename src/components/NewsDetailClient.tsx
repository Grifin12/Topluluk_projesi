"use client";

import Link from "next/link";
import { ArrowLeft, Calendar, Clock } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { getNewsCategoryMeta } from "@/lib/formatters";
import { PhotoCollage } from "@/components/PhotoCollage";
import { DataMode, NewsPost } from "@/types/domain";

interface NewsDetailClientProps {
  slug: string;
  initialPost: NewsPost | null;
  dataMode: DataMode;
}

export function NewsDetailClient({
  slug,
  initialPost,
  dataMode,
}: NewsDetailClientProps) {
  const { newsPosts, isHydrated } = useDemoStore();
  const storePost = newsPosts.find((p) => p.slug === slug);
  const post = storePost ?? initialPost;

  if (!post && !isHydrated && dataMode === "local") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-sm text-[#475569]">
        Haber içeriği yükleniyor...
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <p className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          404 · Duyuru Bulunamadı
        </p>
        <h1 className="font-display text-3xl font-bold text-[#141829]">
          Aradığınız haber veya duyuru bulunamadı
        </h1>
        <p className="text-sm text-[#475569]">
          Paylaşım yayından kaldırılmış veya bağlantı adresi değişmiş olabilir.
        </p>
        <Link
          href="/haberler"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#242464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1A1A4E]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Tüm Haberlere Dön</span>
        </Link>
      </div>
    );
  }

  const catMeta = getNewsCategoryMeta(post.category);
  const paragraphs = (post.content ?? post.excerpt)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <Link
          href="/haberler"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#242464] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Tüm Haberler ve Duyurulara Dön</span>
        </Link>
      </div>

      <header className="space-y-4 border-b border-[#DDE3EE] pb-6">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
          <span
            className={`rounded border px-2.5 py-0.5 font-semibold ${catMeta.badgeClass}`}
          >
            {post.category}
          </span>
          <span className="inline-flex items-center gap-1 font-mono-label">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {post.publishedAt}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {post.readTime}
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141829] leading-tight">
          {post.title}
        </h1>

        <p className="text-base text-[#334155] leading-relaxed font-medium">
          {post.excerpt}
        </p>
      </header>

      {post.photos && post.photos.length > 0 && (
        <PhotoCollage photos={post.photos} altPrefix={post.title} />
      )}

      <div className="rounded-2xl border border-[#DDE3EE] bg-white p-6 sm:p-8 shadow-sm space-y-4">
        {paragraphs.map((paragraph, idx) => (
          <p
            key={idx}
            className="text-sm sm:text-base text-[#141829] leading-relaxed"
          >
            {paragraph}
          </p>
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-5">
        <p className="text-xs text-[#475569]">
          Kampüs içi kayıp/yaralı bildirimleri veya gönüllü destek için bizimle
          iletişime geçebilirsiniz.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/iletisim?topic=yarali_hayvan"
            className="inline-flex min-h-11 items-center rounded-lg bg-[#C2590C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9E4608]"
          >
            İhbar / İletişim Formu
          </Link>
          <Link
            href="/sahiplendirme"
            className="inline-flex min-h-11 items-center rounded-lg border border-[#242464] bg-white px-4 py-2 text-xs font-semibold text-[#242464] hover:bg-[#242464]/5"
          >
            Sahiplendirme İlanları
          </Link>
        </div>
      </footer>
    </article>
  );
}
