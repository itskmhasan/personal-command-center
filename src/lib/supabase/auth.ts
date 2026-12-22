import "server-only";

import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { getOwnerEmailLock, isSupabaseConfigured } from "./env";
import { createClient } from "./server";

export interface AuthContext {
  user: User;
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>;
}

export async function getOptionalAuthenticatedUser(): Promise<{
  user: User | null;
  configured: boolean;
  authorized: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { user: null, configured: false, authorized: false };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { user: null, configured: false, authorized: false };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, configured: true, authorized: false };
  }

  const ownerLock = getOwnerEmailLock();
  const authorized = !ownerLock || user.email?.toLowerCase() === ownerLock;

  return { user, configured: true, authorized };
}

export async function requireAuthenticatedUser(locale: string): Promise<AuthContext> {
  if (!isSupabaseConfigured()) {
    redirect(`/${locale}/login?error=unconfigured`);
  }

  const supabase = await createClient();
  if (!supabase) {
    redirect(`/${locale}/login?error=unconfigured`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login`);
  }

  const ownerLock = getOwnerEmailLock();
  if (ownerLock && user.email?.toLowerCase() !== ownerLock) {
    redirect(`/${locale}/login?error=unauthorized`);
  }

  return { user, supabase };
}
