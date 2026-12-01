"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Lock, Phone } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { getApplicationStatusMeta, getHousingLabel } from "@/lib/formatters";
import { ApplicationStatus } from "@/types/domain";

interface AdminApplicationsSectionProps {
  isAdmin: boolean;
  onNotify: (msg: string) => void;
}

export function AdminApplicationsSection({
  isAdmin,
  onNotify,
}: AdminApplicationsSectionProps) {
  const { applications, updateApplicationStatus } = useDemoStore();
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [statusFilter, setStatusFilter] = useState<"all" | ApplicationStatus>(
    "all"
  );

  const filteredApplications = useMemo(() => {
    if (statusFilter === "all") return applications;
    return applications.filter((app) => app.status === statusFilter);
  }, [applications, statusFilter]);

  const handleAppDecision = (appId: string, nextStatus: ApplicationStatus) => {
    const note = noteDrafts[appId];
    const res = updateApplicationStatus(appId, nextStatus, note);
    if (!res.ok) {
      onNotify(res.error ?? "Yetki hatası.");
      return;
    }
    onNotify(
      `Başvuru durumu "${getApplicationStatusMeta(nextStatus).label}" olarak güncellendi.`
    );
  };

  const handleSaveAppNoteOnly = (
    appId: string,
    currentStatus: ApplicationStatus
  ) => {
    const note = noteDrafts[appId] ?? "";
    const res = updateApplicationStatus(appId, currentStatus, note);
    if (!res.ok) {
      onNotify(res.error ?? "Değerlendirme notu kaydedilemedi.");
      return;
    }
    onNotify("Değerlendirme notu kaydedildi.");
  };

  return (
    <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#141829]">
            Gelen Sahiplendirme Başvuruları ({filteredApplications.length})
          </h2>
          {!isAdmin && (
            <p className="mt-1 text-xs text-[#7C2D12]">
              Gönüllü rolü: İnceleme &amp; Ön Görüşme planlayabilir; Kesin
              Onay/Red Admin yetkisindedir.
            </p>
          )}
        </div>

        {/* Duruma göre gruplanmış hızlı filtre */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: "Tümü" },
              { id: "inceleniyor", label: "İnceleniyor" },
              { id: "on_gorusme", label: "Ön Görüşme" },
              { id: "onaylandi", label: "Onaylanan" },
              { id: "reddedildi", label: "Uygun Görülmedi" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={statusFilter === f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                statusFilter === f.id
                  ? "bg-[#242464] text-white border-[#242464]"
                  : "bg-[#F5F7FA] text-[#334155] border-[#DDE3EE] hover:bg-slate-100"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filteredApplications.length === 0 ? (
        <p className="text-sm text-[#475569] py-6 text-center">
          Seçilen aşamada başvuru bulunmuyor.
        </p>
      ) : (
        <div className="space-y-4">
          {filteredApplications.map((app) => {
            const meta = getApplicationStatusMeta(app.status);
            const isFinalized =
              app.status === "onaylandi" || app.status === "reddedildi";
            const volunteerLocked = isFinalized && !isAdmin;
            const noteVal =
              noteDrafts[app.id] !== undefined
                ? noteDrafts[app.id]
                : app.reviewerNote ?? "";

            return (
              <div
                key={app.id}
                className="rounded-xl border border-[#DDE3EE] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm space-y-1">
                    <div>
                      <strong>{app.applicantName}</strong> ({app.applicantEmail})
                      {" · "}
                      <span className="text-xs text-[#475569]">
                        {getHousingLabel(app.housingType)}
                      </span>{" "}
                      →{" "}
                      <Link
                        href={`/sahiplendirme/${app.animalSlug}`}
                        className="font-semibold text-[#242464] underline"
                      >
                        {app.animalName}
                      </Link>
                    </div>
                    {app.applicantPhone ? (
                      <div className="flex items-center gap-1.5 text-xs text-[#334155]">
                        <Phone
                          className="h-3.5 w-3.5 text-[#242464]"
                          aria-hidden="true"
                        />
                        <span>Ön Görüşme Tel:</span>
                        <a
                          href={`tel:${app.applicantPhone.replace(/[^\d+]/g, "")}`}
                          className="font-mono-label font-semibold text-[#242464] underline hover:text-[#1A1A4E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#242464] rounded"
                        >
                          {app.applicantPhone}
                        </a>
                      </div>
                    ) : (
                      (app.status === "onaylandi" ||
                        app.status === "reddedildi") && (
                        <p className="text-[11px] text-[#475569]">
                          İletişim numarası karar sonrası KVKK gereği gizlendi.
                        </p>
                      )
                    )}
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                </div>

                <p className="text-xs text-[#334155]">{app.experienceNote}</p>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    maxLength={500}
                    disabled={volunteerLocked}
                    aria-label={`${app.applicantName} için değerlendirme notu`}
                    value={noteVal}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({
                        ...prev,
                        [app.id]: e.target.value,
                      }))
                    }
                    placeholder="Gönüllü / Kurul değerlendirme notu (üyenin Hesabım sayfasında görünür)..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    disabled={volunteerLocked}
                    onClick={() => handleSaveAppNoteOnly(app.id, app.status)}
                    className="rounded-lg border border-[#DDE3EE] bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#141829] hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Notu Kaydet
                  </button>
                </div>

                {volunteerLocked && (
                  <p className="text-[11px] text-[#475569] flex items-center gap-1.5">
                    <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>
                      Kesinleşmiş başvuru kararları ve notları gönüllü rolü
                      tarafından değiştirilemez (yalnızca Admin).
                    </span>
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs text-[#475569]">
                    Durum Güncelle:
                  </span>
                  {(
                    [
                      "inceleniyor",
                      "on_gorusme",
                      "onaylandi",
                      "reddedildi",
                    ] as ApplicationStatus[]
                  ).map((st) => {
                    const adminRequired =
                      st === "onaylandi" || st === "reddedildi";
                    const locked =
                      volunteerLocked || (adminRequired && !isAdmin);
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={locked}
                        onClick={() => handleAppDecision(app.id, st)}
                        title={
                          volunteerLocked
                            ? "Kesinleşmiş başvurular gönüllü tarafından değiştirilemez"
                            : locked
                            ? "Kesin karar yalnızca Yönetim Kurulu (Admin) yetkisindedir"
                            : undefined
                        }
                        className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium border ${
                          locked
                            ? "bg-slate-50 text-slate-500 border-slate-200 cursor-not-allowed"
                            : app.status === st
                            ? "bg-[#242464] text-white border-[#242464]"
                            : "bg-white text-[#334155] border-slate-300 hover:bg-[#F5F7FA]"
                        }`}
                      >
                        {locked && (
                          <Lock className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{getApplicationStatusMeta(st).label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
