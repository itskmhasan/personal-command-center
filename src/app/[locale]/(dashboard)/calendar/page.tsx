import { setRequestLocale } from "next-intl/server";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default async function CalendarPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ModulePlaceholder moduleKey="calendar" phase={2} />;
}
