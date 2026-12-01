"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  FileEdit,
  FilePlus2,
  HeartHandshake,
  Lock,
  Newspaper,
  PawPrint,
  RotateCcw,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { getRoleLabel } from "@/lib/formatters";
import { Animal } from "@/types/domain";
import { AnimalEditModal } from "@/components/AnimalEditModal";
import { AdminAccessGate } from "@/components/admin/AdminAccessGate";
import { AdminAnimalsSection } from "@/components/admin/AdminAnimalsSection";
import { AdminApplicationsSection } from "@/components/admin/AdminApplicationsSection";
import { AdminRehomingRequestsSection } from "@/components/admin/AdminRehomingRequestsSection";
import { AdminOnlyLockCard } from "@/components/admin/AdminOnlyLockCard";
import { SITE_CONTENT_SECTIONS } from "@/components/admin/AdminSiteContentSection";

// Yalnızca Admin oturumunda indirilen dinamik modüller (Gönüllü tarayıcısına gönderilmez)
const AdminDonationsSection = dynamic(
  () =>
    import("@/components/admin/AdminDonationsSection").then(
      (m) => m.AdminDonationsSection
    ),
  { ssr: false }
);

const AdminNewsSection = dynamic(
  () =>
    import("@/components/admin/AdminNewsSection").then(
      (m) => m.AdminNewsSection
    ),
  { ssr: false }
);

const AdminUsersSection = dynamic(
  () =>
    import("@/components/admin/AdminUsersSection").then(
      (m) => m.AdminUsersSection
    ),
  { ssr: false }
);

const AdminSiteContentSection = dynamic(
  () =>
    import("@/components/admin/AdminSiteContentSection").then(
      (m) => m.AdminSiteContentSection
    ),
  { ssr: false }
);

const AdminAuditLogsSection = dynamic(
  () =>
    import("@/components/admin/AdminAuditLogsSection").then(
      (m) => m.AdminAuditLogsSection
    ),
  { ssr: false }
);

type AdminSectionId =
  | "ilanlar"
  | "basvurular"
  | "ilan_talepleri"
  | "bagis"
  | "haberler"
  | "uyeler"
  | "icerikler"
  | "loglar";

