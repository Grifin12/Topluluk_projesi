"use client";

import Image from "next/image";
import Link from "next/link";
import { HeartHandshake, Home, ShieldAlert, Stethoscope } from "lucide-react";
import { siteConfig } from "@/config/site";
import { useDemoStore } from "@/lib/demo-store";

export function BarinagimizContent() {
  const { siteContent } = useDemoStore();

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <header className="max-w-3xl space-y-3">
        <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          Kampüs Yaşam &amp; Rehabilitasyon Alanı
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141829]">
          {siteContent.shelterPageTitle}
        </h1>
        <p className="text-[#475569]">{siteContent.shelterPageIntro}</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-[#DDE3EE] bg-white p-6 space-y-3">
          <Stethoscope className="h-7 w-7 text-[#242464]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#141829]">
            Rehabilitasyon &amp; Karantina
          </h2>
          <p className="text-sm text-[#475569]">
            Operasyon geçiren veya bulaşıcı hastalık şüphesi olan dostlarımız
            anlaşmalı veteriner hekim kontrolünde ayrı bölmelerde takip edilir.
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE3EE] bg-white p-6 space-y-3">
          <Home className="h-7 w-7 text-[#C2590C]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#141829]">
            Geçici Yuva Ağı
          </h2>
          <p className="text-sm text-[#475569]">
            Tedavisi biten yavrular ve ev hayatına alışması gereken yetişkinler,
            ömürlük yuvasını bulana dek gönüllü evlerinde misafir edilir.
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE3EE] bg-white p-6 space-y-3">
          <ShieldAlert className="h-7 w-7 text-[#141829]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#141829]">
            Ziyaret &amp; Gönüllülük
          </h2>
          <p className="text-sm text-[#475569]">
            {siteContent.shelterVisitingHours}
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-[#242464] text-white p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <h2 className="font-display text-2xl font-bold text-white">
            {siteContent.shelterVolunteerCtaTitle}
          </h2>
          <p className="text-sm text-slate-200">
            {siteContent.shelterVolunteerCtaBody}
          </p>
        </div>
        <Link
          href="/iletisim"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C2590C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#9E4608] shrink-0 transition-colors"
        >
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          <span>Gönüllü Başvurusu Yap</span>
        </Link>
      </div>
    </div>
  );
}

export function HakkimizdaContent() {
  const { siteContent } = useDemoStore();

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-center gap-6">
        <Image
          src="/brand/logo-full.svg"
          alt="Ege Üniversitesi Hayvan Hakları Topluluğu 2017 Logosu"
          width={96}
          height={96}
          className="h-24 w-24 shrink-0"
        />
        <div className="space-y-2">
          <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
            Kurumsal Kimlik · Kuruluş 2017
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141829]">
            {siteConfig.fullName}
          </h1>
        </div>
      </header>

      <div className="rounded-xl border border-[#DDE3EE] bg-white p-6 sm:p-8 space-y-4 text-[#334155] leading-relaxed text-sm sm:text-base">
        <p>
          <strong>{siteConfig.fullName}</strong>,{" "}
          {siteContent.aboutMissionParagraph}
        </p>
        <p>{siteContent.aboutSealParagraph}</p>
        <h2 className="font-display text-xl font-bold text-[#141829] pt-3">
          Mevzuat ve Şeffaflık İlkelerimiz
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm">
          <li>
            <strong>5199 Sayılı Hayvanları Koruma Kanunu</strong> çerçevesinde
            yaşam hakkı odaklı yakala–kısırlaştır–aşılat–yaşat/yuvalandır
            modeli.
          </li>
          <li>
            <strong>6698 Sayılı KVKK</strong> kapsamında minimum veri toplama ve
            açık aydınlatma (
            <Link href="/kvkk" className="text-[#242464] font-medium underline">
              KVKK Metni
            </Link>
            ).
          </li>
          <li>
            <strong>2860 Sayılı Yardım Toplama Kanunu</strong> uyarınca yetkili
            makam izin referanslı şeffaf kampanya yayını.
          </li>
        </ul>
      </div>
    </div>
  );
}

export function KvkkContactEmail() {
  const { siteContent } = useDemoStore();
  return (
    <a
      href={`mailto:${siteContent.contactEmail}`}
      className="font-mono-label text-[#242464] underline"
    >
      {siteContent.contactEmail}
    </a>
  );
}
