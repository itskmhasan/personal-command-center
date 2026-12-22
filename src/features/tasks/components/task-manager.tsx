"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteTaskAction, saveTaskAction } from "@/features/tasks/actions";
import type { TaskFormValues } from "@/lib/validations/productivity";

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  status: "pending" | "in_progress" | "completed";
  priority: "low" | "medium" | "high";
  due_date: string | null;
}

export function TaskManager({ initialTasks }: { initialTasks: TaskRow[] }) {
  const t = useTranslations("productivity.tasks");
  const tc = useTranslations("common");
  const [tasks, setTasks] = React.useState(initialTasks);
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [priority, setPriority] = React.useState("all");
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const [values, setValues] = React.useState<TaskFormValues>({
    title: "", description: "", status: "pending", priority: "medium", dueDate: "",
  });

  function edit(task: TaskRow) {
    setValues({
      id: task.id,
      title: task.title,
      description: task.description || "",
      status: task.status,
      priority: task.priority,
      dueDate: task.due_date || "",
    });
    setOpen(true);
  }

  function create() {
    setValues({ title: "", description: "", status: "pending", priority: "medium", dueDate: "" });
    setOpen(true);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveTaskAction(values);
      if (!result.ok) {
        toast.error(result.error || tc("errorGeneric"));
        return;
      }
      toast.success(t("saved"));
      setOpen(false);
      window.location.reload();
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const result = await deleteTaskAction(id);
      if (!result.ok) {
        toast.error(result.error || tc("errorGeneric"));
        return;
      }
      setTasks((current) => current.filter((task) => task.id !== id));
      toast.success(t("deleted"));
    });
  }

  function toggleComplete(task: TaskRow) {
    startTransition(async () => {
      const result = await saveTaskAction({
        id: task.id,
        title: task.title,
        description: task.description || "",
        status: task.status === "completed" ? "pending" : "completed",
        priority: task.priority,
        dueDate: task.due_date || "",
      });
      if (!result.ok) toast.error(result.error || tc("errorGeneric"));
      else window.location.reload();
    });
  }

  const filtered = tasks.filter((task) => {
    const matchesQuery =
      task.title.toLowerCase().includes(query.toLowerCase()) ||
      (task.description || "").toLowerCase().includes(query.toLowerCase());
    return matchesQuery &&
      (status === "all" || task.status === status) &&
      (priority === "all" || task.priority === priority);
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
          <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")} className="pl-9" />
            </div>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-lg border border-input bg-[#121720] px-3 text-sm">
              <option value="all">{t("allStatuses")}</option>
              <option value="pending">{t("status.pending")}</option>
              <option value="in_progress">{t("status.in_progress")}</option>
              <option value="completed">{t("status.completed")}</option>
            </select>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="h-9 rounded-lg border border-input bg-[#121720] px-3 text-sm">
              <option value="all">{t("allPriorities")}</option>
              <option value="low">{t("priority.low")}</option>
              <option value="medium">{t("priority.medium")}</option>
              <option value="high">{t("priority.high")}</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">{t("empty")}</div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((task) => (
                <div key={task.id} className="rounded-xl border border-border bg-[#141923] p-4">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      aria-label={task.status === "completed" ? t("reopen") : t("complete")}
                      onClick={() => toggleComplete(task)}
                      className={`mt-0.5 h-5 w-5 shrink-0 rounded border ${task.status === "completed" ? "border-success bg-success" : "border-border"}`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className={`font-medium ${task.status === "completed" ? "text-muted-foreground line-through" : "text-foreground"}`}>{task.title}</p>
                      {task.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{task.description}</p>}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Badge variant={task.priority === "high" ? "danger" : task.priority === "medium" ? "warning" : "neutral"}>{t(`priority.${task.priority}`)}</Badge>
                        {task.due_date && <Badge variant="neutral">{task.due_date}</Badge>}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="icon" onClick={() => edit(task)} aria-label={tc("edit")}><Pencil className="h-4 w-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" onClick={() => remove(task.id)} aria-label={tc("delete")}><Trash2 className="h-4 w-4 text-danger" /></Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc("close")}>
          <DialogHeader>
            <DialogTitle>{values.id ? t("editTask") : t("addTask")}</DialogTitle>
            <DialogDescription>{t("dialogDescription")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="task-title">{t("titleField")}</Label><Input id="task-title" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} maxLength={200} required /></div>
            <div className="space-y-1.5"><Label htmlFor="task-description">{t("description")}</Label><textarea id="task-description" value={values.description || ""} onChange={(e) => setValues({ ...values, description: e.target.value })} className="min-h-24 w-full rounded-lg border border-input bg-[#121720] px-3 py-2 text-sm" maxLength={5000} /></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5"><Label htmlFor="task-status">{t("statusField")}</Label><select id="task-status" value={values.status} onChange={(e) => setValues({ ...values, status: e.target.value as TaskFormValues["status"] })} className="h-9 w-full rounded-lg border border-input bg-[#121720] px-3 text-sm"><option value="pending">{t("status.pending")}</option><option value="in_progress">{t("status.in_progress")}</option><option value="completed">{t("status.completed")}</option></select></div>
              <div className="space-y-1.5"><Label htmlFor="task-priority">{t("priorityField")}</Label><select id="task-priority" value={values.priority} onChange={(e) => setValues({ ...values, priority: e.target.value as TaskFormValues["priority"] })} className="h-9 w-full rounded-lg border border-input bg-[#121720] px-3 text-sm"><option value="low">{t("priority.low")}</option><option value="medium">{t("priority.medium")}</option><option value="high">{t("priority.high")}</option></select></div>
              <div className="space-y-1.5"><Label htmlFor="task-due">{t("dueDate")}</Label><Input id="task-due" type="date" value={values.dueDate || ""} onChange={(e) => setValues({ ...values, dueDate: e.target.value })} /></div>
            </div>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>{tc("cancel")}</Button><Button type="submit" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{tc("save")}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
