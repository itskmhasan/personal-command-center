"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import ReactMarkdown from "react-markdown";
import { Loader2, Pencil, Pin, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteNoteAction, saveNoteAction } from "@/features/notes/actions";
import type { NoteFormValues } from "@/lib/validations/productivity";

interface NoteRow {
  id: string;
  title: string;
  content: string;
  tags: string[];
  is_pinned: boolean;
  updated_at: string;
}

export function NoteManager({ initialNotes }: { initialNotes: NoteRow[] }) {
  const t = useTranslations("productivity.notes");
  const tc = useTranslations("common");
  const [notes, setNotes] = React.useState(initialNotes);
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [preview, setPreview] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const [autoSaveState, setAutoSaveState] = React.useState<"idle" | "saving" | "saved" | "error">("idle");
  const [dirty, setDirty] = React.useState(false);
  const [values, setValues] = React.useState<NoteFormValues>({
    title: "", content: "", tags: [], isPinned: false,
  });
  const [tagText, setTagText] = React.useState("");

  function create() {
    setValues({ title: "", content: "", tags: [], isPinned: false });
    setTagText("");
    setPreview(false);
    setOpen(true);
    setDirty(false);
    setAutoSaveState("idle");
  }

  function edit(note: NoteRow) {
    setValues({
      id: note.id,
      title: note.title,
      content: note.content,
      tags: note.tags,
      isPinned: note.is_pinned,
    });
    setTagText(note.tags.join(", "));
    setPreview(false);
    setOpen(true);
    setDirty(false);
    setAutoSaveState("idle");
  }

  React.useEffect(() => {
    if (!open || !dirty || values.title.trim().length === 0) return;
    const timer = window.setTimeout(() => {
      setAutoSaveState("saving");
      const tags = tagText.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 20);
      void saveNoteAction({ ...values, tags }).then((result) => {
        if (!result.ok) {
          setAutoSaveState("error");
          return;
        }
        if (!values.id && result.id) setValues((current) => ({ ...current, id: result.id }));
        setAutoSaveState("saved");
        setDirty(false);
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [open, dirty, values, tagText]);

  React.useEffect(() => {
    if (!dirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  function save(event: React.FormEvent) {
    event.preventDefault();
    const tags = tagText.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 20);
    startTransition(async () => {
      const result = await saveNoteAction({ ...values, tags });
      if (!result.ok) {
        toast.error(result.error || tc("errorGeneric"));
        return;
      }
      setDirty(false);
      toast.success(t("saved"));
      setOpen(false);
      window.location.reload();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const result = await deleteNoteAction(id);
      if (!result.ok) toast.error(result.error || tc("errorGeneric"));
      else {
        setNotes((current) => current.filter((note) => note.id !== id));
        toast.success(t("deleted"));
      }
    });
  }

  const filtered = notes.filter((note) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return note.title.toLowerCase().includes(needle) ||
      note.content.toLowerCase().includes(needle) ||
      note.tags.some((tag) => tag.toLowerCase().includes(needle));
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button onClick={create}><Plus className="h-4 w-4" />{t("add")}</Button>
      </div>

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")} className="pl-9" />
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">{t("empty")}</div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((note) => (
                <article key={note.id} className="rounded-xl border border-border bg-[#141923] p-4">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {note.is_pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-primary" />}
                        <h2 className="truncate font-medium">{note.title}</h2>
                      </div>
                      <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">{note.content || t("noContent")}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="icon" onClick={() => edit(note)} aria-label={tc("edit")}><Pencil className="h-4 w-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" onClick={() => remove(note.id)} aria-label={tc("delete")}><Trash2 className="h-4 w-4 text-danger" /></Button>
                    </div>
                  </div>
                  {note.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {note.tags.map((tag) => <Badge key={tag} variant="neutral">#{tag}</Badge>)}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl" closeLabel={tc("close")}>
          <DialogHeader>
            <DialogTitle>{values.id ? t("editNote") : t("addNote")}</DialogTitle>
            <DialogDescription>{t("dialogDescription")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="note-title">{t("titleField")}</Label><Input id="note-title" value={values.title} onChange={(e) => { setValues({ ...values, title: e.target.value }); setDirty(true); setAutoSaveState("idle"); }} maxLength={200} required /></div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Label htmlFor="note-content">{t("content")}</Label><span className="text-[11px] text-muted-foreground">{autoSaveState === "saving" ? t("saving") : autoSaveState === "saved" ? t("autoSaved") : autoSaveState === "error" ? t("autoSaveError") : ""}</span></div>
                <Button type="button" size="sm" variant="ghost" onClick={() => setPreview((current) => !current)}>{preview ? t("editMarkdown") : t("preview")}</Button>
              </div>
              {preview ? (
                <div className="min-h-52 rounded-lg border border-input bg-[#121720] px-4 py-3 text-sm prose prose-invert max-w-none"><ReactMarkdown>{values.content || ""}</ReactMarkdown></div>
              ) : (
                <textarea id="note-content" value={values.content || ""} onChange={(e) => { setValues({ ...values, content: e.target.value }); setDirty(true); setAutoSaveState("idle"); }} className="min-h-52 w-full rounded-lg border border-input bg-[#121720] px-3 py-2 font-mono text-sm" maxLength={100000} />
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <div className="space-y-1.5"><Label htmlFor="note-tags">{t("tags")}</Label><Input id="note-tags" value={tagText} onChange={(e) => { setTagText(e.target.value); setDirty(true); setAutoSaveState("idle"); }} placeholder={t("tagsPlaceholder")} /></div>
              <label className="flex h-9 items-center gap-2 self-end text-sm"><input type="checkbox" checked={values.isPinned} onChange={(e) => { setValues({ ...values, isPinned: e.target.checked }); setDirty(true); setAutoSaveState("idle"); }} />{t("pinned")}</label>
            </div>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>{tc("cancel")}</Button><Button type="submit" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{tc("save")}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
