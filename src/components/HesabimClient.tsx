"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Download,
  FileCheck2,
  HeartHandshake,
  Lock,
  Settings2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import {
  formatAgeMonths,
  getApplicationStatusMeta,
  getHousingLabel,
  getRehomingStatusMeta,
  getRoleLabel,
} from "@/lib/formatters";
import { kvkkDeletionRequestSchema } from "@/lib/schemas/forms";
import { AccountSettingsSection } from "@/components/AccountSettingsSection";

type AccountTabId = "basvurular" | "ayarlar" | "kvkk";

const ACCOUNT_TABS: readonly AccountTabId[] = [
  "basvurular",
  "ayarlar",
  "kvkk",
];

export function HesabimClient() {
  const {
    currentUser,
    applications,
    rehomingRequests,
    kvkkRequests,
    appPreferences,
    storageWarning,
    isHydrated,
    logout,
    withdrawApplication,
    createKvkkDeletionRequest,
    recordKvkkExportLog,
  } = useDemoStore();

  const [activeTab, setActiveTab] = useState<AccountTabId>("basvurular");
  const [exportNotice, setExportNotice] = useState(false);

  const [confirmWithdrawId, setConfirmWithdrawId] = useState<string | null>(
    null
  );
  const [withdrawFeedback, setWithdrawFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);

  const [showKvkkConfirm, setShowKvkkConfirm] = useState(false);
  const [kvkkReason, setKvkkReason] = useState("");
  const [kvkkError, setKvkkError] = useState<string | null>(null);
  const [kvkkSubmitting, setKvkkSubmitting] = useState(false);
  const [kvkkSuccess, setKvkkSuccess] = useState(false);

  const tabRefs = useRef<Record<AccountTabId, HTMLButtonElement | null>>({
    basvurular: null,
    ayarlar: null,
    kvkk: null,
  });

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    current: AccountTabId
  ) => {
    const idx = ACCOUNT_TABS.indexOf(current);
    let nextIdx = idx;
    if (e.key === "ArrowRight") {
      nextIdx = (idx + 1) % ACCOUNT_TABS.length;
    } else if (e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + ACCOUNT_TABS.length) % ACCOUNT_TABS.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = ACCOUNT_TABS.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    const nextTab = ACCOUNT_TABS[nextIdx];
    setActiveTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-sm text-[#475569]">
        Hesap bilgileri yükleniyor...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <Lock className="h-8 w-8 text-[#C2590C] mx-auto" aria-hidden="true" />
        <h1 className="font-display text-2xl font-bold text-[#141829]">
          Üye Paneline Erişim İçin Giriş Yapın
        </h1>
        <p className="text-sm text-[#475569]">
          Başvurularınızı takip etmek ve KVKK veri haklarınızı görüntülemek için
          üye girişi yapabilirsiniz.
        </p>
        <Link
          href="/giris"
          className="inline-flex min-h-11 items-center rounded-lg bg-[#242464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1A1A4E]"
        >
          Giriş Ekranına Git
        </Link>
      </div>
    );
  }

  const myApplications = applications.filter(
    (app) => app.applicantId === currentUser.id
  );
  const myRehomingRequests = rehomingRequests.filter(
    (req) => req.requesterId === currentUser.id
  );
  const myKvkkRequests = kvkkRequests.filter(
    (req) => req.userId === currentUser.id
  );
  const hasPendingDeletion = myKvkkRequests.some(
    (req) => req.status === "beklemede"
  );

  const handleDownloadJson = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      kvkkNotice:
        "6698 sayılı KVKK Md. 11 kapsamında üye veri dışa aktarımı (şifre içermez).",
      profile: {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        phone: currentUser.phone ?? null,
        department: currentUser.department ?? null,
        role: currentUser.role,
        preferences: currentUser.preferences ?? appPreferences,
      },
      adoptionApplications: myApplications,
      rehomingRequests: myRehomingRequests,
      kvkkDeletionRequests: myKvkkRequests,
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `egehht-verilerim-${currentUser.id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportNotice(true);
    recordKvkkExportLog();
  };

  const handleWithdraw = async (applicationId: string) => {
    setWithdrawingId(applicationId);
    setWithdrawFeedback(null);
    try {
      const res = await withdrawApplication(applicationId);
      if (res.ok) {
        setWithdrawFeedback({
          ok: true,
          message: "Başvurunuz başarıyla geri çekildi.",
        });
        setConfirmWithdrawId(null);
      } else {
        setWithdrawFeedback({
          ok: false,
          message: res.error ?? "Başvuru geri çekilemedi.",
        });
      }
    } finally {
      setWithdrawingId(null);
    }
  };

  const handleCreateKvkkDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = kvkkDeletionRequestSchema.safeParse({
      reason: kvkkReason.trim() ? kvkkReason : undefined,
    });
    if (!parsed.success) {
      setKvkkError(parsed.error.issues[0]?.message ?? "Geçersiz gerekçe.");
      return;
    }
    setKvkkSubmitting(true);
    setKvkkError(null);
    try {
      const res = await createKvkkDeletionRequest(parsed.data.reason);
      if (!res.ok) {
        setKvkkError(res.error ?? "Silme talebi oluşturulamadı.");
        return;
      }
      setKvkkSuccess(true);
      setShowKvkkConfirm(false);
      setKvkkReason("");
    } finally {
      setKvkkSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DDE3EE] pb-6">
        <div className="min-w-0">
          <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
            Üye Paneli
          </span>
          <h1 className="font-display text-3xl font-bold text-[#141829] mt-1 break-words">
            Hoş Geldiniz, {currentUser.name}
          </h1>
          <p className="text-sm text-[#475569]">
            {getRoleLabel(currentUser.role)} · {currentUser.email}
            {currentUser.phone ? ` · ${currentUser.phone}` : ""}
            {currentUser.department ? ` · ${currentUser.department}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/sahiplendirme"
            className="inline-flex min-h-11 items-center rounded-lg bg-[#C2590C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9E4608]"
          >
            Yeni İlan İncele
          </Link>
          <button
            type="button"
            onClick={logout}
            className="inline-flex min-h-11 items-center rounded-lg border border-[#DDE3EE] bg-white px-4 py-2 text-xs font-semibold text-[#141829] hover:bg-[#F5F7FA]"
          >
            Çıkış
          </button>
        </div>
      </header>

      {storageWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-2.5 text-xs text-amber-900"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{storageWarning}</p>
        </div>
      )}

      {/* Hesabım Sekmeleri */}
      <div
        role="tablist"
        aria-label="Hesabım bölümleri"
        className="flex flex-wrap gap-2 rounded-xl border border-[#DDE3EE] bg-white p-1.5 shadow-xs w-fit"
      >
        <button
          ref={(el) => {
            tabRefs.current.basvurular = el;
          }}
          id="tab-hesabim-basvurular"
          type="button"
          role="tab"
          aria-selected={activeTab === "basvurular"}
          aria-controls="panel-hesabim-basvurular"
          tabIndex={activeTab === "basvurular" ? 0 : -1}
          onClick={() => setActiveTab("basvurular")}
          onKeyDown={(e) => handleTabKeyDown(e, "basvurular")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            activeTab === "basvurular"
              ? "bg-[#242464] text-white"
              : "text-[#141829] hover:bg-[#F5F7FA]"
          }`}
        >
          <FileCheck2 className="h-4 w-4" aria-hidden="true" />
          <span>
            Başvurularım ({myApplications.length + myRehomingRequests.length})
          </span>
        </button>

        <button
          ref={(el) => {
            tabRefs.current.ayarlar = el;
          }}
          id="tab-hesabim-ayarlar"
          type="button"
          role="tab"
          aria-selected={activeTab === "ayarlar"}
          aria-controls="panel-hesabim-ayarlar"
          tabIndex={activeTab === "ayarlar" ? 0 : -1}
          onClick={() => setActiveTab("ayarlar")}
          onKeyDown={(e) => handleTabKeyDown(e, "ayarlar")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            activeTab === "ayarlar"
              ? "bg-[#242464] text-white"
              : "text-[#141829] hover:bg-[#F5F7FA]"
          }`}
        >
          <Settings2 className="h-4 w-4" aria-hidden="true" />
          <span>Profil &amp; Erişilebilirlik Ayarları</span>
        </button>

        <button
          ref={(el) => {
            tabRefs.current.kvkk = el;
          }}
          id="tab-hesabim-kvkk"
          type="button"
          role="tab"
          aria-selected={activeTab === "kvkk"}
          aria-controls="panel-hesabim-kvkk"
          tabIndex={activeTab === "kvkk" ? 0 : -1}
          onClick={() => setActiveTab("kvkk")}
          onKeyDown={(e) => handleTabKeyDown(e, "kvkk")}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            activeTab === "kvkk"
              ? "bg-[#242464] text-white"
              : "text-[#141829] hover:bg-[#F5F7FA]"
          }`}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>KVKK Veri Haklarım</span>
        </button>
      </div>

      {activeTab === "ayarlar" && (
        <div
          id="panel-hesabim-ayarlar"
          role="tabpanel"
          aria-labelledby="tab-hesabim-ayarlar"
        >
          <AccountSettingsSection />
        </div>
      )}

      {activeTab === "basvurular" && (
        <div
          id="panel-hesabim-basvurular"
          role="tabpanel"
          aria-labelledby="tab-hesabim-basvurular"
          className="space-y-8"
        >
          {withdrawFeedback && (
            <div
              role={withdrawFeedback.ok ? "status" : "alert"}
              className={`rounded-lg border px-4 py-3 text-xs font-medium ${
                withdrawFeedback.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              {withdrawFeedback.message}
            </div>
          )}

          {/* Sahiplendirme Başvurularım */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <FileCheck2
                className="h-5 w-5 text-[#242464]"
                aria-hidden="true"
              />
              <h2 className="font-display text-xl font-bold text-[#141829]">
                Sahiplendirme Başvurularım ({myApplications.length})
              </h2>
            </div>

            {myApplications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-[#475569]">
                Henüz sahiplendirme başvurunuz bulunmuyor.{" "}
                <Link
                  href="/sahiplendirme"
                  className="text-[#242464] underline font-semibold"
                >
                  İlanları inceleyerek başvuru yapabilirsiniz.
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {myApplications.map((app) => {
                  const meta = getApplicationStatusMeta(app.status);
                  const canWithdraw = app.status === "inceleniyor";
                  const isConfirming = confirmWithdrawId === app.id;
                  return (
                    <article
                      key={app.id}
                      className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <Link
                            href={`/sahiplendirme/${app.animalSlug}`}
                            className="font-display text-lg font-bold text-[#141829] hover:text-[#242464]"
                          >
                            {app.animalName}
                          </Link>
                          <span className="ml-2 font-mono-label text-xs text-slate-600">
                            #{app.id}
                          </span>
                        </div>
                        <span
                          className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569]">
                        Başvuru Tarihi: {app.createdAt} · Yaşam Alanı:{" "}
                        {getHousingLabel(app.housingType)}
                      </p>
                      <p className="text-sm text-[#334155]">
                        {app.experienceNote}
                      </p>
                      {app.reviewerNote && (
                        <div className="rounded-lg bg-[#242464]/5 border border-[#242464]/20 p-3 text-xs text-[#141829]">
                          <strong>Gönüllü Değerlendirme Notu:</strong>{" "}
                          {app.reviewerNote}
                        </div>
                      )}

                      {canWithdraw && (
                        <div className="pt-2 border-t border-[#DDE3EE] flex flex-wrap items-center justify-end gap-2">
                          {isConfirming ? (
                            <>
                              <span className="text-xs text-[#475569]">
                                Başvurunuz kalıcı olarak geri çekilsin mi?
                              </span>
                              <button
                                type="button"
                                disabled={withdrawingId === app.id}
                                onClick={() => handleWithdraw(app.id)}
                                className="min-h-10 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                              >
                                {withdrawingId === app.id
                                  ? "İşleniyor..."
                                  : "Evet, Geri Çek"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmWithdrawId(null)}
                                className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#334155] hover:bg-slate-50"
                              >
                                Vazgeç
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmWithdrawId(app.id)}
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Başvuruyu Geri Çek</span>
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Kendi Hayvanım İçin Oluşturduğum Sahiplendirme İlan Talepleri */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartHandshake
                  className="h-5 w-5 text-[#C2590C]"
                  aria-hidden="true"
                />
                <h2 className="font-display text-xl font-bold text-[#141829]">
                  Sahiplendirme İlan Taleplerim ({myRehomingRequests.length})
                </h2>
              </div>
              <Link
                href="/sahiplendirme-talebi"
                className="text-xs font-semibold text-[#C2590C] hover:underline"
              >
                + Yeni Sahiplendirme Talebi Oluştur
              </Link>
            </div>

            {myRehomingRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-[#475569]">
                Kendi hayvanınız veya kurtardığınız bir can için oluşturulmuş
                sahiplendirme talebiniz yok.{" "}
                <Link
                  href="/sahiplendirme-talebi"
                  className="text-[#242464] underline font-semibold"
                >
                  Buradan ilan talebi oluşturabilirsiniz.
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {myRehomingRequests.map((req) => {
                  const meta = getRehomingStatusMeta(req.status);
                  return (
                    <article
                      key={req.id}
                      className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-display text-lg font-bold text-[#141829]">
                            {req.animalName}
                          </span>
                          <span className="ml-2 font-mono-label text-xs text-slate-600">
                            {req.species === "kedi" ? "Kedi" : "Köpek"} ·{" "}
                            {formatAgeMonths(req.ageMonths)} · #{req.id}
                          </span>
                        </div>
                        <span
                          className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569]">
                        Talep Tarihi: {req.createdAt} · Konum:{" "}
                        {req.locationNote}
                      </p>
                      <p className="text-sm text-[#334155]">
                        {req.rehomingReason}
                      </p>
                      {req.publishedAnimalSlug && (
                        <p className="text-xs">
                          Yayındaki İlan:{" "}
                          <Link
                            href={`/sahiplendirme/${req.publishedAnimalSlug}`}
                            className="font-semibold text-[#242464] underline"
                          >
                            Katalog Sayfasını Gör
                          </Link>
                        </p>
                      )}
                      {req.reviewerNote && (
                        <div className="rounded-lg bg-[#242464]/5 border border-[#242464]/20 p-3 text-xs text-[#141829]">
                          <strong>Gönüllü Değerlendirme Notu:</strong>{" "}
                          {req.reviewerNote}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === "kvkk" && (
        <div
          id="panel-hesabim-kvkk"
          role="tabpanel"
          aria-labelledby="tab-hesabim-kvkk"
        >
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#141829]">
                KVKK Kapsamındaki Veri Haklarım (6698 Sayılı Kanun)
              </h2>
              <p className="text-xs text-[#475569] mt-1">
                Üye olarak sistemde tutulan profil, tercih ve başvuru
                verilerinizi JSON dosyası olarak indirebilir veya Md. 7 / 11
                kapsamında kalıcı silme talebi oluşturabilirsiniz.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#141829] hover:bg-slate-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Verilerimi JSON Olarak İndir</span>
              </button>

              {!hasPendingDeletion && !showKvkkConfirm && (
                <button
                  type="button"
                  onClick={() => {
                    setShowKvkkConfirm(true);
                    setKvkkSuccess(false);
                    setKvkkError(null);
                  }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Hesap &amp; Veri Silme Talebi Oluştur</span>
                </button>
              )}
            </div>

            {exportNotice && (
              <p role="status" className="text-xs text-emerald-700 font-medium">
                {myApplications.length} başvuru, {myRehomingRequests.length}{" "}
                ilan talebi ve güncel profil tercihleriniz JSON dosyası olarak
                indirildi.
              </p>
            )}

            {showKvkkConfirm && (
              <form
                onSubmit={handleCreateKvkkDeletion}
                className="rounded-xl border border-rose-200 bg-rose-50 p-4 space-y-3"
              >
                <p className="text-xs font-bold text-rose-900">
                  Hesap ve Kişisel Veri Silme Talebi Onayı (KVKK Md. 7 &amp; 11)
                </p>
                <p className="text-xs text-rose-900/90">
                  Bu işlem kaydını oluşturduğunuzda talebiniz yönetim kurulu
                  denetimine iletilir ve yasal süre (30 gün) içinde işleme
                  alınır.
                </p>
                <div>
                  <label
                    htmlFor="kvkk-delete-reason"
                    className="block text-xs font-medium text-rose-950 mb-1"
                  >
                    Gerekçe / Açıklama (Opsiyonel)
                  </label>
                  <textarea
                    id="kvkk-delete-reason"
                    rows={2}
                    maxLength={300}
                    value={kvkkReason}
                    onChange={(e) => setKvkkReason(e.target.value)}
                    aria-invalid={Boolean(kvkkError)}
                    aria-describedby={kvkkError ? "kvkk-reason-error" : undefined}
                    placeholder="İsterseniz silme talebinizle ilgili kısa bir not ekleyebilirsiniz..."
                    className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs text-[#141829]"
                  />
                  {kvkkError && (
                    <p
                      id="kvkk-reason-error"
                      role="alert"
                      className="mt-1 text-xs text-rose-700 font-medium"
                    >
                      {kvkkError}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={kvkkSubmitting}
                    className="min-h-10 rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
                  >
                    {kvkkSubmitting
                      ? "Talep Kaydediliyor..."
                      : "Evet, Silme Talebini Onayla"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowKvkkConfirm(false);
                      setKvkkError(null);
                    }}
                    className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-[#334155] hover:bg-slate-50"
                  >
                    Vazgeç
                  </button>
                </div>
              </form>
            )}

            {kvkkSuccess && (
              <p role="status" className="text-xs text-amber-800 font-medium">
                KVKK Md. 7/11 kapsamındaki silme talebiniz kalıcı olarak
                kaydedildi ve 30 gün yasal süre içinde işlenmek üzere yönetime
                iletildi.
              </p>
            )}

            {myKvkkRequests.length > 0 && (
              <div className="border-t border-[#DDE3EE] pt-4 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#242464] font-mono-label">
                  Kayıtlı Silme Talepleriniz ({myKvkkRequests.length})
                </h3>
                <div className="space-y-2">
                  {myKvkkRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-lg border border-[#DDE3EE] bg-[#F5F7FA] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-mono-label font-semibold text-[#141829]">
                          #{req.id}
                        </span>{" "}
                        · <span className="text-[#475569]">{req.createdAt}</span>
                        {req.reason && (
                          <p className="mt-1 text-[#334155]">{req.reason}</p>
                        )}
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          req.status === "tamamlandi"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-amber-200 bg-amber-50 text-amber-900"
                        }`}
                      >
                        {req.status === "tamamlandi"
                          ? "Tamamlandı"
                          : "Beklemede (30 Gün Yasal Süre)"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
