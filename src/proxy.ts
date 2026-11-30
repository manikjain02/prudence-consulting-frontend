import { NextRequest, NextResponse } from "next/server";
import { PATHNAME } from "./utils/constants";
import { isTokenExpired } from "./utils/token";

export default async function proxy(req: NextRequest) {
  const token = req.cookies.get("token")?.value;
  if (!token || isTokenExpired(token)) {
    const response = NextResponse.redirect(
      new URL(PATHNAME.auth.login, req.url),
    );
    if (token) {
      response.cookies.delete("token");
    }
    return response;
  }
  return NextResponse?.next();
}

export const config = {
  matcher: [
    "/((?!api|_next|favicon.ico|sitemap.xml|assets|robots.txt|auth).*)?",
  ],
};
