import { NextResponse, type NextRequest } from "next/server";
import { OPENROUTER_COOKIE } from "./lib/auth";

export function proxy(request: NextRequest) {
  const token = request.cookies.get(OPENROUTER_COOKIE)?.value?.trim();
  const { pathname } = request.nextUrl;

  if (pathname === "/" && !token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (pathname === "/login" && token) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login"],
};
