"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { NEWS_CATEGORIES, getNewsCategoryMeta } from "@/lib/formatters";
import { PhotoCollage } from "@/components/PhotoCollage";
import { NewsCategory } from "@/types/domain";

export function NewsListSection() {
  const { newsPosts } = useDemoStore();
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | NewsCategory
  >("all");

  const filtered =
    selectedCategory === "all"
      ? newsPosts
      : newsPosts.filter((post) => post.category === selectedCategory);

  return (
    <div className="space-y-6">
      <div
        role="group"
        aria-label="Haber kategorisi filtresi"
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          aria-pressed={selectedCategory === "all"}
          onClick={() => setSelectedCategory("all")}
          className={`min-h-10 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            selectedCategory === "all"
              ? "border-[#242464] bg-[#242464] text-white"
              : "border-[#DDE3EE] bg-white text-[#334155] hover:border-[#242464]/50"
          }`}
        >
          Tümü ({newsPosts.length})
        </button>
        {NEWS_CATEGORIES.map((cat) => {
          const count = newsPosts.filter((p) => p.category === cat).length;
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-10 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-[#242464] bg-[#242464] text-white"
                  : "border-[#DDE3EE] bg-white text-[#334155] hover:border-[#242464]/50"
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DDE3EE] bg-white p-8 text-center text-sm text-[#475569]">
          Bu kategoride henüz paylaşım bulunmuyor.
        </div>
      ) : (
        filtered.map((post) => {
          const catMeta = getNewsCategoryMeta(post.category);
          return (
            <article
              key={post.id}
              className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-3 text-xs text-[#475569]">
                  <span
                    className={`rounded border px-2.5 py-0.5 font-semibold ${catMeta.badgeClass}`}
                  >
                    {post.category}
                  </span>
                  <span className="font-mono-label">{post.publishedAt}</span>
                  <span>· {post.readTime}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-[#141829]">
                  <Link
                    href={`/haberler/${post.slug}`}
                    className="rounded hover:text-[#242464] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="text-sm text-[#334155] leading-relaxed">
                  {post.excerpt}
                </p>
              </div>

              {post.photos && post.photos.length > 0 && (
                <PhotoCollage photos={post.photos} altPrefix={post.title} />
              )}

              <div>
                <Link
                  href={`/haberler/${post.slug}`}
                  className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[#242464] hover:underline"
                >
                  <span>Detayları Oku</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
