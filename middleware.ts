import { NextResponse, type NextRequest } from "next/server";
import { LANG_HEADER, languageForPath } from "@/lib/languages";

/**
 * Exists for one reason: to get a correct `lang` attribute onto `<html>`.
 *
 * Only a root layout may render `<html>`, and a root layout sits above every dynamic
 * segment, so `app/layout.tsx` cannot see the `[lang]` param that every localised route
 * carries. Without this, twelve languages are announced to assistive technology as
 * English — which, for an audience likely to have the screen read aloud, is the difference
 * between comprehensible and not. The alternatives were both worse: setting `lang` from a
 * client effect leaves the served HTML wrong, and splitting the app across multiple root
 * layouts duplicates the whole font setup and turns picker -> questionnaire into a full
 * page reload.
 *
 * The cost is that `/` is now server-rendered on demand rather than prerendered, because
 * the layout reads a request header. The picker has no data and no per-request content, so
 * this buys a correct `lang` for a render that was already trivial.
 *
 * The mapping itself lives in `lib/languages.ts` as a pure function, so it is unit-tested
 * without reaching into Next's middleware plumbing.
 */
export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(LANG_HEADER, languageForPath(request.nextUrl.pathname));
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Static assets have no `<html>` to label.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
