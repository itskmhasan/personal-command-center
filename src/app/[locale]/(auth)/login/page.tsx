import { getTranslations, setRequestLocale } from "next-intl/server";
import { ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/features/auth/components/login-form";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; signedOut?: string; next?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const t = await getTranslations("auth");
  const tApp = await getTranslations("app");
  const supabaseConfigured = isSupabaseConfigured();

  return (
    <div className="w-full max-w-md space-y-6">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-primary/30 bg-primary-muted text-primary">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t("loginTitle")}</h1>
        <p className="text-sm text-muted-foreground">{tApp("tagline")}</p>
      </div>

      <Card className="shadow-xl shadow-black/25">
        <CardHeader className="pb-4">
          <CardTitle>{tApp("name")}</CardTitle>
          <CardDescription>{t("loginSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm
            supabaseConfigured={supabaseConfigured}
            initialError={query.error}
            signedOut={query.signedOut === "1"}
            nextPath={query.next}
          />
        </CardContent>
      </Card>
    </div>
  );
}
