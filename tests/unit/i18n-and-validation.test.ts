import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import bn from "../../messages/bn.json";
import { createLoginSchema } from "@/lib/validations/auth";
import { userSettingsSchema } from "@/lib/validations/settings";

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
});
