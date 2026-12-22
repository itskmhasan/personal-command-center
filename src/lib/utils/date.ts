import { DEFAULT_TIMEZONE, type AppLocale } from "@/lib/constants";

export function formatLocaleDate(
  date: Date | string,
  locale: AppLocale = "en",
  timeZone: string = DEFAULT_TIMEZONE,
  options?: Intl.DateTimeFormatOptions,
): string {
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return "";

  const intlLocale = locale === "bn" ? "bn-BD" : "en-US";
  return new Intl.DateTimeFormat(intlLocale, {
    timeZone,
    year: "numeric",
    month: "short",
    day: "numeric",
    ...options,
  }).format(parsed);
}

export function formatFullHeaderDate(
  date: Date = new Date(),
  locale: AppLocale = "en",
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  return formatLocaleDate(date, locale, timeZone, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatMonthRangeUtc(
  referenceDate: Date = new Date(),
  timeZone: string = DEFAULT_TIMEZONE,
): { startDate: string; endDate: string; monthLabelKey: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(referenceDate);

  const year = Number(parts.find((p) => p.type === "year")?.value ?? referenceDate.getUTCFullYear());
  const month = Number(parts.find((p) => p.type === "month")?.value ?? referenceDate.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const mm = String(month).padStart(2, "0");
  return {
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
    monthLabelKey: `${year}-${mm}`,
  };
}

export function formatLocaleNumber(value: number, locale: AppLocale = "en"): string {
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US").format(value);
}
