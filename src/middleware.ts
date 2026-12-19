import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { missingEnv } from "@/lib/env";

// Keeps the Supabase sign-in session fresh on every request.
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  // Without Supabase settings there is no session to refresh; the layout shows what is missing.
  if (missingEnv().length) return response;
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  try {
    await sb.auth.getUser();
  } catch {
    // A Supabase outage should not take the whole site down.
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/cron).*)"],
};
