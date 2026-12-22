"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { noteSchema, type NoteFormValues } from "@/lib/validations/productivity";

export interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
}

async function authenticatedClient() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  return user ? { supabase, user } : null;
}

export async function saveNoteAction(values: NoteFormValues): Promise<ActionResult> {
  const parsed = noteSchema.safeParse(values);
  if (!parsed.success) return { ok: false, error: "Invalid note input." };
  const auth = await authenticatedClient();
  if (!auth) return { ok: false, error: "Not authenticated." };

  const payload = {
    title: parsed.data.title,
    content: parsed.data.content || "",
    tags: parsed.data.tags,
    is_pinned: parsed.data.isPinned,
  };

  if (parsed.data.id) {
    const { error } = await auth.supabase
      .from("notes")
      .update(payload)
      .eq("id", parsed.data.id)
      .eq("user_id", auth.user.id);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/", "layout");
    return { ok: true, id: parsed.data.id };
  }

  const { data, error } = await auth.supabase
    .from("notes")
    .insert({ ...payload, user_id: auth.user.id })
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true, id: data.id };
}

export async function deleteNoteAction(id: string): Promise<ActionResult> {
  const auth = await authenticatedClient();
  if (!auth) return { ok: false, error: "Not authenticated." };
  const { error } = await auth.supabase.from("notes").delete().eq("id", id).eq("user_id", auth.user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
