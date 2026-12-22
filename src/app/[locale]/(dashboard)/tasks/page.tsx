import { setRequestLocale } from "next-intl/server";
import { ModulePlaceholder } from "@/components/shared/module-placeholder";

export default async function TasksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ModulePlaceholder moduleKey="tasks" phase={2} />;
}
