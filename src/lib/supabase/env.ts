export interface SupabasePublicEnv {
  url: string;
  anonKey: string;
}

export function getSupabasePublicEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return null;
  }

  // Guard against unreplaced placeholder values from .env.example
  if (url.includes("your-project-ref.supabase.co") || anonKey === "your-supabase-anon-key") {
    return null;
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicEnv() !== null;
}

export function getOwnerEmailLock(): string | null {
  const email = process.env.PCC_OWNER_EMAIL?.trim().toLowerCase();
  return email ? email : null;
}
