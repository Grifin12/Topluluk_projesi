"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, FileWarning, Search, ShieldCheck } from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { UserRole } from "@/types/domain";
import { AdminOnlyLockCard } from "@/components/admin/AdminOnlyLockCard";

interface AdminUsersSectionProps {
  isAdmin: boolean;
  onSwitchToAdmin?: () => void;
  onNotify: (msg: string) => void;
}

export function AdminUsersSection({
  isAdmin,
  onSwitchToAdmin,
  onNotify,
}: AdminUsersSectionProps) {
  const {
    dataMode,
    currentUser,
    managedUsers,
    kvkkRequests,
    updateManagedUserRole,
    resolveKvkkDeletionRequest,
  } = useDemoStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | Exclude<UserRole, "guest">>(
    "all"
  );
  const [resolvingKvkkId, setResolvingKvkkId] = useState<string | null>(null);
  const [kvkkError, setKvkkError] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return managedUsers.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      const hay = `${u.name} ${u.email} ${u.department ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [managedUsers, searchQuery, roleFilter]);

  const pendingKvkkCount = kvkkRequests.filter(
    (req) => req.status === "beklemede"
  ).length;

  if (!isAdmin) {
    return (
      <AdminOnlyLockCard
        title="Üye ve Gönüllü Yetkilendirmesi Yalnızca Admin Yetkisindedir"
        description="Yeni gönüllü atama veya rol yükseltme işlemleri güvenlik ve RLS ilkesi gereği yalnızca Yönetim Kurulu (Admin) tarafından yapılır."
        onSwitchToAdmin={onSwitchToAdmin}
      />
    );
  }

  const handleResolveKvkk = async (requestId: string) => {
    setKvkkError(null);
    setResolvingKvkkId(requestId);
    try {
      const res = await resolveKvkkDeletionRequest(requestId);
      if (!res.ok) {
        const msg = res.error ?? "KVKK talebi güncellenemedi.";
        setKvkkError(msg);
        onNotify(msg);
        return;
      }
      onNotify("KVKK silme/anonimleştirme talebi tamamlandı olarak işaretlendi.");
    } finally {
      setResolvingKvkkId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#141829]">
            Kayıtlı Üyeler ve Yetki Rolleri ({filteredUsers.length} /{" "}
            {managedUsers.length})
          </h2>
          <span className="font-mono-label text-[11px] text-[#475569]">
            {dataMode === "supabase"
              ? "Rol Tabanlı Yetki (RLS Aktif)"
              : "Yerel Oturum Modu"}
          </span>
        </div>

      {/* İsimsel Arama & Rol Filtresi */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#DDE3EE] bg-[#F5F7FA] p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Üye adı, e-posta veya bölüm ara"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="İsim, e-posta veya bölüm ara..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs focus:border-[#242464] focus:outline-none"
          />
        </div>

        <select
          aria-label="Rol filtresi"
          value={roleFilter}
          onChange={(e) =>
            setRoleFilter(
              e.target.value as "all" | Exclude<UserRole, "guest">
            )
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#141829]"
        >
          <option value="all">Tüm Roller ({managedUsers.length})</option>
          <option value="member">Üye</option>
          <option value="volunteer">Gönüllü</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {filteredUsers.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#475569]">
          Aramanızla eşleşen üye bulunamadı.
        </p>
      ) : (
        <div className="divide-y divide-[#DDE3EE]/60">
          {filteredUsers.map((u) => {
            const isSelf = currentUser?.id === u.id;
            return (
              <div
                key={u.id}
                className="py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm text-[#141829] break-words">
                    {u.name}{" "}
                    <span className="font-mono-label text-xs text-[#475569] break-all">
                      ({u.email})
                    </span>
                    {isSelf && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#242464]/10 px-2 py-0.5 text-[10px] font-semibold text-[#242464]">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        Aktif Oturum
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[#475569]">
                    {u.department ?? "Üniversite Üyesi"}
                    {u.phone ? ` · ${u.phone}` : ""}
                  </p>
                  {u.preferences?.volunteerInterested && (
                    <p className="text-[11px] text-[#242464] mt-0.5">
                      Gönüllü Tercihi: {u.preferences.campusZone} (
                      {u.preferences.availability === "hafta_ici"
                        ? "Hafta İçi"
                        : u.preferences.availability === "hafta_sonu"
                        ? "Hafta Sonu"
                        : "Esnek"}
                      )
                    </p>
                  )}
                </div>
                <select
                  aria-label={`${u.name} rolü`}
                  value={u.role}
                  disabled={isSelf}
                  title={
                    isSelf
                      ? "Güvenlik gereği aktif oturumunuzun kendi yetkisini buradan düşüremezsiniz."
                      : undefined
                  }
                  onChange={(e) => {
                    const res = updateManagedUserRole(
                      u.id,
                      e.target.value as Exclude<UserRole, "guest">
                    );
                    if (res.ok) {
                      onNotify(`${u.name} rolü güncellendi.`);
                    } else if (res.error) {
                      onNotify(res.error);
                    }
                  }}
                  className={`rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white ${
                    isSelf ? "opacity-60 cursor-not-allowed" : ""
                  }`}
                >
                  <option value="member">Üye</option>
                  <option value="volunteer">Gönüllü</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            );
          })}
        </div>
      )}
      </section>

      {/* KVKK Md. 7/11 Veri Silme & Anonimleştirme Talepleri */}
      <section className="rounded-xl border border-[#DDE3EE] bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileWarning
              className="h-5 w-5 text-[#C2590C]"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg font-bold text-[#141829]">
              KVKK Md. 7/11 Veri Silme Talepleri ({kvkkRequests.length})
            </h2>
          </div>
          {pendingKvkkCount > 0 && (
            <span className="rounded-full border border-[#C2590C]/30 bg-[#FFF4EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#7C2D12]">
              {pendingKvkkCount} Bekleyen Talep
            </span>
          )}
        </div>

        <p className="text-xs text-[#475569]">
          Üyelerin Hesabım sayfasından ilettiği kişisel veri silme veya
          anonimleştirme talepleri burada listelenir. İşlem tamamlandığında
          ilgili kayıtlar anonimleştirilir ve denetim izi oluşturulur.
        </p>

        {kvkkError && (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {kvkkError}
          </p>
        )}

        {kvkkRequests.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#475569] rounded-lg border border-dashed border-[#DDE3EE]">
            Henüz KVKK Md. 7/11 kapsamında iletilmiş veri silme talebi
            bulunmuyor.
          </p>
        ) : (
          <div className="divide-y divide-[#DDE3EE]/60">
            {kvkkRequests.map((req) => {
              const isCompleted = req.status === "tamamlandi";
              return (
                <div
                  key={req.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#141829]">
                        {req.userNameMasked}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          isCompleted
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-[#C2590C]/30 bg-[#FFF3E8] text-[#7C2D12]"
                        }`}
                      >
                        {isCompleted ? "Tamamlandı" : "Beklemede"}
                      </span>
                      <span className="font-mono-label text-[11px] text-[#475569]">
                        {req.createdAt}
                      </span>
                    </div>
                    {req.reason && (
                      <p className="text-xs text-[#334155] break-words">
                        Gerekçe: {req.reason}
                      </p>
                    )}
                  </div>

                  {!isCompleted && (
                    <button
                      type="button"
                      disabled={resolvingKvkkId === req.id}
                      onClick={() => handleResolveKvkk(req.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#242464] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1A1A4E] disabled:opacity-60 shrink-0"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {resolvingKvkkId === req.id
                          ? "İşleniyor..."
                          : "Tamamlandı İşaretle"}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
