import { z } from "zod";

export const userSettingsSchema = z.object({
  fullName: z.string().trim().max(120).optional(),
  language: z.enum(["en", "bn"]),
  timezone: z.string().trim().min(1).max(64),
  currency: z
    .string()
    .trim()
    .length(3)
    .transform((v) => v.toUpperCase()),
});

export type UserSettingsFormValues = z.infer<typeof userSettingsSchema>;
