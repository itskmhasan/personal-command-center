"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { LOCALE_COOKIE_NAME } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { userSettingsSchema, type UserSettingsFormValues } from "@/lib/validations/settings";

export interface UpdateSettingsResult {
  ok: boolean;
  error?: string;
}

export async function updateSettingsAction(
  values: UserSettingsFormValues,
): Promise<UpdateSettingsResult> {
  const parsed = userSettingsSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Not authenticated." };
  }

  const [settingsRes, profileRes] = await Promise.all([
    supabase.from("user_settings").upsert(
      {
        user_id: user.id,
        language: parsed.data.language,
        timezone: parsed.data.timezone,
        currency: parsed.data.currency,
        theme: "dark",
      },
      { onConflict: "user_id" },
    ),
    parsed.data.fullName !== undefined
      ? supabase
          .from("profiles")
          .update({ full_name: parsed.data.fullName || null })
          .eq("id", user.id)
      : Promise.resolve({ error: null }),
  ]);

  if (settingsRes.error || profileRes.error) {
    return { ok: false, error: settingsRes.error?.message || profileRes.error?.message };
  }

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE_NAME, parsed.data.language, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/", "layout");
  return { ok: true };
}