export function AdminPanelClient({
  serverRole,
}: {
  serverRole: "volunteer" | "admin";
}) {
  const router = useRouter();
  const {
    dataMode,
    demoAuthEnabled,
    storageWarning,
    currentUser,
    animals,
    applications,
    rehomingRequests,
    campaigns,
    newsPosts,
    managedUsers,
    auditLogs,
    isHydrated,
    loginAsRole,
    loadAdminData,
    resetDemoData,
  } = useDemoStore();

  const [activeSection, setActiveSection] = useState<AdminSectionId>("ilanlar");
  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const syncedServerRoleRef = useRef(false);

  const clientRole = currentUser?.role;
  const needsDemoRoleSync =
    isHydrated &&
    dataMode === "local" &&
    demoAuthEnabled &&
    clientRole !== "volunteer" &&
    clientRole !== "admin";

  // Sunucu tarafından doğrulanmış rol ile aktif oturum rolü senkronize edilir;
  // istemci durumu hiçbir koşulda serverRole üzerine çıkamaz.
  const effectiveRole: "volunteer" | "admin" | null =
    clientRole === "admin" && serverRole === "admin"
      ? "admin"
      : clientRole === "volunteer" ||
        (clientRole === "admin" && serverRole === "volunteer")
      ? "volunteer"
      : null;

  useEffect(() => {
    if (!needsDemoRoleSync || syncedServerRoleRef.current) return;
    syncedServerRoleRef.current = true;
    void loginAsRole(serverRole);
  }, [needsDemoRoleSync, serverRole, loginAsRole]);

  useEffect(() => {
    if (!isHydrated || dataMode !== "supabase" || !effectiveRole) return;
    void loadAdminData(effectiveRole);
  }, [isHydrated, dataMode, effectiveRole, loadAdminData]);

  const handleSwitchRole = async (nextRole: "volunteer" | "admin") => {
    if (!demoAuthEnabled) return;
    await loginAsRole(nextRole);
    router.refresh();
  };

  const handleResetDemo = async () => {
    if (!demoAuthEnabled || dataMode !== "local") return;
    await resetDemoData();
    router.refresh();
  };

  if (!isHydrated || (needsDemoRoleSync && !syncedServerRoleRef.current)) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-sm text-[#475569]">
        Yönetim paneli yükleniyor...
      </div>
    );
  }

  if (!effectiveRole) {
    if (needsDemoRoleSync) {
      return (
        <div className="mx-auto max-w-6xl px-4 py-16 text-sm text-[#475569]">
          Yönetim paneli oturumu senkronize ediliyor...
        </div>
      );
    }
    return <AdminAccessGate />;
  }

  const isAdmin = effectiveRole === "admin";
  const displayName = currentUser?.name ?? getRoleLabel(effectiveRole);

  const activeAnimalsCount = animals.filter(
    (a) => a.status !== "yuva_buldu"
  ).length;
  const pendingApplicationsCount = applications.filter(
    (a) => a.status === "inceleniyor" || a.status === "on_gorusme"
  ).length;

  const navGroups = [
    {
      groupTitle: "Sahiplendirme Operasyonları",
      groupSubtitle: "Gönüllü & Admin",
      items: [
        {
          id: "ilanlar" as const,
          label: "İlanlar & Yeni Kayıt",
          count: animals.length,
          icon: PawPrint,
          adminOnly: false,
        },
        {
          id: "basvurular" as const,
          label: "Sahiplenme Başvuruları",
          count: applications.length,
          icon: ClipboardList,
          adminOnly: false,
        },
        {
          id: "ilan_talepleri" as const,
          label: "İlan Talepleri (Üyeden)",
          count: rehomingRequests.length,
          icon: FilePlus2,
          adminOnly: false,
        },
      ],
    },
    {
      groupTitle: "Kurumsal Yönetim",
      groupSubtitle: "Yalnızca Admin",
      items: [
        {
          id: "bagis" as const,
          label: "Bağış Kanalı, IBAN & Fonlar",
          count: campaigns.length,
          icon: HeartHandshake,
          adminOnly: true,
        },
        {
          id: "haberler" as const,
          label: "Haberler & Duyurular",
          count: newsPosts.length,
          icon: Newspaper,
          adminOnly: true,
        },
        {
          id: "uyeler" as const,
          label: "Üye & Rol Yetkileri",
          count: managedUsers.length,
          icon: Users,
          adminOnly: true,
        },
        {
          id: "icerikler" as const,
          label: "Sayfa İçerikleri",
          count: SITE_CONTENT_SECTIONS.length,
          icon: FileEdit,
          adminOnly: true,
        },
        {
          id: "loglar" as const,
          label: "Denetim Logları",
          count: auditLogs.length,
          icon: ScrollText,
          adminOnly: true,
        },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <header className="space-y-4 border-b border-[#DDE3EE] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[#242464] font-mono-label text-xs font-semibold uppercase">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                Aktif Rol: {getRoleLabel(effectiveRole)} ({displayName})
              </span>
            </div>
            <h1 className="font-display text-3xl font-bold text-[#141829] mt-1">
              Topluluk Yönetim &amp; Gönüllü Paneli
            </h1>
          </div>

          {demoAuthEnabled && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleSwitchRole(isAdmin ? "volunteer" : "admin")
                }
                className="rounded-lg border border-[#242464]/30 bg-[#242464]/5 px-3.5 py-2 text-xs font-semibold text-[#242464] hover:bg-[#242464]/10"
              >
                {isAdmin ? "Gönüllü Yetkisini Test Et" : "Admin Yetkisine Geç"}
              </button>
              {dataMode === "local" && (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDE3EE] bg-white px-3.5 py-2 text-xs font-semibold text-[#141829] hover:bg-[#F5F7FA]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Demo Verilerini Sıfırla</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div
          className={`rounded-xl border p-3.5 text-xs flex items-start gap-3 ${
            isAdmin
              ? "border-[#242464] bg-[#242464] text-slate-100"
              : "border-[#C2590C]/30 bg-[#FFF4EB] text-[#141829]"
          }`}
        >
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            {isAdmin ? (
              <>
                <strong>Admin Yetkisi:</strong> Tüm operasyonel ilan/başvuru
                işlemlerine ve kurumsal ayarlara (MamaKumbarası URL, IBAN, fon
                silme, haberler, roller) tam erişiminiz vardır.
              </>
            ) : (
              <>
                <strong>Gönüllü Yetkisi (Kısıtlı):</strong>{" "}
                <em>Sahiplendirme Operasyonları</em> grubunda ilan ekleyip
                düzenleyebilir ve ön görüşme notu yazabilirsiniz.{" "}
                <em>Kurumsal Yönetim</em> modülleri sunucu koruması gereği
                yalnızca Admin oturumunda yüklenir.
              </>
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: "Yuva Bekleyen İlan",
              value: activeAnimalsCount,
              target: "ilanlar" as const,
            },
            {
              label: "Bekleyen Başvuru",
              value: pendingApplicationsCount,
              target: "basvurular" as const,
            },
            {
              label: "Aktif Bağış Fonu",
              value: campaigns.length,
              target: "bagis" as const,
            },
            {
              label: "Yayındaki Duyuru",
              value: newsPosts.length,
              target: "haberler" as const,
            },
          ].map((stat) => (
            <button
              key={stat.target}
              type="button"
              onClick={() => setActiveSection(stat.target)}
              className={`text-left rounded-xl border p-4 transition-colors ${
                activeSection === stat.target
                  ? "border-[#242464] bg-white shadow-sm"
                  : "border-[#DDE3EE] bg-white/80 hover:bg-white"
              }`}
            >
              <p className="font-mono-label text-xl font-bold text-[#242464]">
                {stat.value}
              </p>
              <p className="text-xs font-medium text-[#475569] mt-0.5">
                {stat.label}
              </p>
            </button>
          ))}
        </div>

        {storageWarning && (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950"
          >
            {storageWarning}
          </div>
        )}

        {actionFeedback && (
          <div
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900 flex items-center justify-between"
          >
            <span>{actionFeedback}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="text-emerald-700 underline ml-4"
            >
              Kapat
            </button>
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside
          aria-label="Gruplanmış yönetim menüsü"
          className="lg:col-span-3 space-y-5 lg:sticky lg:top-24"
        >
          {navGroups.map((group) => (
            <div
              key={group.groupTitle}
              className="rounded-xl border border-[#DDE3EE] bg-white p-3.5 shadow-sm space-y-2"
            >
              <div className="px-2 pb-1 border-b border-[#DDE3EE]/60 flex items-center justify-between gap-2">
                <span className="font-mono-label text-[11px] font-semibold uppercase tracking-wider text-[#242464]">
                  {group.groupTitle}
                </span>
                <span className="text-[10px] text-[#475569]">
                  {group.groupSubtitle}
                </span>
              </div>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#242464] text-white"
                          : "text-[#141829] hover:bg-[#F5F7FA]"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {item.adminOnly && !isAdmin && (
                          <Lock
                            className={`h-3 w-3 ${
                              active ? "text-amber-300" : "text-[#C2590C]"
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`font-mono-label rounded-full px-1.5 py-0.5 text-[10px] ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-[#F5F7FA] text-[#475569]"
                          }`}
                        >
                          {item.count}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        <div className="lg:col-span-9 min-w-0">
          {activeSection === "ilanlar" && (
            <AdminAnimalsSection
              isAdmin={isAdmin}
              onEditAnimal={setEditingAnimal}
              onNotify={setActionFeedback}
            />
          )}

          {activeSection === "basvurular" && (
            <AdminApplicationsSection
              isAdmin={isAdmin}
              onNotify={setActionFeedback}
            />
          )}

          {activeSection === "ilan_talepleri" && (
            <AdminRehomingRequestsSection
              isAdmin={isAdmin}
              onNotify={setActionFeedback}
            />
          )}

          {activeSection === "bagis" &&
            (isAdmin ? (
              <AdminDonationsSection
                isAdmin={isAdmin}
                onSwitchToAdmin={
                  demoAuthEnabled ? () => handleSwitchRole("admin") : undefined
                }
                onNotify={setActionFeedback}
              />
            ) : (
              <AdminOnlyLockCard
                title="Bağış Kanalı, IBAN & Fon Yönetimi Yalnızca Admin Yetkisindedir"
                description="MamaKumbarası yönlendirme adresi, IBAN bilgileri, 2860 sayılı Kanun izin metni ve destek fonları yalnızca Admin tarafından düzenlenebilir veya silinebilir."
                onSwitchToAdmin={
                  demoAuthEnabled ? () => handleSwitchRole("admin") : undefined
                }
              />
            ))}

          {activeSection === "haberler" &&
            (isAdmin ? (
              <AdminNewsSection
                isAdmin={isAdmin}
                onSwitchToAdmin={
                  demoAuthEnabled ? () => handleSwitchRole("admin") : undefined
                }
                onNotify={setActionFeedback}
              />
            ) : (
              <AdminOnlyLockCard
                title="Haber & Duyuru Yönetimi Yalnızca Admin Yetkisindedir"
                description="Resmi topluluk duyuruları, etkinlik çağrıları ve faaliyet raporları yalnızca Admin tarafından yayınlanıp kaldırılabilir."
                onSwitchToAdmin={
                  demoAuthEnabled ? () => handleSwitchRole("admin") : undefined
                }
              />
            ))}

          {activeSection === "uyeler" &&
            (isAdmin ? (
              <AdminUsersSection
                isAdmin={isAdmin}
                onSwitchToAdmin={
                  demoAuthEnabled ? () => handleSwitchRole("admin") : undefined
                }
                onNotify={setActionFeedback}
              />
            ) : (
              <AdminOnlyLockCard
                title="Üye ve Gönüllü Yetkilendirmesi Yalnızca Admin Yetkisindedir"
                description="Yeni gönüllü atama veya rol yükseltme işlemleri güvenlik ve RLS ilkesi gereği yalnızca Admin tarafından yapılır."
                onSwitchToAdmin={
                  demoAuthEnabled ? () => handleSwitchRole("admin") : undefined
                }
              />
            ))}

          {activeSection === "icerikler" &&
            (isAdmin ? (
              <AdminSiteContentSection
                isAdmin={isAdmin}
                onSwitchToAdmin={
                  demoAuthEnabled ? () => handleSwitchRole("admin") : undefined
                }
                onNotify={setActionFeedback}
              />
            ) : (
              <AdminOnlyLockCard
                title="Sayfa İçerikleri Yönetimi Yalnızca Admin Yetkisindedir"
                description="Anasayfa vitrin metinleri, iletişim bilgileri, barınak ziyaret saatleri ve hakkımızda içerikleri yalnızca Admin tarafından düzenlenebilir."
                onSwitchToAdmin={
                  demoAuthEnabled ? () => handleSwitchRole("admin") : undefined
                }
              />
            ))}

          {activeSection === "loglar" &&
            (isAdmin ? (
              <AdminAuditLogsSection
                isAdmin={isAdmin}
                onSwitchToAdmin={
                  demoAuthEnabled ? () => handleSwitchRole("admin") : undefined
                }
              />
            ) : (
              <AdminOnlyLockCard
                title="Salt Okunur Denetim Logları Yalnızca Admin Yetkisindedir"
                description="Güvenlik ve KVKK denetim izleri yalnızca Yönetim Kurulu (Admin) tarafından görüntülenebilir."
                onSwitchToAdmin={
                  demoAuthEnabled ? () => handleSwitchRole("admin") : undefined
                }
              />
            ))}
        </div>
      </div>

      {editingAnimal && (
        <AnimalEditModal
          animal={editingAnimal}
          isOpen={true}
          onClose={() => {
            setEditingAnimal(null);
            setActionFeedback("İlan bilgileri güncellendi.");
          }}
        />
      )}
    </div>
  );
}
