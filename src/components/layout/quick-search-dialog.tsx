"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { CornerDownLeft, Search } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { NAV_ITEMS } from "@/lib/constants";
import { NAV_ICONS } from "./nav-icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface QuickSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuickSearchDialog({ open, onOpenChange }: QuickSearchDialogProps) {
  const tNav = useTranslations("nav.items");
  const tHeader = useTranslations("header");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const filtered = React.useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return NAV_ITEMS;
    return NAV_ITEMS.filter((item) => {
      const label = tNav(item.id).toLowerCase();
      return label.includes(normalized) || item.id.includes(normalized);
    });
  }, [query, tNav]);

  function handleSelect(href: string) {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden" closeLabel={tCommon("close")}>
        <DialogHeader className="sr-only">
          <DialogTitle>{tHeader("quickSearchTitle")}</DialogTitle>
          <DialogDescription>{tHeader("searchPlaceholder")}</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={tHeader("searchPlaceholder")}
            className="h-8 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
        </div>
        <div className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              {tHeader("quickSearchEmpty")}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {filtered.map((item) => {
                const Icon = NAV_ICONS[item.id];
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item.href)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-surface-hover cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span>{tNav(item.id)}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        {item.phase > 2 && (
                          <Badge variant="neutral">{tCommon("phaseBadge", { phase: item.phase })}</Badge>
                        )}
                        <CornerDownLeft className="h-3.5 w-3.5 text-muted-foreground" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
