"use client";

import React, { useEffect, useState } from "react";
import { PlusCircle, Trash2, X } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import {
  adminCampaignCreateSchema,
  adminCampaignUpdateSchema,
  adminDonationSettingsSchema,
} from "@/lib/schemas/forms";
import {
  compactTurkishIban,
  formatTurkishIban,
  IBAN_COMPACT_LENGTH,
  IBAN_FORMATTED_MAX_LENGTH,
  URL_MAX_LENGTH,
} from "@/lib/security";
import { DonationCampaign } from "@/types/domain";
import { AdminOnlyLockCard } from "@/components/admin/AdminOnlyLockCard";

interface AdminDonationsSectionProps {
  isAdmin: boolean;
  onSwitchToAdmin?: () => void;
  onNotify: (msg: string) => void;
}

export function AdminDonationsSection({
  isAdmin,
  onSwitchToAdmin,
  onNotify,
}: AdminDonationsSectionProps) {
  const {
    campaigns,
    donationPermitNumber,
    donationPlatformUrl,
    donationPlatformLabel,
    ibanNumber,
    ibanAccountHolder,
    bankName,
    onlineDonationPreviewEnabled,
    addCampaign,
    updateCampaign,
    deleteCampaign,
    updateDonationSettings,
    setOnlineDonationPreviewEnabled,
  } = useDemoStore();

  const [isTogglingPreview, setIsTogglingPreview] = useState(false);
  const [previewToggleError, setPreviewToggleError] = useState<string | null>(
    null
  );

  const [permitInput, setPermitInput] = useState(donationPermitNumber);
  const [platformUrlInput, setPlatformUrlInput] = useState(donationPlatformUrl);
  const [platformLabelInput, setPlatformLabelInput] = useState(
    donationPlatformLabel
  );
  const [ibanInput, setIbanInput] = useState(ibanNumber);
  const [ibanHolderInput, setIbanHolderInput] = useState(ibanAccountHolder);
  const [bankNameInput, setBankNameInput] = useState(bankName);
  const [donationSettingsError, setDonationSettingsError] = useState<
    string | null
  >(null);

  const [showCreateCamp, setShowCreateCamp] = useState(false);
  const [newCampTitle, setNewCampTitle] = useState("");
  const [newCampCategory, setNewCampCategory] =
    useState<DonationCampaign["category"]>("tedavi");
  const [newCampDescription, setNewCampDescription] = useState("");
  const [newCampPermit, setNewCampPermit] = useState(donationPermitNumber);
  const [newCampCollectedInput, setNewCampCollectedInput] = useState("0");
  const [newCampTargetInput, setNewCampTargetInput] = useState("25000");
  const [createCampErrors, setCreateCampErrors] = useState<
    Record<string, string>
  >({});
  const [isCreatingCamp, setIsCreatingCamp] = useState(false);

  const [editingCampId, setEditingCampId] = useState<string | null>(null);
  const [campTitle, setCampTitle] = useState("");
  const [campPermit, setCampPermit] = useState("");
  const [campTargetInput, setCampTargetInput] = useState("0");
  const [campCollectedInput, setCampCollectedInput] = useState("0");
  const [editCampErrors, setEditCampErrors] = useState<Record<string, string>>(
    {}
  );
  const [confirmDeleteCampId, setConfirmDeleteCampId] = useState<string | null>(
    null
  );

  useEffect(() => {
    setPermitInput(donationPermitNumber);
    setPlatformUrlInput(donationPlatformUrl);
    setPlatformLabelInput(donationPlatformLabel);
    setIbanInput(ibanNumber);
    setIbanHolderInput(ibanAccountHolder);
    setBankNameInput(bankName);
  }, [
    donationPermitNumber,
    donationPlatformUrl,
    donationPlatformLabel,
    ibanNumber,
    ibanAccountHolder,
    bankName,
  ]);

  if (!isAdmin) {
    return (
      <AdminOnlyLockCard
        title="Bağış Kanalı, IBAN & Fon Yönetimi Yalnızca Admin Yetkisindedir"
        description="MamaKumbarası yönlendirme adresi, IBAN bilgileri, 2860 sayılı Kanun izin metni ve destek fonları yalnızca Yönetim Kurulu (Admin) tarafından düzenlenebilir veya silinebilir."
        onSwitchToAdmin={onSwitchToAdmin}
      />
    );
  }

  const handleTogglePreview = async () => {
    const nextValue = !onlineDonationPreviewEnabled;
    setPreviewToggleError(null);
    setIsTogglingPreview(true);
    try {
      const res = await setOnlineDonationPreviewEnabled(nextValue);
      if (!res.ok) {
        const msg =
          res.error ?? "Site içi bağış ön kayıt formu ayarı güncellenemedi.";
        setPreviewToggleError(msg);
        onNotify(msg);
        return;
      }
      onNotify(
        nextValue
          ? "Site içi bağış ön kayıt formu açıldı (/bagis sayfasında görünür)."
          : "Site içi bağış ön kayıt formu kapatıldı (/bagis sayfasında gizli)."
      );
    } finally {
      setIsTogglingPreview(false);
    }
  };

  const handleSaveDonationSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = adminDonationSettingsSchema.safeParse({
      donationPlatformUrl: platformUrlInput,
      donationPlatformLabel: platformLabelInput,
      ibanNumber: ibanInput,
      ibanAccountHolder: ibanHolderInput,
      bankName: bankNameInput,
      donationPermitNumber: permitInput,
      onlineDonationPreviewEnabled,
    });
    if (!parsed.success) {
      setDonationSettingsError(
        parsed.error.issues[0]?.message ??
          "Lütfen bağış ayarlarını kontrol ediniz."
      );
      return;
    }
    setDonationSettingsError(null);
    const res = updateDonationSettings(parsed.data);
    if (res.ok) {
      onNotify(
        "Dış bağış adresi (MamaKumbarası), IBAN ve 2860 izin bilgileri güncellendi (/bagis sayfasında yayında)."
      );
    } else {
      setDonationSettingsError(res.error ?? "Yetki hatası.");
    }
  };

  const startEditCampaign = (campId: string) => {
    const found = campaigns.find((c) => c.id === campId);
    if (!found) return;
    setEditingCampId(found.id);
    setCampTitle(found.title);
    setCampPermit(found.permitReference);
    setCampTargetInput(String(found.targetAmountTry));
    setCampCollectedInput(String(found.collectedAmountTry));
    setEditCampErrors({});
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const collectedNum =
      newCampCollectedInput.trim() === ""
        ? Number.NaN
        : Number(newCampCollectedInput);
    const targetNum =
      newCampTargetInput.trim() === ""
        ? Number.NaN
        : Number(newCampTargetInput);

    const parsed = adminCampaignCreateSchema.safeParse({
      title: newCampTitle,
      description: newCampDescription,
      permitReference: newCampPermit,
      category: newCampCategory,
      collectedAmountTry: collectedNum,
      targetAmountTry: targetNum,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setCreateCampErrors(next);
      onNotify(
        parsed.error.issues[0]?.message ?? "Kampanya bilgilerini kontrol ediniz."
      );
      return;
    }

    setCreateCampErrors({});
    setIsCreatingCamp(true);
    try {
      const res = await addCampaign(parsed.data);
      if (!res.ok) {
        const msg = res.error ?? "Kampanya oluşturulamadı.";
        setCreateCampErrors({ form: msg });
        onNotify(msg);
        return;
      }
      setNewCampTitle("");
      setNewCampDescription("");
      setNewCampPermit(donationPermitNumber);
      setNewCampCollectedInput("0");
      setNewCampTargetInput("25000");
      setShowCreateCamp(false);
      onNotify("Yeni bağış fonu oluşturuldu (/bagis sayfasında yayında).");
    } finally {
      setIsCreatingCamp(false);
    }
  };

  const saveCampaignEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCampId) return;
    const targetNum =
      campTargetInput.trim() === "" ? Number.NaN : Number(campTargetInput);
    const collectedNum =
      campCollectedInput.trim() === ""
        ? Number.NaN
        : Number(campCollectedInput);

    const parsed = adminCampaignUpdateSchema.safeParse({
      title: campTitle,
      permitReference: campPermit,
      targetAmountTry: targetNum,
      collectedAmountTry: collectedNum,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!next[key]) next[key] = issue.message;
      }
      setEditCampErrors(next);
      onNotify(parsed.error.issues[0]?.message ?? "Kampanya bilgileri geçersiz.");
      return;
    }
    setEditCampErrors({});
    const res = updateCampaign(editingCampId, parsed.data);
    if (res.ok) {
      setEditingCampId(null);
      onNotify("Bağış kampanyası güncellendi (/bagis sayfasına yansıdı).");
    } else {
      setEditCampErrors({ form: res.error ?? "Yetki hatası." });
      onNotify(res.error ?? "Yetki hatası.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Sol: Önizleme Görünürlüğü + Dış Bağış Platformu, IBAN & 2860 Ayarları */}
      <div className="lg:col-span-6 space-y-6 h-fit">
        <div className="rounded-xl border border-[#DDE3EE] bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p
                id="online-preview-switch-label"
                className="text-sm font-bold text-[#141829]"
              >
                {onlineDonationPreviewEnabled
                  ? "Site İçi Bağış Ön Kayıt Formu: Açık (/bagis sayfasında görünür)"
                  : "Site İçi Bağış Ön Kayıt Formu: Kapalı (/bagis sayfasında gizli)"}
              </p>
              <p className="text-xs text-[#475569]">
                2860 sayılı Kanun kapsamında resmî çevrimiçi bağış tahsilatı
                aktif edilene kadar <code>/bagis</code> sayfasındaki bağış ön
                kayıt formunu tek tıkla açıp kapatabilirsiniz.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={onlineDonationPreviewEnabled}
              aria-labelledby="online-preview-switch-label"
              disabled={isTogglingPreview}
              onClick={handleTogglePreview}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#242464] disabled:opacity-60 ${
                onlineDonationPreviewEnabled
                  ? "border-[#242464] bg-[#242464]"
                  : "border-slate-300 bg-slate-200"
              }`}
            >
              <span className="sr-only">
                Site içi bağış ön kayıt formunu aç veya kapat
              </span>
              <span
                aria-hidden="true"
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  onlineDonationPreviewEnabled
                    ? "translate-x-6"
                    : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {previewToggleError && (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {previewToggleError}
            </p>
          )}
        </div>

        <form
          onSubmit={handleSaveDonationSettings}
          noValidate
          className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#141829]">
            Dış Bağış Adresi (MamaKumbarası), IBAN &amp; 2860 Ayarları
          </h2>

        <div>
          <label
            htmlFor="adm-platform-url"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Dış Bağış Platformu Adresi (URL) *
          </label>
          <input
            id="adm-platform-url"
            type="url"
            maxLength={URL_MAX_LENGTH}
            value={platformUrlInput}
            onChange={(e) => setPlatformUrlInput(e.target.value)}
            placeholder="https://www.mamakumbarasi.com/..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-label"
          />
        </div>

        <div>
          <label
            htmlFor="adm-platform-label"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Platform Başlığı *
          </label>
          <input
            id="adm-platform-label"
            type="text"
            maxLength={120}
            value={platformLabelInput}
            onChange={(e) => setPlatformLabelInput(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="adm-iban-num"
              className="block text-xs font-medium text-[#334155]"
            >
              Resmi IBAN (TR + 24 Rakam) *
            </label>
            <span className="font-mono-label text-[10px] text-[#475569]">
              {compactTurkishIban(ibanInput).length}/{IBAN_COMPACT_LENGTH}
            </span>
          </div>
          <input
            id="adm-iban-num"
            type="text"
            maxLength={IBAN_FORMATTED_MAX_LENGTH}
            inputMode="text"
            spellCheck={false}
            autoComplete="off"
            value={ibanInput}
            onChange={(e) => setIbanInput(formatTurkishIban(e.target.value))}
            placeholder="TR__ ____ ____ ____ ____ ____ __"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-label tracking-wide uppercase"
          />
          <p className="mt-1 text-[11px] text-[#475569]">
            Standart kalıp: TR ile başlamalı ve toplam 26 karakter (TR + 24
            rakam) olmalıdır.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="adm-iban-holder"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Hesap Sahibi *
            </label>
            <input
              id="adm-iban-holder"
              type="text"
              maxLength={120}
              value={ibanHolderInput}
              onChange={(e) => setIbanHolderInput(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label
              htmlFor="adm-bank-name"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Banka / Şube *
            </label>
            <input
              id="adm-bank-name"
              type="text"
              maxLength={120}
              value={bankNameInput}
              onChange={(e) => setBankNameInput(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="adm-permit-num"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            2860 Sayılı Kanun İzin Referansı *
          </label>
          <input
            id="adm-permit-num"
            type="text"
            maxLength={140}
            value={permitInput}
            onChange={(e) => setPermitInput(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-label"
          />
        </div>

        {donationSettingsError && (
          <p role="alert" className="text-xs text-rose-600">
            {donationSettingsError}
          </p>
        )}

        <button
          type="submit"
          className="rounded-lg bg-[#242464] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1A1A4E]"
        >
          Bağış Kanalı &amp; IBAN Ayarlarını Kaydet
        </button>
        </form>
      </div>

      {/* Sağ: Bağış Fonu Hedefleri (Ekle / Düzenle / Sil) */}
      <div className="lg:col-span-6 rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4 h-fit">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#141829]">
            Bağış Fonu Hedefleri ({campaigns.length})
          </h2>
          <button
            type="button"
            onClick={() => {
              setShowCreateCamp((prev) => !prev);
              setCreateCampErrors({});
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              showCreateCamp
                ? "border border-[#DDE3EE] bg-[#F5F7FA] text-[#141829]"
                : "bg-[#C2590C] text-white hover:bg-[#9E4608]"
            }`}
          >
            {showCreateCamp ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Formu Kapat</span>
              </>
            ) : (
              <>
                <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Yeni Fon Ekle</span>
              </>
            )}
          </button>
        </div>

        {showCreateCamp && (
          <form
            onSubmit={handleCreateCampaign}
            noValidate
            className="rounded-lg border border-[#C2590C]/30 bg-[#FFF4EB]/60 p-4 space-y-3"
          >
            <p className="text-xs font-bold text-[#7C2D12]">
              Yeni Bağış Kampanyası / Fonu Oluştur
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="new-camp-title"
                  className="block text-[11px] font-medium text-[#334155] mb-1"
                >
                  Kampanya Başlığı *
                </label>
                <input
                  id="new-camp-title"
                  type="text"
                  maxLength={120}
                  value={newCampTitle}
                  onChange={(e) => setNewCampTitle(e.target.value)}
                  placeholder="Örn. Kış Dönemi Kuru Mama Fonu"
                  aria-invalid={Boolean(createCampErrors.title)}
                  aria-describedby={
                    createCampErrors.title ? "new-camp-title-err" : undefined
                  }
                  className={`w-full rounded border bg-white px-3 py-1.5 text-xs ${
                    createCampErrors.title
                      ? "border-rose-500"
                      : "border-slate-300"
                  }`}
                />
                {createCampErrors.title && (
                  <p
                    id="new-camp-title-err"
                    role="alert"
                    className="mt-1 text-[11px] text-rose-600"
                  >
                    {createCampErrors.title}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="new-camp-cat"
                  className="block text-[11px] font-medium text-[#334155] mb-1"
                >
                  Kategori *
                </label>
                <select
                  id="new-camp-cat"
                  value={newCampCategory}
                  onChange={(e) =>
                    setNewCampCategory(
                      e.target.value as DonationCampaign["category"]
                    )
                  }
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="tedavi">Tedavi &amp; Klinik</option>
                  <option value="mama">Mama &amp; Besleme</option>
                  <option value="kisirlastirma">Kısırlaştırma</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="new-camp-desc"
                className="block text-[11px] font-medium text-[#334155] mb-1"
              >
                Kampanya Açıklaması *
              </label>
              <textarea
                id="new-camp-desc"
                rows={2}
                maxLength={600}
                value={newCampDescription}
                onChange={(e) => setNewCampDescription(e.target.value)}
                placeholder="Fonun kullanım amacı ve kapsamı..."
                aria-invalid={Boolean(createCampErrors.description)}
                aria-describedby={
                  createCampErrors.description ? "new-camp-desc-err" : undefined
                }
                className={`w-full rounded border bg-white px-3 py-1.5 text-xs ${
                  createCampErrors.description
                    ? "border-rose-500"
                    : "border-slate-300"
                }`}
              />
              {createCampErrors.description && (
                <p
                  id="new-camp-desc-err"
                  role="alert"
                  className="mt-1 text-[11px] text-rose-600"
                >
                  {createCampErrors.description}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="new-camp-permit"
                className="block text-[11px] font-medium text-[#334155] mb-1"
              >
                2860 Sayılı Kanun İzin Referansı *
              </label>
              <input
                id="new-camp-permit"
                type="text"
                maxLength={80}
                value={newCampPermit}
                onChange={(e) => setNewCampPermit(e.target.value)}
                aria-invalid={Boolean(createCampErrors.permitReference)}
                aria-describedby={
                  createCampErrors.permitReference
                    ? "new-camp-permit-err"
                    : undefined
                }
                className={`w-full rounded border bg-white px-3 py-1.5 text-xs font-mono-label ${
                  createCampErrors.permitReference
                    ? "border-rose-500"
                    : "border-slate-300"
                }`}
              />
              {createCampErrors.permitReference && (
                <p
                  id="new-camp-permit-err"
                  role="alert"
                  className="mt-1 text-[11px] text-rose-600"
                >
                  {createCampErrors.permitReference}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="new-camp-collected"
                  className="block text-[11px] font-medium text-[#334155] mb-1"
                >
                  Toplanan (TL)
                </label>
                <input
                  id="new-camp-collected"
                  type="number"
                  min={0}
                  value={newCampCollectedInput}
                  onChange={(e) => setNewCampCollectedInput(e.target.value)}
                  aria-invalid={Boolean(createCampErrors.collectedAmountTry)}
                  aria-describedby={
                    createCampErrors.collectedAmountTry
                      ? "new-camp-collected-err"
                      : undefined
                  }
                  className={`w-full rounded border bg-white px-3 py-1.5 text-xs font-mono-label ${
                    createCampErrors.collectedAmountTry
                      ? "border-rose-500"
                      : "border-slate-300"
                  }`}
                />
                {createCampErrors.collectedAmountTry && (
                  <p
                    id="new-camp-collected-err"
                    role="alert"
                    className="mt-1 text-[11px] text-rose-600"
                  >
                    {createCampErrors.collectedAmountTry}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="new-camp-target"
                  className="block text-[11px] font-medium text-[#334155] mb-1"
                >
                  Hedef Tutar (TL) *
                </label>
                <input
                  id="new-camp-target"
                  type="number"
                  min={1000}
                  value={newCampTargetInput}
                  onChange={(e) => setNewCampTargetInput(e.target.value)}
                  aria-invalid={Boolean(createCampErrors.targetAmountTry)}
                  aria-describedby={
                    createCampErrors.targetAmountTry
                      ? "new-camp-target-err"
                      : undefined
                  }
                  className={`w-full rounded border bg-white px-3 py-1.5 text-xs font-mono-label ${
                    createCampErrors.targetAmountTry
                      ? "border-rose-500"
                      : "border-slate-300"
                  }`}
                />
                {createCampErrors.targetAmountTry && (
                  <p
                    id="new-camp-target-err"
                    role="alert"
                    className="mt-1 text-[11px] text-rose-600"
                  >
                    {createCampErrors.targetAmountTry}
                  </p>
                )}
              </div>
            </div>

            {createCampErrors.form && (
              <p role="alert" className="text-xs text-rose-600">
                {createCampErrors.form}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isCreatingCamp}
                className="rounded bg-[#C2590C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9E4608] disabled:opacity-60"
              >
                {isCreatingCamp ? "Ekleniyor..." : "Kampanyayı Oluştur"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateCamp(false)}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                Vazgeç
              </button>
            </div>
          </form>
        )}

        {campaigns.length === 0 ? (
          <p className="text-xs text-[#475569] rounded-lg border border-dashed border-[#DDE3EE] p-4">
            Aktif bağış fonu kalmadı. /bagis sayfasında yalnızca MamaKumbarası
            yönlendirmesi ve IBAN bilgisi gösteriliyor.
          </p>
        ) : (
          <div className="space-y-3">
            {campaigns.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-[#DDE3EE] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm text-[#141829]">
                      {c.title}
                    </p>
                    <p className="font-mono-label text-[11px] text-[#242464]">
                      {c.permitReference} ·{" "}
                      {c.collectedAmountTry.toLocaleString("tr-TR")} /{" "}
                      {c.targetAmountTry.toLocaleString("tr-TR")} TL
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditCampaign(c.id)}
                      className="rounded border border-[#DDE3EE] px-2.5 py-1 text-xs font-medium text-[#141829] hover:bg-[#F5F7FA]"
                    >
                      Düzenle
                    </button>
                    {confirmDeleteCampId === c.id ? (
                      <div className="inline-flex items-center gap-1 rounded border border-rose-300 bg-rose-50 px-2 py-1">
                        <span className="text-[11px] font-semibold text-rose-900">
                          Silinsin mi?
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingCampId === c.id) setEditingCampId(null);
                            const res = deleteCampaign(c.id);
                            setConfirmDeleteCampId(null);
                            if (res.ok) {
                              onNotify(`"${c.title}" bağış fonu silindi.`);
                            } else {
                              onNotify(res.error ?? "Yetki hatası.");
                            }
                          }}
                          className="rounded bg-rose-700 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-rose-800"
                        >
                          Evet, Sil
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCampId(null)}
                          className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-[#141829] hover:bg-slate-50"
                        >
                          İptal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCampId(c.id)}
                        className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sil</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {editingCampId && (
          <form
            onSubmit={saveCampaignEdit}
            noValidate
            className="rounded-lg border border-[#242464]/30 bg-[#242464]/5 p-4 space-y-3"
          >
            <p className="text-xs font-bold text-[#242464]">Kampanya Düzenle</p>
            <div>
              <label
                htmlFor="edit-camp-title"
                className="block text-[11px] font-medium text-[#334155] mb-1"
              >
                Kampanya Başlığı *
              </label>
              <input
                id="edit-camp-title"
                type="text"
                value={campTitle}
                onChange={(e) => setCampTitle(e.target.value)}
                aria-invalid={Boolean(editCampErrors.title)}
                aria-describedby={
                  editCampErrors.title ? "edit-camp-title-err" : undefined
                }
                className={`w-full rounded border bg-white px-3 py-1.5 text-xs ${
                  editCampErrors.title ? "border-rose-500" : "border-slate-300"
                }`}
                placeholder="Kampanya Başlığı"
              />
              {editCampErrors.title && (
                <p
                  id="edit-camp-title-err"
                  role="alert"
                  className="mt-1 text-[11px] text-rose-600"
                >
                  {editCampErrors.title}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="edit-camp-permit"
                className="block text-[11px] font-medium text-[#334155] mb-1"
              >
                2860 İzin Referansı *
              </label>
              <input
                id="edit-camp-permit"
                type="text"
                value={campPermit}
                onChange={(e) => setCampPermit(e.target.value)}
                aria-invalid={Boolean(editCampErrors.permitReference)}
                aria-describedby={
                  editCampErrors.permitReference
                    ? "edit-camp-permit-err"
                    : undefined
                }
                className={`w-full rounded border bg-white px-3 py-1.5 text-xs font-mono-label ${
                  editCampErrors.permitReference
                    ? "border-rose-500"
                    : "border-slate-300"
                }`}
                placeholder="İzin Referansı"
              />
              {editCampErrors.permitReference && (
                <p
                  id="edit-camp-permit-err"
                  role="alert"
                  className="mt-1 text-[11px] text-rose-600"
                >
                  {editCampErrors.permitReference}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="edit-camp-collected"
                  className="block text-[11px] font-medium text-[#334155] mb-1"
                >
                  Toplanan (TL)
                </label>
                <input
                  id="edit-camp-collected"
                  type="number"
                  min={0}
                  value={campCollectedInput}
                  onChange={(e) => setCampCollectedInput(e.target.value)}
                  aria-invalid={Boolean(editCampErrors.collectedAmountTry)}
                  aria-describedby={
                    editCampErrors.collectedAmountTry
                      ? "edit-camp-collected-err"
                      : undefined
                  }
                  className={`w-full rounded border bg-white px-3 py-1.5 text-xs font-mono-label ${
                    editCampErrors.collectedAmountTry
                      ? "border-rose-500"
                      : "border-slate-300"
                  }`}
                  placeholder="Toplanan TL"
                />
                {editCampErrors.collectedAmountTry && (
                  <p
                    id="edit-camp-collected-err"
                    role="alert"
                    className="mt-1 text-[11px] text-rose-600"
                  >
                    {editCampErrors.collectedAmountTry}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="edit-camp-target"
                  className="block text-[11px] font-medium text-[#334155] mb-1"
                >
                  Hedef (TL) *
                </label>
                <input
                  id="edit-camp-target"
                  type="number"
                  min={1000}
                  value={campTargetInput}
                  onChange={(e) => setCampTargetInput(e.target.value)}
                  aria-invalid={Boolean(editCampErrors.targetAmountTry)}
                  aria-describedby={
                    editCampErrors.targetAmountTry
                      ? "edit-camp-target-err"
                      : undefined
                  }
                  className={`w-full rounded border bg-white px-3 py-1.5 text-xs font-mono-label ${
                    editCampErrors.targetAmountTry
                      ? "border-rose-500"
                      : "border-slate-300"
                  }`}
                  placeholder="Hedef TL"
                />
                {editCampErrors.targetAmountTry && (
                  <p
                    id="edit-camp-target-err"
                    role="alert"
                    className="mt-1 text-[11px] text-rose-600"
                  >
                    {editCampErrors.targetAmountTry}
                  </p>
                )}
              </div>
            </div>
            {editCampErrors.form && (
              <p role="alert" className="text-xs text-rose-600">
                {editCampErrors.form}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded bg-[#242464] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1A1A4E]"
              >
                Kaydet
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingCampId(null);
                  setEditCampErrors({});
                }}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                İptal
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
