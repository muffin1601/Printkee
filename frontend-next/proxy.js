import { NextResponse } from "next/server";
import { resolveLegacyRedirect } from "./lib/legacyRedirects.mjs";

const CANONICAL_HOST = "printkee.com";

/**
 * Canonical host + legacy URL recovery, resolved in a single hop.
 *
 * Host canonicalisation lives here (not in next.config redirects) because config
 * redirects run before Proxy: a www + legacy URL previously took two redirects
 * (www -> apex, then legacy -> current). Now both are applied in one 308.
 * The redirect map itself is in lib/legacyRedirects.mjs.
 */
export function proxy(request) {
  const { pathname } = request.nextUrl;
  const host = (request.headers.get("host") || "").toLowerCase().split(":")[0];
  const wrongHost = host === `www.${CANONICAL_HOST}`;
  const destinationPath = resolveLegacyRedirect(pathname);

  if (!wrongHost && !destinationPath) return NextResponse.next();

  const destination = request.nextUrl.clone();
  if (wrongHost) {
    destination.protocol = "https:";
    destination.host = CANONICAL_HOST;
    destination.port = "";
  }
  if (destinationPath) {
    const [path, hash] = destinationPath.split("#");
    destination.pathname = path;
    if (hash) destination.hash = hash;
  }
  return NextResponse.redirect(destination, 308);
}

export const config = {
  matcher: [
    // Every page request except framework internals and static files.
    "/((?!_next/|api/|uploads/|assets/|favicon\\.ico|robots\\.txt|sitemap.*\\.xml|sitemaps/|.*\\.(?:webp|png|jpe?g|jfif|gif|svg|ico|avif|woff2?|css|js|map|txt|xml|pdf)$).*)",
    // Any request (including assets) on the www host is moved to the canonical host.
    { source: "/:path*", has: [{ type: "host", value: "www.printkee.com" }] },
  ],
};
