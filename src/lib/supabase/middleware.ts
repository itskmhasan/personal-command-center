import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { getOwnerEmailLock, getSupabasePublicEnv } from "./env";

export interface SessionUpdateResult {
  response: NextResponse;
  isAuthenticated: boolean;
  isAuthorizedOwner: boolean;
  isConfigured: boolean;
}

export async function updateSession(
  request: NextRequest,
  baseResponse?: NextResponse,
): Promise<SessionUpdateResult> {
  const response = baseResponse ?? NextResponse.next({ request });
  const env = getSupabasePublicEnv();

  if (!env) {
    return {
      response,
      isAuthenticated: false,
      isAuthorizedOwner: false,
      isConfigured: false,
    };
  }

  const supabase = createServerClient<Database>(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Always verify session using getUser() (revalidates JWT with Supabase Auth).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      response,
      isAuthenticated: false,
      isAuthorizedOwner: false,
      isConfigured: true,
    };
  }

  const ownerLock = getOwnerEmailLock();
  const isAuthorizedOwner = !ownerLock || user.email?.toLowerCase() === ownerLock;

  return {
    response,
    isAuthenticated: true,
    isAuthorizedOwner,
    isConfigured: true,
  };
}
