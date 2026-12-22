"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Languages, Check } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { LOCALE_COOKIE_NAME, type AppLocale } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface LanguageSwitcherProps {
  compact?: boolean;
}

export function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("common");
  const th = useTranslations("header");
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  function switchLocale(nextLocale: AppLocale) {
    if (nextLocale === locale) return;
    document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          id="language-switcher"
          variant="outline"
          size={compact ? "icon" : "sm"}
          disabled={isPending}
          aria-label={th("switchLanguage")}
          className="border-border bg-surface hover:bg-surface-hover"
        >
          <Languages className="h-4 w-4 text-muted-foreground" />
          {!compact && (
            <span className="text-xs font-medium">
              {locale === "bn" ? t("bengali") : t("english")}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuLabel>{t("language")}</DropdownMenuLabel>
        <DropdownMenuItem
          id="lang-option-en"
          onClick={() => switchLocale("en")}
          className="justify-between"
        >
          <span>{t("english")}</span>
          {locale === "en" && <Check className="h-3.5 w-3.5 text-primary" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          id="lang-option-bn"
          onClick={() => switchLocale("bn")}
          className="justify-between"
        >
          <span>{t("bengali")}</span>
          {locale === "bn" && <Check className="h-3.5 w-3.5 text-primary" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
