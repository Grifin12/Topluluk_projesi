"use client";

import React, { useId } from "react";
import { VACCINE_OPTIONS } from "@/lib/formatters";
import { AnimalSpecies, EnergyLevel, VaccineKey } from "@/types/domain";

interface AnimalHealthFieldsProps {
  species: AnimalSpecies;
  sterilized: boolean;
  onSterilizedChange: (val: boolean) => void;
  vaccines: VaccineKey[];
  onVaccinesChange: (next: VaccineKey[]) => void;
  hasMicrochip: boolean;
  onHasMicrochipChange: (val: boolean) => void;
  hasPassport: boolean;
  onHasPassportChange: (val: boolean) => void;
  energyLevel: EnergyLevel;
  onEnergyLevelChange: (val: EnergyLevel) => void;
  specialCareNote: string;
  onSpecialCareNoteChange: (val: string) => void;
  catFriendly: boolean;
  onCatFriendlyChange: (val: boolean) => void;
  dogFriendly: boolean;
  onDogFriendlyChange: (val: boolean) => void;
  apartmentFriendly: boolean;
  onApartmentFriendlyChange: (val: boolean) => void;
  specialCareError?: string;
}

export function AnimalHealthFields({
  species,
  sterilized,
  onSterilizedChange,
  vaccines,
  onVaccinesChange,
  hasMicrochip,
  onHasMicrochipChange,
  hasPassport,
  onHasPassportChange,
  energyLevel,
  onEnergyLevelChange,
  specialCareNote,
  onSpecialCareNoteChange,
  catFriendly,
  onCatFriendlyChange,
  dogFriendly,
  onDogFriendlyChange,
  apartmentFriendly,
  onApartmentFriendlyChange,
  specialCareError,
}: AnimalHealthFieldsProps) {
  const energySelectId = useId();
  const specialCareInputId = useId();
  const specialCareErrorId = useId();

  const toggleVaccine = (key: VaccineKey) => {
    if (vaccines.includes(key)) {
      onVaccinesChange(vaccines.filter((v) => v !== key));
    } else {
      onVaccinesChange([...vaccines, key]);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-[#DDE3EE] bg-[#F5F7FA]/80 p-4">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#141829]">
          Aşı Durumu (Yapılanları seçiniz)
        </p>
        <div className="flex flex-wrap gap-2">
          {VACCINE_OPTIONS.map((opt) => {
            const active = vaccines.includes(opt.key);
            const isSpeciesMatch =
              !opt.speciesHint || opt.speciesHint === species;
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleVaccine(opt.key)}
                className={`min-h-9 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#242464] bg-[#242464] text-white"
                    : isSpeciesMatch
                    ? "border-[#DDE3EE] bg-white text-[#141829] hover:border-[#242464]/50"
                    : "border-[#DDE3EE]/60 bg-white/60 text-[#475569]"
                }`}
              >
                {opt.label}
                {opt.speciesHint === "kedi"
                  ? " · Kedi"
                  : opt.speciesHint === "kopek"
                  ? " · Köpek"
                  : ""}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#DDE3EE] text-xs text-[#334155]">
        <label className="inline-flex min-h-8 items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={sterilized}
            onChange={(e) => onSterilizedChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#242464]"
          />
          <span>Kısırlaştırılmış</span>
        </label>
        <label className="inline-flex min-h-8 items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={hasMicrochip}
            onChange={(e) => onHasMicrochipChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#242464]"
          />
          <span>Mikroçipli</span>
        </label>
        <label className="inline-flex min-h-8 items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={hasPassport}
            onChange={(e) => onHasPassportChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#242464]"
          />
          <span>Aşı Karneli / Pasaportlu</span>
        </label>
        <label className="inline-flex min-h-8 items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={catFriendly}
            onChange={(e) => onCatFriendlyChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#242464]"
          />
          <span>Kediyle Uyumlu</span>
        </label>
        <label className="inline-flex min-h-8 items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={dogFriendly}
            onChange={(e) => onDogFriendlyChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#242464]"
          />
          <span>Köpekle Uyumlu</span>
        </label>
        <label className="inline-flex min-h-8 items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={apartmentFriendly}
            onChange={(e) => onApartmentFriendlyChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#242464]"
          />
          <span>Apartmana Uygun</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-[#DDE3EE]">
        <div className="sm:col-span-4">
          <label
            htmlFor={energySelectId}
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Enerji Düzeyi
          </label>
          <select
            id={energySelectId}
            value={energyLevel}
            onChange={(e) => onEnergyLevelChange(e.target.value as EnergyLevel)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#141829]"
          >
            <option value="sakin">Sakin</option>
            <option value="orta">Orta Enerji</option>
            <option value="hareketli">Hareketli / Oyuncu</option>
          </select>
        </div>

        <div className="sm:col-span-8">
          <label
            htmlFor={specialCareInputId}
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Özel Bakım / İlaç Notu (Varsa)
          </label>
          <input
            id={specialCareInputId}
            type="text"
            maxLength={240}
            value={specialCareNote}
            onChange={(e) => onSpecialCareNoteChange(e.target.value)}
            aria-invalid={Boolean(specialCareError)}
            aria-describedby={specialCareError ? specialCareErrorId : undefined}
            placeholder="Örn. Haftalık kulak damlası takibi veya hassas mide maması..."
            className={`w-full rounded-lg border bg-white px-3 py-2 text-xs ${
              specialCareError ? "border-rose-500" : "border-slate-300"
            }`}
          />
          {specialCareError && (
            <p
              id={specialCareErrorId}
              role="alert"
              className="mt-1 text-xs text-rose-600"
            >
              {specialCareError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
