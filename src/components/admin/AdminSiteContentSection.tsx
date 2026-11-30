"use client";

import React, { useEffect, useState } from "react";
import { Lock, RotateCcw, Save } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { adminSiteContentSchema } from "@/lib/schemas/forms";
import { SiteContentSettings } from "@/types/domain";
import { AdminOnlyLockCard } from "@/components/admin/AdminOnlyLockCard";

export const SITE_CONTENT_SECTIONS = [
  "İletişim & Kurumsal Bilgiler",
  "Anasayfa Vitrin Metinleri & Sayaç",
  "Barınağımız & Ziyaret Saatleri",
  "Hakkımızda Metinleri",
] as const;

interface AdminSiteContentSectionProps {
  isAdmin: boolean;
  onSwitchToAdmin?: () => void;
  onNotify: (msg: string) => void;
}

export function AdminSiteContentSection({
  isAdmin,
  onSwitchToAdmin,
  onNotify,
}: AdminSiteContentSectionProps) {
  const { siteContent, updateSiteContent, resetSiteContent } = useDemoStore();
  const [form, setForm] = useState<SiteContentSettings>(siteContent);
  const [feedingPointsInput, setFeedingPointsInput] = useState(
    String(siteContent.feedingPointsCount)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(siteContent);
    setFeedingPointsInput(String(siteContent.feedingPointsCount));
  }, [siteContent]);

  if (!isAdmin) {
    return (
      <AdminOnlyLockCard
        title="Sayfa İçerikleri Yönetimi Yalnızca Admin Yetkisindedir"
        description="Anasayfa vitrin metinleri, iletişim bilgileri, barınak ziyaret saatleri ve hakkımızda içerikleri yalnızca Yönetim Kurulu (Admin) tarafından güncellenebilir."
        onSwitchToAdmin={onSwitchToAdmin}
      />
    );
  }

  const updateField = <K extends keyof SiteContentSettings>(
    key: K,
    value: SiteContentSettings[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedFeeding =
      feedingPointsInput.trim() === ""
        ? Number.NaN
        : Number(feedingPointsInput);
    const parsed = adminSiteContentSchema.safeParse({
      ...form,
      feedingPointsCount: parsedFeeding,
    });
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ??
          "Lütfen içerik alanlarını kontrol ediniz."
      );
      return;
    }
    setErrorMsg(null);
    const res = updateSiteContent(parsed.data);
    if (res.ok) {
      onNotify(
        "Sayfa içerikleri güncellendi (Anasayfa, Barınağımız, Hakkımızda, İletişim, KVKK ve Alt Bilgi alanlarında yayında)."
      );
    } else {
      setErrorMsg(res.error ?? "Yetki hatası.");
    }
  };

  const handleReset = () => {
    const res = resetSiteContent();
    if (res.ok) {
      setErrorMsg(null);
      onNotify("Sayfa içerikleri varsayılan metinlere döndürüldü.");
    } else {
      setErrorMsg(res.error ?? "Yetki hatası.");
    }
  };

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6">
      <div className="rounded-xl border border-[#242464]/20 bg-[#242464]/5 p-4 flex items-start gap-3 text-xs text-[#141829]">
        <Lock
          className="h-4 w-4 text-[#242464] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-semibold text-[#242464]">
            Yapılandırılmış İçerik Yönetimi
          </p>
          <p className="text-[#334155] leading-relaxed">
            Buradaki tüm alanlar düz metin ve güvenli metin doğrulaması ile
            güncellenir; serbest HTML/betik girişine izin verilmez. 6698 sayılı
            KVKK ve 2860 sayılı Kanun zorunlu yasal çerçeve metinleri ile sayfa
            düzenleri hukuki ve erişilebilirlik güvenliği için kilitlidir.
          </p>
        </div>
      </div>

      {/* 1. Genel & İletişim */}
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-display text-lg font-bold text-[#141829]">
          1. İletişim &amp; Kurumsal Bilgiler (/iletisim, /kvkk, Alt Bilgi)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="cms-contact-email"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Resmi E-posta *
            </label>
            <input
              id="cms-contact-email"
              type="email"
              maxLength={120}
              value={form.contactEmail}
              onChange={(e) => updateField("contactEmail", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-label"
            />
          </div>

          <div>
            <label
              htmlFor="cms-emergency-phone"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Acil İhbar Hattı *
            </label>
            <input
              id="cms-emergency-phone"
              type="text"
              maxLength={80}
              value={form.emergencyPhone}
              onChange={(e) => updateField("emergencyPhone", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-label"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="cms-city-location"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Kampüs / Konum Bilgisi *
          </label>
          <input
            id="cms-city-location"
            type="text"
            maxLength={140}
            value={form.cityLocation}
            onChange={(e) => updateField("cityLocation", e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
      </section>

      {/* 2. Anasayfa Vitrin & Sayaç */}
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-display text-lg font-bold text-[#141829]">
          2. Anasayfa Vitrin Metinleri &amp; Sayaç (/)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="cms-hero-lead"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Ana Başlık (1. Bölüm) *
            </label>
            <input
              id="cms-hero-lead"
              type="text"
              maxLength={90}
              value={form.homeHeroTitleLead}
              onChange={(e) => updateField("homeHeroTitleLead", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label
              htmlFor="cms-hero-highlight"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Vurgulanan Bölüm (Lacivert) *
            </label>
            <input
              id="cms-hero-highlight"
              type="text"
              maxLength={60}
              value={form.homeHeroTitleHighlight}
              onChange={(e) =>
                updateField("homeHeroTitleHighlight", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label
              htmlFor="cms-hero-end"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Ana Başlık (3. Bölüm) *
            </label>
            <input
              id="cms-hero-end"
              type="text"
              maxLength={90}
              value={form.homeHeroTitleEnd}
              onChange={(e) => updateField("homeHeroTitleEnd", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-9">
            <label
              htmlFor="cms-hero-subtitle"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Anasayfa Alt Açıklaması *
            </label>
            <textarea
              id="cms-hero-subtitle"
              rows={2}
              maxLength={320}
              value={form.homeHeroSubtitle}
              onChange={(e) => updateField("homeHeroSubtitle", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-3">
            <label
              htmlFor="cms-feeding-points"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Besleme Noktası Sayısı *
            </label>
            <input
              id="cms-feeding-points"
              type="number"
              min={1}
              max={500}
              value={feedingPointsInput}
              onChange={(e) => {
                const raw = e.target.value;
                setFeedingPointsInput(raw);
                const num = Number.parseInt(raw, 10);
                if (!Number.isNaN(num)) {
                  updateField("feedingPointsCount", num);
                }
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono-label"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="cms-home-shelter-title"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Alt Yaşam Alanı Kart Başlığı *
            </label>
            <input
              id="cms-home-shelter-title"
              type="text"
              maxLength={120}
              value={form.homeShelterCardTitle}
              onChange={(e) =>
                updateField("homeShelterCardTitle", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label
              htmlFor="cms-home-shelter-body"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Alt Yaşam Alanı Kart Metni *
            </label>
            <textarea
              id="cms-home-shelter-body"
              rows={2}
              maxLength={400}
              value={form.homeShelterCardBody}
              onChange={(e) =>
                updateField("homeShelterCardBody", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>
      </section>

      {/* 3. Barınağımız */}
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-display text-lg font-bold text-[#141829]">
          3. Barınağımız &amp; Ziyaret Saatleri (/barinagimiz)
        </h2>

        <div>
          <label
            htmlFor="cms-shelter-title"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Sayfa Başlığı *
          </label>
          <input
            id="cms-shelter-title"
            type="text"
            maxLength={120}
            value={form.shelterPageTitle}
            onChange={(e) => updateField("shelterPageTitle", e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label
            htmlFor="cms-shelter-intro"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Giriş Açıklaması *
          </label>
          <textarea
            id="cms-shelter-intro"
            rows={2}
            maxLength={400}
            value={form.shelterPageIntro}
            onChange={(e) => updateField("shelterPageIntro", e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label
            htmlFor="cms-shelter-hours"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Ziyaret &amp; Gönüllülük Saatleri Metni *
          </label>
          <textarea
            id="cms-shelter-hours"
            rows={2}
            maxLength={260}
            value={form.shelterVisitingHours}
            onChange={(e) =>
              updateField("shelterVisitingHours", e.target.value)
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="cms-shelter-cta-title"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Gönüllü Çağrı Başlığı *
            </label>
            <input
              id="cms-shelter-cta-title"
              type="text"
              maxLength={140}
              value={form.shelterVolunteerCtaTitle}
              onChange={(e) =>
                updateField("shelterVolunteerCtaTitle", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label
              htmlFor="cms-shelter-cta-body"
              className="block text-xs font-medium text-[#334155] mb-1"
            >
              Gönüllü Çağrı Açıklaması *
            </label>
            <textarea
              id="cms-shelter-cta-body"
              rows={2}
              maxLength={320}
              value={form.shelterVolunteerCtaBody}
              onChange={(e) =>
                updateField("shelterVolunteerCtaBody", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>
      </section>

      {/* 4. Hakkımızda */}
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-display text-lg font-bold text-[#141829]">
          4. Hakkımızda Metinleri (/hakkimizda)
        </h2>

        <div>
          <label
            htmlFor="cms-about-mission"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Topluluk Misyon Paragrafı *
          </label>
          <textarea
            id="cms-about-mission"
            rows={3}
            maxLength={800}
            value={form.aboutMissionParagraph}
            onChange={(e) =>
              updateField("aboutMissionParagraph", e.target.value)
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <div>
          <label
            htmlFor="cms-about-seal"
            className="block text-xs font-medium text-[#334155] mb-1"
          >
            Akademik Mühür &amp; Simge Açıklaması *
          </label>
          <textarea
            id="cms-about-seal"
            rows={2}
            maxLength={600}
            value={form.aboutSealParagraph}
            onChange={(e) => updateField("aboutSealParagraph", e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
      </section>

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDE3EE] bg-white px-4 py-2.5 text-xs font-semibold text-[#141829] hover:bg-[#F5F7FA]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Varsayılan İçeriklere Dön</span>
        </button>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#242464] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1A1A4E]"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tüm Sayfa İçeriklerini Kaydet</span>
        </button>
      </div>
    </form>
  );
}
