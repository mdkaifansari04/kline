import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    // Everyone who is not an admin gets a plain 404. The role is checked again in every page and action.
    if (user?.role !== "ADMIN") {
      return NextResponse.rewrite(new URL("/not-found", req.url), { status: 404 });
    }
    return NextResponse.next();
  }

  if (!user) {
    const login = new URL("/login", req.url);
    login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/checkout/:path*", "/account/:path*", "/admin/:path*", "/api/admin/:path*"],
};
