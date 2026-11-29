import { type NextRequest, NextResponse } from "next/server";

// A visitor with no record of their own starts at the first run, so everyone who opens the app makes their own record.
// The cookie is only looked for here; the pages still check it properly.
export function proxy(request: NextRequest) {
  if (request.cookies.has("dm_w")) return NextResponse.next();
  return NextResponse.redirect(new URL("/start", request.url));
}

// Pages only. The first run, restore (a new phone), About and Privacy stay open, and so do the API, assets and the worker.
export const config = {
  matcher: ["/((?!api|_next|start|restore|about|privacy|test|sw\\.js|manifest\\.webmanifest|icon|apple-touch-icon|favicon).*)"],
};
