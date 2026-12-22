import { CheckCircle2, ShieldCheck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE, type AppLocale } from "@/lib/constants";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  const locale: AppLocale = localeParam === "bn" ? "bn" : "en";
  setRequestLocale(locale);

  const { user, supabase } = await requireAuthenticatedUser(locale);
  const t = await getTranslations("settings");

  const [{ data: profile }, { data: settings }] = await Promise.all([
    supabase.from("profiles").select("full_name, email, role").eq("id", user.id).maybeSingle(),
    supabase
      .from("user_settings")
      .select("language, timezone, currency")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const role = profile?.role === "owner" ? "owner" : "member";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("preferencesSection.title")}</CardTitle>
          <CardDescription>{t("preferencesSection.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <SettingsForm
            email={profile?.email || user.email || ""}
            role={role}
            defaultValues={{
              fullName:
                profile?.full_name ||
                (typeof user.user_metadata?.full_name === "string"
                  ? user.user_metadata.full_name
                  : ""),
              language: settings?.language === "bn" ? "bn" : settings?.language === "en" ? "en" : locale,
              timezone: settings?.timezone || DEFAULT_TIMEZONE,
              currency: settings?.currency || DEFAULT_CURRENCY,
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>{t("securitySection.title")}</span>
          </CardTitle>
          <CardDescription>{t("securitySection.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2.5">
            {(["rlsActive", "privateStorage", "singleUserGuard"] as const).map((key) => (
              <li
                key={key}
                className="flex items-center gap-2.5 rounded-lg border border-border bg-[#141923] px-3.5 py-2.5 text-xs text-foreground/90"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                <span>{t(`securitySection.${key}`)}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
