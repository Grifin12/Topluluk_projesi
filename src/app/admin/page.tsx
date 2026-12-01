import { cookies } from "next/headers";
import dynamicImport from "next/dynamic";
import { notFound, redirect } from "next/navigation";
import {
  DEMO_ROLE_COOKIE,
  isDemoAuthEnabled,
  verifyDemoRoleToken,
} from "@/lib/demo-auth";
import { getServerActorContext } from "@/services/supabase-repository";
import { AdminAccessGate } from "@/components/admin/AdminAccessGate";

export const dynamic = "force-dynamic";

const AdminPanelClient = dynamicImport(() =>
  import("@/components/admin/AdminPanelClient").then(
    (mod) => mod.AdminPanelClient
  )
);

export default async function AdminPage() {
  const actor = await getServerActorContext();
  let serverRole = actor.role;
  const demoEnabled = isDemoAuthEnabled();

  if (
    actor.mode === "local" &&
    serverRole !== "volunteer" &&
    serverRole !== "admin" &&
    demoEnabled
  ) {
    const cookieStore = await cookies();
    const token = cookieStore.get(DEMO_ROLE_COOKIE)?.value;
    serverRole = await verifyDemoRoleToken(token);
  }

  if (serverRole !== "volunteer" && serverRole !== "admin") {
    if (actor.mode === "local" && demoEnabled) {
      return <AdminAccessGate />;
    }
    if (!actor.user) {
      redirect("/giris?next=/admin");
    }
    notFound();
  }

  return <AdminPanelClient serverRole={serverRole} />;
}
