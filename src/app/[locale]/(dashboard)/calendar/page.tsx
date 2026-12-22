import { setRequestLocale } from "next-intl/server";
import { CalendarManager } from "@/features/calendar/components/calendar-manager";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";

export default async function CalendarPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user, supabase } = await requireAuthenticatedUser(locale);
  const { data } = await supabase
    .from("events")
    .select("id, title, description, event_type, starts_at, ends_at, all_day, recurrence_yearly")
    .eq("user_id", user.id)
    .order("starts_at", { ascending: true });

  return <CalendarManager initialEvents={data ?? []} />;
}
