"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { SidebarNav } from "./sidebar-nav";
import { TopHeader } from "./top-header";

const SIDEBAR_STORAGE_KEY = "pcc_sidebar_collapsed";
const SIDEBAR_EVENT = "pcc-sidebar-change";

function subscribeSidebarState(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_EVENT, callback);
  };
}

function readSidebarState(fallback: boolean): boolean {
  try {
    const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (stored === "true") return true;
    if (stored === "false") return false;
  } catch {
    // Ignore storage access errors in restricted browsers.
  }
  return fallback;
}

interface DashboardShellProps {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
  userRole: "owner" | "member";
  initialCollapsed?: boolean;
}

export function DashboardShell({
  children,
  userName,
  userEmail,
  userRole,
  initialCollapsed = false,
}: DashboardShellProps) {
  const tCommon = useTranslations("common");
  const tApp = useTranslations("app");
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const collapsed = React.useSyncExternalStore(
    subscribeSidebarState,
    () => readSidebarState(initialCollapsed),
    () => initialCollapsed,
  );

  function toggleCollapsed() {
    const next = !collapsed;
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      window.dispatchEvent(new Event(SIDEBAR_EVENT));
    } catch {
      // Ignore storage write errors.
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen",
          collapsed ? "w-[68px]" : "w-64",
        )}
      >
        <SidebarNav collapsed={collapsed} onToggleCollapse={toggleCollapsed} />
      </aside>

      {/* Mobile Navigation Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0" closeLabel={tCommon("close")}>
          <SheetTitle className="sr-only">{tApp("name")}</SheetTitle>
          <SidebarNav
            collapsed={false}
            showCollapseControl={false}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          userName={userName}
          userEmail={userEmail}
          userRole={userRole}
          onOpenMobileNav={() => setMobileOpen(true)}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
