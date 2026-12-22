"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME, SUPPORTED_LOCALES } from "@/lib/constants";
import { getOwnerEmailLock, isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

export interface AuthActionResult {
  error?: "unconfigured" | "invalid" | "unauthorized" | "generic";
}

function normalizeLocale(value: string): "en" | "bn" {
  return SUPPORTED_LOCALES.includes(value as "en" | "bn")
    ? (value as "en" | "bn")
    : DEFAULT_LOCALE;
}

function sanitizeNextPath(nextPath: string | null | undefined): string {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return "/dashboard";
  }
  return nextPath;
}

const serverLoginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1),
});

export async function signInAction(input: {
  email: string;
  password: string;
  locale: string;
  nextPath?: string | null;
}): Promise<AuthActionResult> {
  const locale = normalizeLocale(input.locale);

  if (!isSupabaseConfigured()) {
    return { error: "unconfigured" };
  }

  const parsed = serverLoginSchema.safeParse({
    email: input.email,
    password: input.password,
  });

  if (!parsed.success) {
    return { error: "invalid" };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { error: "unconfigured" };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: "invalid" };
  }

  const ownerLock = getOwnerEmailLock();
  if (ownerLock && data.user.email?.toLowerCase() !== ownerLock) {
    await supabase.auth.signOut();
    return { error: "unauthorized" };
  }

  // Honor persisted database language preference when signing in
  const { data: settings } = await supabase
    .from("user_settings")
    .select("language")
    .eq("user_id", data.user.id)
    .maybeSingle();

  const targetLocale = settings?.language === "bn" || settings?.language === "en"
    ? settings.language
    : locale;

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE_NAME, targetLocale, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

  redirect(`/${targetLocale}${sanitizeNextPath(input.nextPath)}`);
}

export async function signOutAction(localeInput: string) {
  const locale = normalizeLocale(localeInput);
  const supabase = await createClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect(`/${locale}/login?signedOut=1`);
}
