import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { parseShortLink, postUtm } from "@/lib/post-template";
import { absoluteUrl } from "@/lib/seo";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

/**
 * A car's short link from the posts, /k/{id}[letter] ("premiumcarsimport.bg/k/188360"): redirects to the car's page
 * with the UTM parameters of the template it was written for, so the report still shows where the visitor came from.
 * A car that is no longer on the site, or a backend that does not answer, leads to the catalog with the same UTM.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ ref: string }> }) {
  await connection();
  const parsed = parseShortLink((await params).ref.toLowerCase());
  if (!parsed) return redirect("/cars");
  const u = postUtm[parsed.kind];
  const qs = new URLSearchParams({ utm_source: u.source, utm_medium: u.medium, utm_campaign: u.campaign });
  const slug = await carSlug(parsed.id);
  const path = slug ? `/cars/${encodeURIComponent(slug)}` : "/cars";
  return redirect(`${path}?${qs}`);
}

/**
 * A redirect to a path of this site, on the site's own address (SITE_URL): behind the reverse proxy `request.url`
 * names the container (https://0.0.0.0:3000), and Next.js completes a relative Location with it too, which a browser
 * cannot open.
 */
function redirect(path: string) {
  return new Response(null, { status: 302, headers: { Location: absoluteUrl(path), "Cache-Control": "no-store" } });
}

async function carSlug(id: number): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/api/public/cars/by-number/${id}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { slug?: string };
    return body.slug || null;
  } catch {
    return null;
  }
}
