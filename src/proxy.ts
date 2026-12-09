import { NextResponse, type NextRequest } from "next/server";

import { projects } from "@/content/projects";

/**
 * Unknown case studies answer with a real 404 status. With Cache Components a
 * page's own notFound() runs after the shell is sent, so the status would stay
 * 200 (noindex'd). Checking the slug here, before rendering starts, and
 * rewriting to a path no route matches lets Next serve the not-found page as a 404.
 */
const slugs = new Set(projects.map((p) => p.slug));

export const config = { matcher: "/work/:slug" };

export function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  if (slugs.has(decodeURIComponent(slug ?? ""))) return;
  return NextResponse.rewrite(new URL("/_unknown-case-study", request.url));
}
