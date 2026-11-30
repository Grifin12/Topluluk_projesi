"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  HeartHandshake,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { formatAgeMonths, getAnimalStatusMeta } from "@/lib/formatters";
import { AdoptionApplicationForm } from "@/components/AdoptionApplicationForm";

export function StandaloneApplicationPage({
  initialAnimalSlug,
}: {
  initialAnimalSlug?: string;
}) {
  const { animals, isHydrated } = useDemoStore();

  const adoptableAnimals = useMemo(
    () => animals.filter((a) => a.status !== "yuva_buldu"),
    [animals]
  );

  const [selectedId, setSelectedId] = useState<string>("");

  const invalidSlugReason = useMemo(() => {
    if (!initialAnimalSlug || selectedId) return null;
    const matchedAdoptable = adoptableAnimals.find(
      (a) => a.slug === initialAnimalSlug
    );
    if (matchedAdoptable) return null;

    const matchedAdopted = animals.find(
      (a) => a.slug === initialAnimalSlug && a.status === "yuva_buldu"
    );
    if (matchedAdopted) {
      return `"${matchedAdopted.name}" ömürlük yuvasına kavuştuğu için başvuru alınamamaktadır. Aşağıdan başka bir dostumuzu seçebilirsiniz.`;
    }
    return `"${initialAnimalSlug}" bağlantısına ait aktif bir ilan bulunamadı. Lütfen aşağıdaki listeden sahiplenmek istediğiniz dostumuzu seçiniz.`;
  }, [initialAnimalSlug, selectedId, adoptableAnimals, animals]);

  const selectedAnimal = useMemo(() => {
    if (adoptableAnimals.length === 0) return null;
    if (selectedId) {
      const foundById = adoptableAnimals.find((a) => a.id === selectedId);
      if (foundById) return foundById;
    }
    if (initialAnimalSlug) {
      const foundBySlug = adoptableAnimals.find(
        (a) => a.slug === initialAnimalSlug
      );
      if (foundBySlug) return foundBySlug;
    }
    return adoptableAnimals[0];
  }, [adoptableAnimals, selectedId, initialAnimalSlug]);

  if (!isHydrated) {
    return (
      <div className="py-12 text-sm text-[#475569]">
        Sahiplendirme başvuru formu yükleniyor...
      </div>
    );
  }

  if (!selectedAnimal) {
    return (
      <div className="rounded-xl border border-[#DDE3EE] bg-white p-8 text-center space-y-3">
        <CheckCircle2
          className="h-8 w-8 text-[#242464] mx-auto"
          aria-hidden="true"
        />
        <h2 className="font-display text-xl font-bold text-[#141829]">
          Şu Anda Aktif İlan Bulunmuyor
        </h2>
        <p className="text-sm text-[#475569]">
          Tüm dostlarımız ömürlük yuvasına kavuştu. Yeni ilanları görmek için
          sahiplendirme kataloğunu takip edebilirsiniz.
        </p>
        <Link
          href="/sahiplendirme"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#242464] px-4 py-2 text-sm font-semibold text-white"
        >
          <span>İlan Kataloğuna Git</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const statusMeta = getAnimalStatusMeta(selectedAnimal.status);
  const compatTags = [
    selectedAnimal.catFriendly && "Kedi",
    selectedAnimal.dogFriendly && "Köpek",
    selectedAnimal.apartmentFriendly && "Apartman",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-8">
      {invalidSlugReason && (
        <div
          role="alert"
          className="rounded-xl border border-[#C2590C]/35 bg-[#FFF4EB] p-4 flex items-start gap-3 text-sm text-[#7C2D12]"
        >
          <AlertTriangle
            className="h-5 w-5 text-[#C2590C] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p>{invalidSlugReason}</p>
        </div>
      )}

      {/* 3 Adımlı Süreç Özeti */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            step: "01",
            title: "Dostumuzu Seçin",
            desc: "Aşağıdaki listeden sahiplenmek istediğiniz kedi veya köpeği belirleyin.",
          },
          {
            step: "02",
            title: "Ön Başvuruyu İletin",
            desc: "Yaşam alanı ve bakım deneyiminizi paylaşın (T.C. kimlik no istenmez).",
          },
          {
            step: "03",
            title: "Ön Görüşme & Takip",
            desc: "Başvuru durumunuzu Hesabım sayfasından adım adım takip edin.",
          },
        ].map((item) => (
          <div
            key={item.step}
            className="rounded-xl border border-[#DDE3EE] bg-white p-4 flex items-start gap-3"
          >
            <span className="font-mono-label flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#242464]/10 text-xs font-bold text-[#242464]">
              {item.step}
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#141829]">{item.title}</h2>
              <p className="text-xs text-[#475569] mt-0.5">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Sol: Hayvan Seçimi & Önizleme | Sağ: Ön Başvuru Formu */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <HeartHandshake
                className="h-5 w-5 text-[#C2590C]"
                aria-hidden="true"
              />
              <label
                htmlFor="select-adoptable-animal"
                className="font-display text-base font-bold text-[#141829]"
              >
                Başvuru Yapılacak Dostumuz
              </label>
            </div>

            <select
              id="select-adoptable-animal"
              value={selectedAnimal.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-lg border border-[#242464]/40 bg-[#F5F7FA] px-3 py-2.5 text-sm font-semibold text-[#141829] focus:border-[#242464] focus:outline-none"
            >
              {adoptableAnimals.map((ani) => (
                <option key={ani.id} value={ani.id}>
                  {ani.name} — {ani.species === "kedi" ? "Kedi" : "Köpek"} (
                  {formatAgeMonths(ani.ageMonths)})
                </option>
              ))}
            </select>

            {/* Seçili Hayvan 4:3 Görsel ve 4 Etiket Özeti */}
            <div className="overflow-hidden rounded-xl border border-[#DDE3EE] bg-[#F5F7FA]">
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src={selectedAnimal.imageUrl}
                  alt={selectedAnimal.name}
                  width={400}
                  height={300}
                  className="h-full w-full object-cover"
                />
                <span
                  className={`absolute top-3 left-3 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                >
                  {statusMeta.label}
                </span>
              </div>

              <div className="p-4 bg-white space-y-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-xl font-bold text-[#141829]">
                    {selectedAnimal.name}
                  </h3>
                  <span className="font-mono-label text-xs font-medium text-[#242464]">
                    {selectedAnimal.gender === "disi" ? "Dişi" : "Erkek"}
                  </span>
                </div>

                <p className="text-xs text-[#475569]">
                  {selectedAnimal.temperamentSummary}
                </p>

                <dl className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[#DDE3EE]">
                  <div className="rounded bg-[#F5F7FA] p-2">
                    <dt className="font-mono-label text-[10px] uppercase text-[#475569]">
                      Yaş
                    </dt>
                    <dd className="font-semibold text-[#141829]">
                      {formatAgeMonths(selectedAnimal.ageMonths)}
                    </dd>
                  </div>
                  <div className="rounded bg-[#F5F7FA] p-2">
                    <dt className="font-mono-label text-[10px] uppercase text-[#475569]">
                      Boyut
                    </dt>
                    <dd className="font-semibold text-[#141829] truncate">
                      {selectedAnimal.sizeLabel}
                    </dd>
                  </div>
                  <div className="rounded bg-[#F5F7FA] p-2">
                    <dt className="font-mono-label text-[10px] uppercase text-[#475569]">
                      Kısırlaştırma
                    </dt>
                    <dd className="font-semibold text-[#141829]">
                      {selectedAnimal.sterilized
                        ? "Kısırlaştırılmış"
                        : selectedAnimal.ageMonths < 12
                        ? "Takipli (Yavru)"
                        : "Kısırlaştırma Takipli"}
                    </dd>
                  </div>
                  <div className="rounded bg-[#F5F7FA] p-2">
                    <dt className="font-mono-label text-[10px] uppercase text-[#475569]">
                      Uyum
                    </dt>
                    <dd className="font-semibold text-[#141829] truncate">
                      {compatTags || "Bireysel Yuva"}
                    </dd>
                  </div>
                </dl>

                <Link
                  href={`/sahiplendirme/${selectedAnimal.slug}`}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-[#242464]/30 px-3 py-2 text-xs font-semibold text-[#242464] hover:bg-[#242464]/5"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{selectedAnimal.name} Tam Profilini İncele</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-4 flex items-start gap-2.5 text-xs text-[#334155]">
            <ClipboardCheck
              className="h-4 w-4 text-[#242464] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p>
              Başvurunuzu gönderdikten sonra{" "}
              <Link
                href="/hesabim"
                className="font-semibold text-[#242464] underline"
              >
                Hesabım
              </Link>{" "}
              ekranından inceleme ve ön görüşme aşamalarını takip edebilirsiniz.
            </p>
          </div>
        </aside>

        <div className="lg:col-span-7">
          <AdoptionApplicationForm
            key={selectedAnimal.id}
            animal={selectedAnimal}
          />
        </div>
      </div>
    </div>
  );
}
