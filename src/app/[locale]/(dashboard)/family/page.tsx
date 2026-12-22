import { setRequestLocale } from "next-intl/server";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default async function FamilyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ModulePlaceholder moduleKey="family" phase={4} />;
}
