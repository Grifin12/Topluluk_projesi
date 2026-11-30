"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Filter,
  HeartHandshake,
  PawPrint,
  RotateCcw,
  Search,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { AnimalCard } from "@/components/AnimalCard";
import { RehomingRequestForm } from "@/components/RehomingRequestForm";
import { EnergyLevel } from "@/types/domain";

function AdoptionCatalogInner() {
  const { animals } = useDemoStore();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const ilanTabRef = useRef<HTMLButtonElement | null>(null);
  const talepTabRef = useRef<HTMLButtonElement | null>(null);

  const [catalogMode, setCatalogMode] = useState<"ilanlar" | "talep">(() =>
    searchParams.get("tab") === "talep" ? "talep" : "ilanlar"
  );
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [species, setSpecies] = useState<"all" | "kedi" | "kopek">(() => {
    const val = searchParams.get("species");
    return val === "kedi" || val === "kopek" ? val : "all";
  });
  const [gender, setGender] = useState<"all" | "disi" | "erkek">(() => {
    const val = searchParams.get("gender");
    return val === "disi" || val === "erkek" ? val : "all";
  });
  const [energyLevel, setEnergyLevel] = useState<"all" | EnergyLevel>(() => {
    const val = searchParams.get("energy");
    return val === "sakin" || val === "orta" || val === "hareketli"
      ? val
      : "all";
  });
  const [statusFilter, setStatusFilter] = useState<string>(() => {
    const val = searchParams.get("status");
    return val === "acil" ||
      val === "hazir" ||
      val === "tedavide" ||
      val === "all"
      ? val
      : "active";
  });
  const [sterilizedOnly, setSterilizedOnly] = useState(
    () => searchParams.get("sterilized") === "1"
  );
  const [catFriendlyOnly, setCatFriendlyOnly] = useState(
    () => searchParams.get("cat") === "1"
  );
  const [dogFriendlyOnly, setDogFriendlyOnly] = useState(
    () => searchParams.get("dog") === "1"
  );
  const [apartmentOnly, setApartmentOnly] = useState(
    () => searchParams.get("apartment") === "1"
  );

  // URL searchParams ile filtre ve sekme senkronizasyonu
  useEffect(() => {
    const params = new URLSearchParams();
    if (catalogMode === "talep") params.set("tab", "talep");
    if (query.trim()) params.set("q", query.trim());
    if (species !== "all") params.set("species", species);
    if (gender !== "all") params.set("gender", gender);
    if (energyLevel !== "all") params.set("energy", energyLevel);
    if (statusFilter !== "active") params.set("status", statusFilter);
    if (sterilizedOnly) params.set("sterilized", "1");
    if (catFriendlyOnly) params.set("cat", "1");
    if (dogFriendlyOnly) params.set("dog", "1");
    if (apartmentOnly) params.set("apartment", "1");

    const nextQs = params.toString();
    const currentQs = searchParams.toString();
    if (nextQs !== currentQs) {
      router.replace(nextQs ? `${pathname}?${nextQs}` : pathname, {
        scroll: false,
      });
    }
  }, [
    catalogMode,
    query,
    species,
    gender,
    energyLevel,
    statusFilter,
    sterilizedOnly,
    catFriendlyOnly,
    dogFriendlyOnly,
    apartmentOnly,
    pathname,
    router,
    searchParams,
  ]);

  const filtered = useMemo(() => {
    return animals.filter((item) => {
      if (statusFilter === "active" && item.status === "yuva_buldu") {
        return false;
      }
      if (
        statusFilter !== "all" &&
        statusFilter !== "active" &&
        item.status !== statusFilter
      ) {
        return false;
      }
      if (species !== "all" && item.species !== species) return false;
      if (gender !== "all" && item.gender !== gender) return false;
      if (
        energyLevel !== "all" &&
        (item.energyLevel ?? "orta") !== energyLevel
      ) {
        return false;
      }
      if (sterilizedOnly && !item.sterilized) return false;
      if (catFriendlyOnly && !item.catFriendly) return false;
      if (dogFriendlyOnly && !item.dogFriendly) return false;
      if (apartmentOnly && !item.apartmentFriendly) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay =
          `${item.name} ${item.temperamentSummary} ${item.story} ${item.locationNote}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    animals,
    query,
    species,
    gender,
    energyLevel,
    sterilizedOnly,
    catFriendlyOnly,
    dogFriendlyOnly,
    apartmentOnly,
    statusFilter,
  ]);

  const resetFilters = () => {
    setQuery("");
    setSpecies("all");
    setGender("all");
    setEnergyLevel("all");
    setSterilizedOnly(false);
    setCatFriendlyOnly(false);
    setDogFriendlyOnly(false);
    setApartmentOnly(false);
    setStatusFilter("active");
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    current: "ilanlar" | "talep"
  ) => {
    if (
      e.key !== "ArrowLeft" &&
      e.key !== "ArrowRight" &&
      e.key !== "Home" &&
      e.key !== "End"
    ) {
      return;
    }
    e.preventDefault();
    const next: "ilanlar" | "talep" =
      e.key === "Home"
        ? "ilanlar"
        : e.key === "End"
        ? "talep"
        : current === "ilanlar"
        ? "talep"
        : "ilanlar";
    setCatalogMode(next);
    if (next === "ilanlar") {
      ilanTabRef.current?.focus();
    } else {
      talepTabRef.current?.focus();
    }
  };

  return (
    <div className="space-y-8">
      {/* Entegre Sekme Seçici */}
      <div
        role="tablist"
        aria-label="Sahiplendirme işlemleri"
        className="inline-flex flex-wrap gap-2 rounded-xl border border-[#DDE3EE] bg-white p-1.5 shadow-xs"
      >
        <button
          ref={ilanTabRef}
          id="tab-catalog-ilanlar"
          type="button"
          role="tab"
          aria-selected={catalogMode === "ilanlar"}
          aria-controls="panel-catalog-ilanlar"
          tabIndex={catalogMode === "ilanlar" ? 0 : -1}
          onClick={() => setCatalogMode("ilanlar")}
          onKeyDown={(e) => handleTabKeyDown(e, "ilanlar")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            catalogMode === "ilanlar"
              ? "bg-[#242464] text-white"
              : "text-[#141829] hover:bg-[#F5F7FA]"
          }`}
        >
          <PawPrint className="h-4 w-4" aria-hidden="true" />
          <span>Yuva Bekleyen Dostlarımız ({animals.length})</span>
        </button>

        <button
          ref={talepTabRef}
          id="tab-catalog-talep"
          type="button"
          role="tab"
          aria-selected={catalogMode === "talep"}
          aria-controls="panel-catalog-talep"
          tabIndex={catalogMode === "talep" ? 0 : -1}
          onClick={() => setCatalogMode("talep")}
          onKeyDown={(e) => handleTabKeyDown(e, "talep")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            catalogMode === "talep"
              ? "bg-[#C2590C] text-white"
              : "text-[#141829] hover:bg-[#F5F7FA]"
          }`}
        >
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          <span>Kendi Hayvanım İçin Sahiplendirme Talebi Oluştur</span>
        </button>
      </div>

      {catalogMode === "talep" ? (
        <div
          id="panel-catalog-talep"
          role="tabpanel"
          aria-labelledby="tab-catalog-talep"
        >
          <RehomingRequestForm />
        </div>
      ) : (
        <div
          id="panel-catalog-ilanlar"
          role="tabpanel"
          aria-labelledby="tab-catalog-ilanlar"
          className="space-y-8"
        >
          {/* Filtreleme Çubuğu */}
          <section
            aria-label="Sahiplendirme filtreleri"
            className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2 text-[#141829] font-semibold">
                <Filter className="h-4 w-4 text-[#242464]" aria-hidden="true" />
                <span>Dostlarımızı Filtrele</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#242464]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Filtreleri Sıfırla</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label
                  htmlFor="search-animal"
                  className="block text-xs font-medium text-[#475569] mb-1"
                >
                  İsim veya Özellik Ara
                </label>
                <div className="relative">
                  <Search
                    className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="search-animal"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Örn. sakin, yavru, apartmana uygun..."
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-[#242464] focus:outline-none focus:ring-1 focus:ring-[#242464]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="filter-species"
                  className="block text-xs font-medium text-[#475569] mb-1"
                >
                  Tür
                </label>
                <select
                  id="filter-species"
                  value={species}
                  onChange={(e) =>
                    setSpecies(e.target.value as "all" | "kedi" | "kopek")
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#242464] focus:outline-none focus:ring-1 focus:ring-[#242464]"
                >
                  <option value="all">Tümü (Kedi &amp; Köpek)</option>
                  <option value="kedi">Yalnızca Kedi</option>
                  <option value="kopek">Yalnızca Köpek</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-gender"
                  className="block text-xs font-medium text-[#475569] mb-1"
                >
                  Cinsiyet
                </label>
                <select
                  id="filter-gender"
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as "all" | "disi" | "erkek")
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#242464] focus:outline-none focus:ring-1 focus:ring-[#242464]"
                >
                  <option value="all">Fark Etmez</option>
                  <option value="disi">Dişi</option>
                  <option value="erkek">Erkek</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-energy"
                  className="block text-xs font-medium text-[#475569] mb-1"
                >
                  Enerji Düzeyi
                </label>
                <select
                  id="filter-energy"
                  value={energyLevel}
                  onChange={(e) =>
                    setEnergyLevel(e.target.value as "all" | EnergyLevel)
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#242464] focus:outline-none focus:ring-1 focus:ring-[#242464]"
                >
                  <option value="all">Tüm Düzeyler</option>
                  <option value="sakin">Sakin</option>
                  <option value="orta">Orta Enerji</option>
                  <option value="hareketli">Hareketli / Oyuncu</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-status"
                  className="block text-xs font-medium text-[#475569] mb-1"
                >
                  İlan Durumu
                </label>
                <select
                  id="filter-status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#242464] focus:outline-none focus:ring-1 focus:ring-[#242464]"
                >
                  <option value="active">Yuva Bekleyenler</option>
                  <option value="acil">Yalnızca Acil Yuva</option>
                  <option value="hazir">Sahiplendirmeye Hazır</option>
                  <option value="tedavide">Tedavi Sürecinde</option>
                  <option value="all">Tümü (Yuvalananlar Dahil)</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-4 pt-3 border-t border-slate-100 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#141829]">
                <input
                  type="checkbox"
                  checked={sterilizedOnly}
                  onChange={(e) => setSterilizedOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#242464] focus:ring-[#242464]"
                />
                <span>Kısırlaştırılmış</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#141829]">
                <input
                  type="checkbox"
                  checked={catFriendlyOnly}
                  onChange={(e) => setCatFriendlyOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#242464] focus:ring-[#242464]"
                />
                <span>Kediyle Uyumlu</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#141829]">
                <input
                  type="checkbox"
                  checked={dogFriendlyOnly}
                  onChange={(e) => setDogFriendlyOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#242464] focus:ring-[#242464]"
                />
                <span>Köpekle Uyumlu</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#141829]">
                <input
                  type="checkbox"
                  checked={apartmentOnly}
                  onChange={(e) => setApartmentOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#242464] focus:ring-[#242464]"
                />
                <span>Apartman Yaşamına Uygun</span>
              </label>
            </div>
          </section>

          {/* Sonuç Sayısı */}
          <div className="flex items-center justify-between text-sm text-[#475569]">
            <span>
              Toplam{" "}
              <strong className="font-mono-label text-[#141829]">
                {filtered.length}
              </strong>{" "}
              dostumuz listeleniyor
            </span>
          </div>

          {/* Liste */}
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-base font-medium text-[#141829]">
                Seçtiğiniz kriterlere uygun dostumuz bulunamadı.
              </p>
              <p className="mt-1 text-sm text-[#475569]">
                Filtreleri gevşeterek diğer kampüs dostlarımızı
                inceleyebilirsiniz.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 min-h-11 rounded-lg bg-[#242464] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1A1A4E]"
              >
                Tüm İlanları Göster
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((animal) => (
                <AnimalCard key={animal.id} animal={animal} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AdoptionCatalog() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-[#475569]">
          Sahiplendirme kataloğu yükleniyor...
        </div>
      }
    >
      <AdoptionCatalogInner />
    </Suspense>
  );
}
