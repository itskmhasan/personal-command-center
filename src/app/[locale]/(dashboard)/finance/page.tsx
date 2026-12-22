import { setRequestLocale } from "next-intl/server";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default async function FinancePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ModulePlaceholder moduleKey="finance" phase={3} />;
}
