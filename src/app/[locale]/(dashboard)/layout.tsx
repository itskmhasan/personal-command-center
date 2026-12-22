import { setRequestLocale } from "next-intl/server";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { user, supabase } = await requireAuthenticatedUser(locale);

  const [{ data: profile }, { data: settings }] = await Promise.all([
    supabase.from("profiles").select("full_name, email, role").eq("id", user.id).maybeSingle(),
    supabase
      .from("user_settings")
      .select("sidebar_collapsed")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const userName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "") ||
    user.email?.split("@")[0] ||
    "Owner";

  return (
    <DashboardShell
      userName={userName}
      userEmail={profile?.email || user.email || ""}
      userRole={profile?.role === "owner" ? "owner" : "member"}
      initialCollapsed={Boolean(settings?.sidebar_collapsed)}
    >
      {children}
    </DashboardShell>
  );
}
