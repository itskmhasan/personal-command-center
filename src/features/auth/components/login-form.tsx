"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations, useLocale } from "next-intl";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createLoginSchema, type LoginFormValues } from "@/lib/validations/auth";
import { signInAction } from "@/features/auth/actions";

interface LoginFormProps {
  supabaseConfigured: boolean;
  initialError?: string;
  signedOut?: boolean;
  nextPath?: string | null;
}

export function LoginForm({
  supabaseConfigured,
  initialError,
  signedOut,
  nextPath,
}: LoginFormProps) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(() => {
    if (initialError === "unauthorized") return t("unauthorizedOwner");
    if (initialError === "unconfigured") return null;
    return null;
  });
  const [isPending, startTransition] = React.useTransition();

  const schema = React.useMemo(
    () =>
      createLoginSchema({
        emailRequired: t("validation.emailRequired"),
        passwordRequired: t("validation.passwordRequired"),
      }),
    [t],
  );

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  function onSubmit(values: LoginFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = await signInAction({
        email: values.email,
        password: values.password,
        locale,
        nextPath,
      });
      if (result?.error === "unconfigured") {
        setServerError(t("unconfiguredDescription"));
      } else if (result?.error === "unauthorized") {
        setServerError(t("unauthorizedOwner"));
      } else if (result?.error === "invalid") {
        setServerError(t("invalidCredentials"));
      } else if (result?.error) {
        setServerError(t("invalidCredentials"));
      }
    });
  }

  return (
    <div className="space-y-5">
      {!supabaseConfigured && (
        <div
          role="alert"
          className="flex gap-3 rounded-lg border border-warning/30 bg-warning-muted p-3.5 text-xs text-foreground"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div className="space-y-1">
            <p className="font-semibold text-warning">{t("unconfiguredTitle")}</p>
            <p className="leading-relaxed text-muted-foreground">{t("unconfiguredDescription")}</p>
          </div>
        </div>
      )}

      {signedOut && !serverError && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-success/30 bg-success-muted px-3.5 py-2.5 text-xs text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{t("signedOutSuccess")}</span>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger-muted px-3.5 py-2.5 text-xs text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="login-email">{t("emailLabel")}</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder={t("emailPlaceholder")}
            disabled={isPending || !supabaseConfigured}
            aria-invalid={Boolean(form.formState.errors.email)}
            {...form.register("email")}
          />
          {form.formState.errors.email && (
            <p className="text-xs text-danger">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="login-password">{t("passwordLabel")}</Label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder={t("passwordPlaceholder")}
              disabled={isPending || !supabaseConfigured}
              className="pr-10"
              aria-invalid={Boolean(form.formState.errors.password)}
              {...form.register("password")}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.formState.errors.password && (
            <p className="text-xs text-danger">{form.formState.errors.password.message}</p>
          )}
        </div>

        <Button
          id="login-submit"
          type="submit"
          className="w-full"
          size="lg"
          disabled={isPending || !supabaseConfigured}
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t("signingIn")}
            </>
          ) : (
            t("signInButton")
          )}
        </Button>
      </form>

      <div className="flex items-start gap-2 rounded-lg border border-border bg-[#121720] px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
        <span>{t("securityNote")}</span>
      </div>
    </div>
  );
}
