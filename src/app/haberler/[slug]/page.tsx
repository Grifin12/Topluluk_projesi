import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NEWS_POSTS } from "@/data/mock-data";
import { siteConfig } from "@/config/site";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  DbNewsPostRow,
  mapNewsPostRowToDomain,
  NEWS_DETAIL_SELECT_COLUMNS,
} from "@/services/supabase-repository";
import { NewsDetailClient } from "@/components/NewsDetailClient";
import type { DataMode, NewsPost } from "@/types/domain";

async function findNewsPostBySlug(slug: string): Promise<{
  post: NewsPost | null;
  dataMode: DataMode;
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("news_posts")
        .select(NEWS_DETAIL_SELECT_COLUMNS)
        .eq("slug", slug)
        .maybeSingle<DbNewsPostRow>();

      if (!error && data) {
        return { post: mapNewsPostRowToDomain(data), dataMode: "supabase" };
      }
      return { post: null, dataMode: "supabase" };
    }
  }

  const localMatch = NEWS_POSTS.find((n) => n.slug === slug) ?? null;
  return { post: localMatch, dataMode: "local" };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { post } = await findNewsPostBySlug(slug);

  if (!post) {
    return {
      title: "Haber Bulunamadı",
      description: `${siteConfig.fullName} haber veya duyuru bulunamadı.`,
    };
  }

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: `${post.title} | ${siteConfig.name}`,
      description: post.excerpt,
      images: post.photos?.[0] ? [{ url: post.photos[0], alt: post.title }] : [],
    },
  };
}

export default async function HaberDetayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { post, dataMode } = await findNewsPostBySlug(slug);

  if (dataMode === "supabase" && !post) {
    notFound();
  }

  return (
    <NewsDetailClient slug={slug} initialPost={post} dataMode={dataMode} />
  );
}
