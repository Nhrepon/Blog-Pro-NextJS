import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Tag dashboard requests so the root layout can drop the public
// header/footer there (see src/app/layout.tsx). Header-only: no auth
// or data work here — authorization stays in the dashboard layout.
export function proxy(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set("x-pathname", req.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/dashboard/:path*", "/dashboard"] };
