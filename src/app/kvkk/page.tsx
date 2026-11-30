import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { KvkkContactEmail } from "@/components/SiteContentPages";

export const metadata: Metadata = {
  title: "KVKK Aydınlatma Metni",
};

export default function KvkkPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <header className="space-y-2 border-b border-[#DDE3EE] pb-6">
        <span className="font-mono-label text-xs font-semibold uppercase tracking-wider text-[#242464]">
          6698 Sayılı Kanun · Aydınlatma Metni
        </span>
        <h1 className="font-display text-3xl font-bold text-[#141829]">
          Kişisel Verilerin Korunması Aydınlatma Metni
        </h1>
      </header>

      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>
          <strong>Veri Sorumlusu:</strong> {siteConfig.fullName} · İletişim:{" "}
          <KvkkContactEmail />
        </p>
        <p>
          <strong>1. İşlenen Kişisel Veriler ve Minimizasyon İlkesi:</strong>{" "}
          Web sitemizde yalnızca sahiplendirme başvurularının değerlendirilmesi,
          gönüllü koordinasyonu ve iletişim taleplerinin yanıtlanması amacıyla
          Ad-Soyad, E-posta, Telefon ve Yaşam Koşulu Özeti alınır. T.C. Kimlik
          Numarası veya gereksiz özel nitelikli veri talep edilmez.
        </p>
        <p>
          <strong>2. Saklama ve Yurt Dışı Aktarım Bilgilendirmesi:</strong>{" "}
          Kimlik doğrulama ve başvuru kayıtları Supabase altyapısında, görsel
          medyalar ise Cloudflare R2 üzerinde barındırılmakta olup 6698 sayılı
          KVKK Md. 9 kapsamındaki aktarım kuralları uygulanmaktadır.
        </p>
        <p>
          <strong>3. İlgili Kişi Hakları (Md. 11):</strong> Üye paneli (
          <code>/hesabim</code>) üzerinden verilerinizi dışa aktarabilir,
          güncelleyebilir veya 30 gün içinde sonuçlandırılmak üzere kalıcı
          silme talebi oluşturabilirsiniz.
        </p>
      </div>
    </div>
  );
}
