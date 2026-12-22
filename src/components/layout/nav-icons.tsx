import {
  CalendarDays,
  CheckSquare,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { NavItemId } from "@/lib/constants";

export const NAV_ICONS: Record<NavItemId, LucideIcon> = {
  dashboard: LayoutDashboard,
  finance: Wallet,
  tasks: CheckSquare,
  notes: FileText,
  calendar: CalendarDays,
  documents: FolderOpen,
  family: Users,
  tools: Wrench,
  settings: Settings,
};
