"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { eventSchema, type EventFormValues } from "@/lib/validations/productivity";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

async function authenticatedClient() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  return user ? { supabase, user } : null;
}

function toIso(date: string, time?: string): string {
  return new Date(`${date}T${time || "00:00"}:00+06:00`).toISOString();
}

export async function saveEventAction(values: EventFormValues): Promise<ActionResult> {
  const parsed = eventSchema.safeParse(values);
  if (!parsed.success) return { ok: false, error: "Invalid event input." };
  const auth = await authenticatedClient();
  if (!auth) return { ok: false, error: "Not authenticated." };

  const payload = {
    title: parsed.data.title,
    description: parsed.data.description || null,
    event_type: parsed.data.eventType,
    starts_at: toIso(parsed.data.startDate, parsed.data.allDay ? undefined : parsed.data.startTime),
    ends_at: parsed.data.endDate
      ? toIso(parsed.data.endDate, parsed.data.allDay ? undefined : parsed.data.endTime)
      : null,
    all_day: parsed.data.allDay,
    recurrence_yearly: parsed.data.recurrenceYearly,
  };

  const query = parsed.data.id
    ? auth.supabase.from("events").update(payload).eq("id", parsed.data.id).eq("user_id", auth.user.id)
    : auth.supabase.from("events").insert({ ...payload, user_id: auth.user.id });
  const { error } = await query;
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteEventAction(id: string): Promise<ActionResult> {
  const auth = await authenticatedClient();
  if (!auth) return { ok: false, error: "Not authenticated." };
  const { error } = await auth.supabase.from("events").delete().eq("id", id).eq("user_id", auth.user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
