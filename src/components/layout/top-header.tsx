"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { LogOut, Menu, Search, Settings } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { signOutAction } from "@/features/auth/actions";
import { getInitials } from "@/lib/utils";
import { LanguageSwitcher } from "@/components/shared/language-switcher";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { QuickSearchDialog } from "./quick-search-dialog";

interface TopHeaderProps {
  userName: string;
  userEmail: string;
  userRole: "owner" | "member";
  onOpenMobileNav: () => void;
}

export function TopHeader({
  userName,
  userEmail,
  userRole,
  onOpenMobileNav,
}: TopHeaderProps) {
  const tHeader = useTranslations("header");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  function handleSignOut() {
    startTransition(async () => {
      await signOutAction(locale);
    });
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onOpenMobileNav}
            aria-label={tCommon("openMenu")}
            className="lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-9 w-full max-w-xs items-center gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs text-muted-foreground transition-colors hover:border-border/80 hover:bg-surface-hover cursor-pointer"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{tCommon("search")}</span>
            <kbd className="ml-auto hidden rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
              ⌘K
            </kbd>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <Badge variant="neutral" className="hidden sm:inline-flex">
            {tCommon("timezone")}
          </Badge>
          <LanguageSwitcher />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                id="user-menu-trigger"
                type="button"
                aria-label={tHeader("userMenuLabel")}
                className="flex items-center gap-2 rounded-full border border-border bg-surface p-0.5 pr-2.5 text-left transition-colors hover:bg-surface-hover cursor-pointer"
              >
                <Avatar className="h-7 w-7">
                  <AvatarFallback>{getInitials(userName || userEmail)}</AvatarFallback>
                </Avatar>
                <span className="hidden max-w-[120px] truncate text-xs font-medium text-foreground sm:inline">
                  {userName || userEmail}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-foreground">
                    {userName || userEmail}
                  </span>
                  {userRole === "owner" && <Badge variant="default">{tHeader("ownerBadge")}</Badge>}
                </div>
                <p className="truncate text-[11px] font-normal text-muted-foreground">
                  {userEmail}
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <Settings />
                  <span>{tHeader("profile")}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                id="sign-out-button"
                disabled={isPending}
                onClick={handleSignOut}
                className="text-danger focus:bg-danger-muted focus:text-danger"
              >
                <LogOut />
                <span>{tHeader("signOut")}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <QuickSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
