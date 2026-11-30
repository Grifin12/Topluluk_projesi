"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ImageIcon, Lock, Phone, XCircle } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import {
  formatAgeMonths,
  getEnergyLevelLabel,
  getRehomingStatusMeta,
  getVaccineLabel,
} from "@/lib/formatters";
import { hasDangerousInjectionPattern } from "@/lib/security";
import { RehomingRequest } from "@/types/domain";

interface AdminRehomingRequestsSectionProps {
  isAdmin: boolean;
  onNotify: (msg: string) => void;
}

export function AdminRehomingRequestsSection({
  isAdmin,
  onNotify,
}: AdminRehomingRequestsSectionProps) {
  const { rehomingRequests, reviewRehomingRequest } = useDemoStore();
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});

  const clearCardError = (requestId: string) => {
    setCardErrors((prev) => {
      if (!prev[requestId]) return prev;
      const copy = { ...prev };
      delete copy[requestId];
      return copy;
    });
  };

  const handleReview = (
    req: RehomingRequest,
    nextStatus: "incelemede" | "yayinlandi" | "reddedildi"
  ) => {
    const rawNote =
      noteDrafts[req.id] !== undefined
        ? noteDrafts[req.id]
        : req.reviewerNote ?? "";
    const trimmedNote = rawNote.trim();

    if (trimmedNote && hasDangerousInjectionPattern(trimmedNote)) {
      const msg = "Değerlendirme notunda HTML/betik ifadelerine izin verilmez.";
      setCardErrors((prev) => ({ ...prev, [req.id]: msg }));
      onNotify(msg);
      return;
    }

    if (nextStatus === req.status && trimmedNote.length < 3) {
      const msg =
        "Notu kaydetmek için en az 3 karakterlik ön kontrol notu giriniz.";
      setCardErrors((prev) => ({ ...prev, [req.id]: msg }));
      onNotify(msg);
      return;
    }

    if (nextStatus === "reddedildi" && trimmedNote.length < 5) {
      const msg =
        "Talebi reddetmek için en az 5 karakterlik gerekçe notu giriniz.";
      setCardErrors((prev) => ({ ...prev, [req.id]: msg }));
      onNotify(msg);
      return;
    }

    clearCardError(req.id);
    const res = reviewRehomingRequest(
      req.id,
      nextStatus,
      noteDrafts[req.id] !== undefined ? trimmedNote : req.reviewerNote
    );
    if (!res.ok) {
      const msg = res.error ?? "İşlem gerçekleştirilemedi.";
      setCardErrors((prev) => ({ ...prev, [req.id]: msg }));
      onNotify(msg);
      return;
    }

    if (nextStatus === "yayinlandi") {
      const photoInfo =
        req.galleryUrls && req.galleryUrls.length > 0
          ? `${req.galleryUrls.length} fotoğraf aktarılarak `
          : "";
      const slugInfo = res.publishedSlug
        ? ` (/sahiplendirme/${res.publishedSlug})`
        : "";
      onNotify(
        `${req.animalName} ilanı onaylandı ve ${photoInfo}Sahiplendirme Kataloğuna yayınlandı${slugInfo}.`
      );
    } else if (nextStatus === "reddedildi") {
      onNotify(`${req.animalName} ilan talebi uygun görülmedi olarak işaretlendi.`);
    } else {
      onNotify(`${req.animalName} için ön inceleme notu kaydedildi.`);
    }
  };

  return (
    <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-[#141829]">
            Kullanıcılardan Gelen Sahiplendirme İlan Talepleri (
            {rehomingRequests.length})
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Kendi hayvanı veya kurtardığı can için yuva arayan üyelerin
            gönderdiği ilan talepleri. Onaylananlar doğrudan kataloğa eklenir.
          </p>
        </div>
        {!isAdmin && (
          <span className="text-xs text-[#7C2D12] bg-[#FFF4EB] border border-[#C2590C]/30 rounded-full px-3 py-1">
            Gönüllü rolü: Ön inceleme notu ekler; Yayına alma Admin yetkisindedir.
          </span>
        )}
      </div>

      {rehomingRequests.length === 0 ? (
        <p className="text-sm text-[#475569] py-6 text-center">
          Henüz kullanıcıdan gelen ilan talebi bulunmuyor.
        </p>
      ) : (
        <div className="space-y-4">
          {rehomingRequests.map((req) => {
            const meta = getRehomingStatusMeta(req.status);
            const noteVal =
              noteDrafts[req.id] !== undefined
                ? noteDrafts[req.id]
                : req.reviewerNote ?? "";

            return (
              <div
                key={req.id}
                className="rounded-xl border border-[#DDE3EE] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-base font-bold text-[#141829]">
                        {req.animalName}
                      </span>
                      <span className="font-mono-label text-xs text-[#242464]">
                        ({req.species === "kedi" ? "Kedi" : "Köpek"} ·{" "}
                        {formatAgeMonths(req.ageMonths)} ·{" "}
                        {req.gender === "disi" ? "Dişi" : "Erkek"})
                      </span>
                      {req.urgency === "acil" && (
                        <span className="rounded bg-[#FFF3E8] px-2 py-0.5 text-[10px] font-bold text-[#7C2D12]">
                          ACİL
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#475569] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>
                        İlan Sahibi: <strong>{req.ownerName}</strong> (
                        {req.ownerEmail})
                      </span>
                      {req.ownerPhone ? (
                        <a
                          href={`tel:${req.ownerPhone.replace(/[^\d+]/g, "")}`}
                          className="inline-flex items-center gap-1 font-mono-label font-semibold text-[#242464] underline hover:text-[#1A1A4E]"
                        >
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          <span>{req.ownerPhone}</span>
                        </a>
                      ) : (
                        req.status !== "incelemede" && (
                          <span className="text-[11px] text-[#475569]">
                            · Tel KVKK gereği gizlendi
                          </span>
                        )
                      )}
                      <span>· {req.locationNote}</span>
                    </p>
                  </div>

                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                </div>

                <div className="rounded-lg bg-[#F5F7FA] p-3 text-xs text-[#334155] space-y-1">
                  <p>
                    <strong>Neden:</strong> {req.rehomingReason}
                  </p>
                  <p>
                    <strong>Karakter / Hikaye:</strong> {req.temperamentSummary} —{" "}
                    {req.story}
                  </p>
                  <p>
                    <strong>Sağlık &amp; Profil:</strong>{" "}
                    {req.vaccines && req.vaccines.length > 0
                      ? req.vaccines.map(getVaccineLabel).join(", ")
                      : req.vaccinated
                      ? "Aşılı"
                      : "Aşı belirtilmedi"}{" "}
                    · {getEnergyLevelLabel(req.energyLevel)}
                    {req.hasMicrochip ? " · Mikroçipli" : ""}
                    {req.hasPassport ? " · Aşı Karneli" : ""}
                    {req.specialCareNote
                      ? ` · Bakım Notu: ${req.specialCareNote}`
                      : ""}
                  </p>
                </div>

                {req.galleryUrls && req.galleryUrls.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#242464] flex items-center gap-1.5">
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Taleple Yüklenen Fotoğraflar ({req.galleryUrls.length}{" "}
                        adet — onayda ilana aktarılır)
                      </span>
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {req.galleryUrls.map((src, idx) => (
                        <div
                          key={`${req.id}-photo-${idx}`}
                          className="relative overflow-hidden rounded-lg border border-[#DDE3EE] bg-white"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={src}
                            alt={`${req.animalName} talep fotoğrafı ${idx + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="h-20 w-full object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute top-1 left-1 rounded bg-[#242464] px-1.5 py-0.5 text-[9px] font-semibold text-white">
                              Kapak
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#475569] flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Fotoğraf yüklenmemiş (onaylanırsa varsayılan tür
                      illüstrasyonu atanır).
                    </span>
                  </p>
                )}

                {req.publishedAnimalSlug && (
                  <p className="text-xs">
                    Yayındaki İlan:{" "}
                    <Link
                      href={`/sahiplendirme/${req.publishedAnimalSlug}`}
                      className="font-semibold text-[#242464] underline"
                    >
                      /sahiplendirme/{req.publishedAnimalSlug}
                    </Link>
                  </p>
                )}

                <div className="space-y-1.5">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      maxLength={500}
                      aria-label={`${req.animalName} talebi için değerlendirme notu`}
                      aria-invalid={Boolean(cardErrors[req.id])}
                      aria-describedby={
                        cardErrors[req.id] ? `rehome-err-${req.id}` : undefined
                      }
                      value={noteVal}
                      onChange={(e) => {
                        clearCardError(req.id);
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }));
                      }}
                      placeholder="Gönüllü ön kontrol notu / ret gerekçesi (en az 5 karakter)..."
                      className={`flex-1 rounded-lg border px-3 py-1.5 text-xs ${
                        cardErrors[req.id]
                          ? "border-rose-500"
                          : "border-slate-300"
                      }`}
                    />
                    <button
                      type="button"
                      disabled={!isAdmin && req.status !== "incelemede"}
                      onClick={() => handleReview(req, req.status)}
                      className="rounded-lg border border-[#DDE3EE] bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#141829] hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Notu Kaydet
                    </button>
                  </div>
                  {cardErrors[req.id] && (
                    <p
                      id={`rehome-err-${req.id}`}
                      role="alert"
                      className="text-xs font-medium text-rose-600"
                    >
                      {cardErrors[req.id]}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!isAdmin || req.status === "yayinlandi"}
                    onClick={() => handleReview(req, "yayinlandi")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      !isAdmin || req.status === "yayinlandi"
                        ? "bg-slate-100 text-slate-500 cursor-not-allowed"
                        : "bg-[#242464] text-white hover:bg-[#1A1A4E]"
                    }`}
                  >
                    {!isAdmin ? (
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {req.status === "yayinlandi"
                        ? "Katalogda Yayında"
                        : "Onayla ve Kataloğa Yayınla"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!isAdmin || req.status === "reddedildi"}
                    onClick={() => handleReview(req, "reddedildi")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                      !isAdmin || req.status === "reddedildi"
                        ? "bg-slate-50 text-slate-500 border-slate-200 cursor-not-allowed"
                        : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                    }`}
                  >
                    {!isAdmin ? (
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Uygun Görülmedi</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
