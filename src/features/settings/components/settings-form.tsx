"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateSettingsAction } from "@/features/settings/actions";
import { userSettingsSchema, type UserSettingsFormValues } from "@/lib/validations/settings";

interface SettingsFormProps {
  defaultValues: UserSettingsFormValues;
  email: string;
  role: "owner" | "member";
}

export function SettingsForm({ defaultValues, email, role }: SettingsFormProps) {
  const t = useTranslations("settings");
  const tCommon = useTranslations("common");
  const currentLocale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const form = useForm<UserSettingsFormValues>({
    resolver: zodResolver(userSettingsSchema),
    defaultValues,
  });

  function onSubmit(values: UserSettingsFormValues) {
    startTransition(async () => {
      const result = await updateSettingsAction(values);
      if (!result.ok) {
        toast.error(t("preferencesSection.saveError"));
        return;
      }
      toast.success(t("preferencesSection.saved"));
      if (values.language !== currentLocale) {
        router.replace(pathname, { locale: values.language });
      } else {
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="settings-full-name">{t("profileSection.fullName")}</Label>
          <Input id="settings-full-name" {...form.register("fullName")} disabled={isPending} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="settings-email">{t("profileSection.email")}</Label>
          <Input id="settings-email" value={email} disabled readOnly />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="settings-language">{t("preferencesSection.language")}</Label>
          <select
            id="settings-language"
            disabled={isPending}
            {...form.register("language")}
            className="flex h-9 w-full rounded-lg border border-input bg-[#121720] px-3 py-1.5 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            <option value="en">{tCommon("english")}</option>
            <option value="bn">{tCommon("bengali")}</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="settings-timezone">{t("preferencesSection.timezone")}</Label>
          <select
            id="settings-timezone"
            disabled={isPending}
            {...form.register("timezone")}
            className="flex h-9 w-full rounded-lg border border-input bg-[#121720] px-3 py-1.5 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            <option value="Asia/Dhaka">Asia/Dhaka (UTC+6)</option>
            <option value="UTC">UTC</option>
            <option value="Asia/Kolkata">Asia/Kolkata (UTC+5:30)</option>
            <option value="America/New_York">America/New_York</option>
            <option value="Europe/London">Europe/London</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="settings-currency">{t("preferencesSection.currency")}</Label>
          <select
            id="settings-currency"
            disabled={isPending}
            {...form.register("currency")}
            className="flex h-9 w-full rounded-lg border border-input bg-[#121720] px-3 py-1.5 text-sm text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            <option value="BDT">BDT (৳)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="settings-role">{t("profileSection.role")}</Label>
          <Input id="settings-role" value={role} disabled readOnly className="capitalize" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">
          {t("preferencesSection.theme")}: {t("preferencesSection.themeDarkLocked")}
        </p>
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{tCommon("save")}</span>
        </Button>
      </div>
    </form>
  );
}
