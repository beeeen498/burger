// proxy.ts

// ----- Admin route protection -----
// Runs before every /admin page. Redirects to login if no session found,
// and to the homepage if the user is logged in but not the admin.

import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  // -- Create a response we can modify --
  const response = NextResponse.next({ request });

  // -- Create Supabase client using request/response cookies --
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // -- Check if user has a valid session --
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // -- No user = redirect to login --
  if (!user) {
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  // -- Logged in is not enough: only the admin gets in (review item #37) --
  // Asks the database, which keeps the one definition of "admin" (is_admin(),
  // supabase/policies/2026-12-06-admin-only-writes.sql). If the check fails, keep them out.
  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error) console.error("Admin check failed:", error.message);
  if (error || isAdmin !== true) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

// ----- Only run proxy on /admin routes, but NOT on /admin/login -----
export const config = {
  matcher: ["/admin", "/admin/:path((?!login).*)"],
};