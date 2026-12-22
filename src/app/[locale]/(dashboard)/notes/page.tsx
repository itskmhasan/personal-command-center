import { setRequestLocale } from "next-intl/server";
import { NoteManager } from "@/features/notes/components/note-manager";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";

export default async function NotesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user, supabase } = await requireAuthenticatedUser(locale);
  const { data } = await supabase
    .from("notes")
    .select("id, title, content, tags, is_pinned, updated_at")
    .eq("user_id", user.id)
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false });

  return <NoteManager initialNotes={data ?? []} />;
}
