import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";
import { createLoginSchema } from "@/lib/validations/auth";
import { userSettingsSchema } from "@/lib/validations/settings";
import { eventSchema, noteSchema, taskSchema } from "@/lib/validations/productivity";

function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

describe("i18n message catalog parity", () => {
  it("contains identical translation keys in English and Bengali", () => {
    expect(flattenKeys(bn)).toEqual(flattenKeys(en));
  });
});

describe("validation schemas", () => {
  it("validates login credentials and lowercases email", () => {
    const schema = createLoginSchema({
      emailRequired: "Email required",
      passwordRequired: "Password required",
    });

    const valid = schema.safeParse({ email: " Owner@Example.com ", password: "secret" });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("owner@example.com");
    }

    const invalid = schema.safeParse({ email: "bad", password: "" });
    expect(invalid.success).toBe(false);
  });

  it("validates user settings schema", () => {
    const valid = userSettingsSchema.safeParse({
      fullName: "Nafis",
      language: "bn",
      timezone: "Asia/Dhaka",
      currency: "bdt",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.currency).toBe("BDT");
    }
  });

  it("validates Phase 2 task, note, and event inputs", () => {
    expect(taskSchema.safeParse({
      title: "Review project",
      description: "Complete the Phase 2 review",
      status: "pending",
      priority: "high",
      dueDate: "2026-12-31",
    }).success).toBe(true);

    expect(noteSchema.safeParse({
      title: "বার্তা",
      content: "# বাংলা\nHello",
      tags: ["personal", "ideas"],
      isPinned: true,
    }).success).toBe(true);

    expect(eventSchema.safeParse({
      title: "Birthday",
      eventType: "birthday",
      startDate: "2026-12-25",
      startTime: "09:00",
      endDate: "",
      endTime: "10:00",
      allDay: true,
      recurrenceYearly: true,
    }).success).toBe(true);
  });
});
