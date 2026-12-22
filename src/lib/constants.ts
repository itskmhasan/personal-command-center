export const APP_NAME = "Personal Command Center";
export const DEFAULT_LOCALE = "en" as const;
export const SUPPORTED_LOCALES = ["en", "bn"] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_TIMEZONE = "Asia/Dhaka";
export const DEFAULT_CURRENCY = "BDT";
export const DEFAULT_THEME = "dark";
export const LOCALE_COOKIE_NAME = "PCC_LOCALE";

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;

export const ALLOWED_DOCUMENT_EXTENSIONS = [
  ".pdf",
  ".jpg",
  ".jpeg",
  ".png",
  ".docx",
  ".xlsx",
] as const;

export const MAX_DOCUMENT_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export const DOCUMENTS_STORAGE_BUCKET = "documents";

export type NavItemId =
  | "dashboard"
  | "finance"
  | "documents"
  | "tasks"
  | "notes"
  | "calendar"
  | "family"
  | "tools"
  | "settings";

export interface NavItemConfig {
  id: NavItemId;
  href: string;
  phase: 1 | 2 | 3 | 4 | 5;
  group: "core" | "management" | "system";
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: "dashboard", href: "/dashboard", phase: 1, group: "core" },
  { id: "finance", href: "/finance", phase: 3, group: "core" },
  { id: "tasks", href: "/tasks", phase: 2, group: "core" },
  { id: "notes", href: "/notes", phase: 2, group: "core" },
  { id: "calendar", href: "/calendar", phase: 2, group: "management" },
  { id: "documents", href: "/documents", phase: 4, group: "management" },
  { id: "family", href: "/family", phase: 4, group: "management" },
  { id: "tools", href: "/tools", phase: 5, group: "system" },
  { id: "settings", href: "/settings", phase: 1, group: "system" },
];
