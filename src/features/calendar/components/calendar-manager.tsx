"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteEventAction, saveEventAction } from "@/features/calendar/actions";
import type { EventFormValues } from "@/lib/validations/productivity";

interface EventRow {
  id: string;
  title: string;
  description: string | null;
  event_type: "general" | "birthday" | "important" | "bill" | "reminder";
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  recurrence_yearly: boolean;
}

function pad(value: number) { return String(value).padStart(2, "0"); }
function dateKey(date: Date) { return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`; }

export function CalendarManager({ initialEvents }: { initialEvents: EventRow[] }) {
  const t = useTranslations("productivity.calendar");
  const tc = useTranslations("common");
  const [events, setEvents] = React.useState(initialEvents);
  const [month, setMonth] = React.useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const [values, setValues] = React.useState<EventFormValues>({
    title: "", description: "", eventType: "general",
    startDate: dateKey(new Date()), startTime: "09:00",
    endDate: "", endTime: "10:00", allDay: true, recurrenceYearly: false,
  });

  function create(date?: string) {
    setValues({
      title: "", description: "", eventType: "general",
      startDate: date || dateKey(new Date()), startTime: "09:00",
      endDate: "", endTime: "10:00", allDay: true, recurrenceYearly: false,
    });
    setOpen(true);
  }

  function edit(event: EventRow) {
    const start = new Date(event.starts_at);
    const end = event.ends_at ? new Date(event.ends_at) : null;
    setValues({
      id: event.id,
      title: event.title,
      description: event.description || "",
      eventType: event.event_type,
      startDate: dateKey(start),
      startTime: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
      endDate: end ? dateKey(end) : "",
      endTime: end ? `${pad(end.getHours())}:${pad(end.getMinutes())}` : "",
      allDay: event.all_day,
      recurrenceYearly: event.recurrence_yearly,
    });
    setOpen(true);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveEventAction(values);
      if (!result.ok) toast.error(result.error || tc("errorGeneric"));
      else {
        toast.success(t("saved"));
        setOpen(false);
        window.location.reload();
      }
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const result = await deleteEventAction(id);
      if (!result.ok) toast.error(result.error || tc("errorGeneric"));
      else {
        setEvents((current) => current.filter((event) => event.id !== id));
        toast.success(t("deleted"));
      }
    });
  }

  const gridStart = new Date(month.getFullYear(), month.getMonth(), 1 - month.getDay());
  const days = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    return date;
  });

  function eventForDay(date: Date) {
    const key = dateKey(date);
    return events.filter((event) => {
      const startKey = dateKey(new Date(event.starts_at));
      if (event.recurrence_yearly) {
        const start = new Date(event.starts_at);
        return date.getMonth() === start.getMonth() && date.getDate() === start.getDate();
      }
      return startKey === key;
    });
  }

  const monthLabel = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(month);
  const weekDays = t.raw("weekDays") as string[];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button onClick={() => create()}><Plus className="h-4 w-4" />{t("add")}</Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{monthLabel}</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" aria-label={t("previousMonth")} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => setMonth(new Date())}>{t("today")}</Button>
            <Button variant="outline" size="icon" aria-label={t("nextMonth")} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 border-l border-t border-border">
            {weekDays.map((day) => <div key={day} className="border-b border-r border-border px-2 py-2 text-center text-[11px] font-medium text-muted-foreground">{day}</div>)}
            {days.map((date) => {
              const dayEvents = eventForDay(date);
              const outside = date.getMonth() !== month.getMonth();
              const isToday = dateKey(date) === dateKey(new Date());
              return (
                <button
                  type="button"
                  key={dateKey(date)}
                  onClick={() => create(dateKey(date))}
                  className={`min-h-24 border-b border-r border-border p-1.5 text-left align-top transition-colors hover:bg-surface-hover ${outside ? "bg-[#121720]/50 text-muted-foreground" : "bg-card"}`}
                >
                  <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs ${isToday ? "bg-primary text-primary-foreground" : ""}`}>{date.getDate()}</span>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 3).map((event) => (
                      <span key={event.id} role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); edit(event); }} onKeyDown={(e) => { if (e.key === "Enter") edit(event); }} className="block truncate rounded bg-primary-muted px-1.5 py-1 text-[10px] text-primary">{event.title}</span>
                    ))}
                    {dayEvents.length > 3 && <span className="block text-[10px] text-muted-foreground">+{dayEvents.length - 3}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc("close")}>
          <DialogHeader><DialogTitle>{values.id ? t("editEvent") : t("addEvent")}</DialogTitle><DialogDescription>{t("dialogDescription")}</DialogDescription></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="event-title">{t("titleField")}</Label><Input id="event-title" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} maxLength={200} required /></div>
            <div className="space-y-1.5"><Label htmlFor="event-description">{t("description")}</Label><textarea id="event-description" value={values.description || ""} onChange={(e) => setValues({ ...values, description: e.target.value })} className="min-h-20 w-full rounded-lg border border-input bg-[#121720] px-3 py-2 text-sm" maxLength={5000} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label htmlFor="event-type">{t("eventType")}</Label><select id="event-type" value={values.eventType} onChange={(e) => setValues({ ...values, eventType: e.target.value as EventFormValues["eventType"] })} className="h-9 w-full rounded-lg border border-input bg-[#121720] px-3 text-sm"><option value="general">{t("type.general")}</option><option value="birthday">{t("type.birthday")}</option><option value="important">{t("type.important")}</option><option value="bill">{t("type.bill")}</option><option value="reminder">{t("type.reminder")}</option></select></div>
              <div className="space-y-1.5"><Label htmlFor="event-start-date">{t("startDate")}</Label><Input id="event-start-date" type="date" value={values.startDate} onChange={(e) => setValues({ ...values, startDate: e.target.value })} required /></div>
              {!values.allDay && <div className="space-y-1.5"><Label htmlFor="event-start-time">{t("startTime")}</Label><Input id="event-start-time" type="time" value={values.startTime || "09:00"} onChange={(e) => setValues({ ...values, startTime: e.target.value })} /></div>}
              {!values.allDay && <div className="space-y-1.5"><Label htmlFor="event-end-time">{t("endTime")}</Label><Input id="event-end-time" type="time" value={values.endTime || "10:00"} onChange={(e) => setValues({ ...values, endTime: e.target.value })} /></div>}
            </div>
            <div className="flex flex-wrap gap-5 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={values.allDay} onChange={(e) => setValues({ ...values, allDay: e.target.checked })} />{t("allDay")}</label><label className="flex items-center gap-2"><input type="checkbox" checked={values.recurrenceYearly} onChange={(e) => setValues({ ...values, recurrenceYearly: e.target.checked })} />{t("yearly")}</label></div>
            {values.id && <div className="flex justify-start"><Button type="button" variant="outline" onClick={() => remove(values.id!)}><Trash2 className="h-4 w-4 text-danger" />{tc("delete")}</Button></div>}
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>{tc("cancel")}</Button><Button type="submit" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{tc("save")}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
