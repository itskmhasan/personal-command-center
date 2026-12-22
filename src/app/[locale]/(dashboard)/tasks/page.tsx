import { setRequestLocale } from "next-intl/server";
import { TaskManager } from "@/features/tasks/components/task-manager";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";

export default async function TasksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user, supabase } = await requireAuthenticatedUser(locale);
  const { data } = await supabase
    .from("tasks")
    .select("id, title, description, status, priority, due_date")
    .eq("user_id", user.id)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  return <TaskManager initialTasks={data ?? []} />;
}
