import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { INITIAL_ANIMALS } from "@/data/mock-data";
import { siteConfig } from "@/config/site";
import { formatAgeMonths } from "@/lib/formatters";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ANIMAL_SELECT_COLUMNS,
  DbAnimalRow,
  mapAnimalRowToDomain,
} from "@/services/supabase-repository";
import { AnimalDetailClient } from "@/components/AnimalDetailClient";
import type { Animal, DataMode } from "@/types/domain";

async function findAnimalBySlug(slug: string): Promise<{
  animal: Animal | null;
  dataMode: DataMode;
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("animals")
        .select(ANIMAL_SELECT_COLUMNS)
        .eq("slug", slug)
        .maybeSingle<DbAnimalRow>();

      if (!error && data) {
        return { animal: mapAnimalRowToDomain(data), dataMode: "supabase" };
      }
      return { animal: null, dataMode: "supabase" };
    }
  }

  const localMatch = INITIAL_ANIMALS.find((a) => a.slug === slug) ?? null;
  return { animal: localMatch, dataMode: "local" };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { animal } = await findAnimalBySlug(slug);

  if (!animal) {
    return {
      title: "İlan Bulunamadı",
      description: `${siteConfig.fullName} sahiplendirme ilanı bulunamadı.`,
    };
  }

  const speciesLabel = animal.species === "kedi" ? "Kedi" : "Köpek";
  const description = `${animal.name} (${speciesLabel}, ${formatAgeMonths(
    animal.ageMonths
  )}): ${animal.temperamentSummary}`;

  return {
    title: `${animal.name} — ${speciesLabel} Sahiplendirme`,
    description,
    openGraph: {
      title: `${animal.name} | ${siteConfig.name}`,
      description,
      images: animal.imageUrl ? [{ url: animal.imageUrl, alt: animal.name }] : [],
    },
  };
}

export default async function AnimalDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { animal, dataMode } = await findAnimalBySlug(slug);

  if (dataMode === "supabase" && !animal) {
    notFound();
  }

  return (
    <AnimalDetailClient
      slug={slug}
      initialAnimal={animal}
      dataMode={dataMode}
    />
  );
}
