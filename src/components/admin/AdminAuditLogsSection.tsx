"use client";

import React, { useMemo, useState } from "react";
import { Lock, ScrollText, Search } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { getRoleLabel } from "@/lib/formatters";
import { AuditLogCategory, AuditLogEntry } from "@/types/domain";
import { AdminOnlyLockCard } from "@/components/admin/AdminOnlyLockCard";

interface AdminAuditLogsSectionProps {
  isAdmin: boolean;
  onSwitchToAdmin?: () => void;
}

const CATEGORY_LABELS: Record<AuditLogCategory, string> = {
  yetki: "Yetki & Rol",
  sahiplendirme: "Sahiplendirme",
  bagis: "Bağış & 2860",
  icerik: "İçerik & Haber",
  sistem: "Sistem",
};

function getSeverityMeta(severity: AuditLogEntry["severity"]): {
  label: string;
  badgeClass: string;
} {
  switch (severity) {
    case "critical":
      return {
        label: "Kritik",
        badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
      };
    case "warning":
      return {
        label: "Dikkat",
        badgeClass: "bg-[#FFF3E8] text-[#7C2D12] border-[#C2590C]/30",
      };
    case "info":
    default:
      return {
        label: "Bilgi",
        badgeClass: "bg-[#EEF1FB] text-[#242464] border-[#242464]/20",
      };
  }
}

export function AdminAuditLogsSection({
  isAdmin,
  onSwitchToAdmin,
}: AdminAuditLogsSectionProps) {
  const { auditLogs } = useDemoStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | AuditLogCategory>(
    "all"
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (categoryFilter !== "all" && entry.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const hay =
        `${entry.action} ${entry.targetSummary} ${entry.actorMasked} ${CATEGORY_LABELS[entry.category]}`.toLowerCase();
      return hay.includes(q);
    });
  }, [auditLogs, searchQuery, categoryFilter]);

  if (!isAdmin) {
    return (
      <AdminOnlyLockCard
        title="Salt Okunur Denetim Logları Yalnızca Admin Yetkisindedir"
        description="Güvenlik ve KVKK denetim izleri yalnızca Yönetim Kurulu (Admin) tarafından görüntülenebilir."
        onSwitchToAdmin={onSwitchToAdmin}
      />
    );
  }

  return (
    <section className="space-y-4">
      {/* Salt okunur güvenlik açıklaması */}
      <div className="rounded-xl border border-[#242464]/25 bg-[#242464]/5 p-4 flex items-start gap-3 text-xs text-[#141829]">
        <Lock
          className="h-4 w-4 text-[#242464] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-semibold text-[#242464]">
            Salt Okunur Denetim İzi (Değiştirilemez Kayıt)
          </p>
          <p className="text-[#334155] leading-relaxed">
            Güvenlik ve şeffaflık ilkesi gereği denetim kayıtları yalnızca
            görüntülenebilir; Admin dahil hiçbir rol log kaydını düzenleyemez
            veya silemez. 6698 sayılı KVKK gereğince tüm kişisel veriler
            (ad-soyad, e-posta, IBAN) otomatik maskelenerek saklanır.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ScrollText
              className="h-5 w-5 text-[#242464]"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg font-bold text-[#141829]">
              Sistem &amp; Yönetim Log Kayıtları ({filteredLogs.length} /{" "}
              {auditLogs.length})
            </h2>
          </div>
          <span className="font-mono-label rounded-full border border-[#DDE3EE] bg-[#F5F7FA] px-2.5 py-0.5 text-[10px] font-semibold text-[#475569]">
            SALT OKUNUR
          </span>
        </div>

        {/* Arama & Kategori Filtresi */}
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#DDE3EE] bg-[#F5F7FA] p-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Log kayıtlarında ara"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="İşlem, maskeli aktör veya özet ara..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs focus:border-[#242464] focus:outline-none"
            />
          </div>

          <select
            aria-label="Log kategorisi filtresi"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as "all" | AuditLogCategory)
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#141829]"
          >
            <option value="all">Tüm Kategoriler ({auditLogs.length})</option>
            {(Object.keys(CATEGORY_LABELS) as AuditLogCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        {filteredLogs.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#475569]">
            Seçili filtrelerle eşleşen log kaydı bulunamadı.
          </p>
        ) : (
          <div className="divide-y divide-[#DDE3EE]/70">
            {filteredLogs.map((entry) => {
              const sev = getSeverityMeta(entry.severity);
              return (
                <article
                  key={entry.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${sev.badgeClass}`}
                      >
                        {sev.label}
                      </span>
                      <span className="rounded bg-[#F5F7FA] border border-[#DDE3EE] px-2 py-0.5 text-[10px] font-semibold text-[#242464]">
                        {CATEGORY_LABELS[entry.category]}
                      </span>
                      <span className="font-semibold text-xs text-[#141829]">
                        {entry.action}
                      </span>
                    </div>
                    <p className="text-xs text-[#334155] break-words">
                      {entry.targetSummary}
                    </p>
                    <p className="font-mono-label text-[11px] text-[#475569]">
                      Aktör: {entry.actorMasked} ({getRoleLabel(entry.actorRole)})
                    </p>
                  </div>

                  <time className="font-mono-label text-[11px] text-[#475569] shrink-0">
                    {entry.timestamp}
                  </time>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
