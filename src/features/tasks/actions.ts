"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { taskSchema, type TaskFormValues } from "@/lib/validations/productivity";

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

export async function saveTaskAction(values: TaskFormValues): Promise<ActionResult> {
  const parsed = taskSchema.safeParse(values);
  if (!parsed.success) return { ok: false, error: "Invalid task input." };
  const auth = await authenticatedClient();
  if (!auth) return { ok: false, error: "Not authenticated." };

  const payload = {
    title: parsed.data.title,
    description: parsed.data.description || null,
    status: parsed.data.status,
    priority: parsed.data.priority,
    due_date: parsed.data.dueDate || null,
  };

  const query = parsed.data.id
    ? auth.supabase.from("tasks").update(payload).eq("id", parsed.data.id).eq("user_id", auth.user.id)
    : auth.supabase.from("tasks").insert({ ...payload, user_id: auth.user.id });
  const { error } = await query;
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteTaskAction(id: string): Promise<ActionResult> {
  const auth = await authenticatedClient();
  if (!auth) return { ok: false, error: "Not authenticated." };
  const { error } = await auth.supabase.from("tasks").delete().eq("id", id).eq("user_id", auth.user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
