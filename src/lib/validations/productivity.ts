import { z } from "zod";

export const taskSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).optional(),
  status: z.enum(["pending", "in_progress", "completed"]),
  priority: z.enum(["low", "medium", "high"]),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
});

export type TaskFormValues = z.infer<typeof taskSchema>;

export const noteSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  content: z.string().max(100000).optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(20),
  isPinned: z.boolean(),
});

export type NoteFormValues = z.infer<typeof noteSchema>;

export const eventSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).optional(),
  eventType: z.enum(["general", "birthday", "important", "bill", "reminder"]),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
  allDay: z.boolean(),
  recurrenceYearly: z.boolean(),
});

export type EventFormValues = z.infer<typeof eventSchema>;
