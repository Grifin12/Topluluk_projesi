import type { MetadataRoute } from "next";
import { INITIAL_ANIMALS, NEWS_POSTS } from "@/data/mock-data";
import { getSiteUrl } from "@/lib/site-url";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const STATIC_ROUTES = [
  "",
  "/sahiplendirme",
  "/sahiplendirme-basvurusu",
  "/sahiplendirme-talebi",
  "/barinagimiz",
  "/bagis",
  "/haberler",
  "/hakkimizda",
  "/iletisim",
  "/kvkk",
  "/giris",
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = await getSiteUrl();
  const now = new Date();

  let animalSlugs: string[] = [];
  let newsSlugs: string[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const [animalsRes, newsRes] = await Promise.all([
          supabase
            .from("animals")
            .select("slug")
            .neq("status", "taslak"),
          supabase
            .from("news_posts")
            .select("slug")
            .eq("is_published", true),
        ]);

        if (!animalsRes.error && Array.isArray(animalsRes.data)) {
          animalSlugs = animalsRes.data
            .map((row) => String(row.slug ?? ""))
            .filter(Boolean);
        }
        if (!newsRes.error && Array.isArray(newsRes.data)) {
          newsSlugs = newsRes.data
            .map((row) => String(row.slug ?? ""))
            .filter(Boolean);
        }
      }
    } catch {
      // Supabase erişilemediğinde Phase 1 örnek verilerini sızdırma; yalnızca statik rotaları döndür.
    }
  } else {
    animalSlugs = INITIAL_ANIMALS.filter(
      (a) => a.status !== "yuva_buldu"
    ).map((a) => a.slug);
    newsSlugs = NEWS_POSTS.map((n) => n.slug);
  }

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" || route === "/sahiplendirme" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : route === "/sahiplendirme" ? 0.9 : 0.7,
  }));

  const animalEntries: MetadataRoute.Sitemap = animalSlugs.map((slug) => ({
    url: `${baseUrl}/sahiplendirme/${slug}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const newsEntries: MetadataRoute.Sitemap = newsSlugs.map((slug) => ({
    url: `${baseUrl}/haberler/${slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticEntries, ...animalEntries, ...newsEntries];
}
