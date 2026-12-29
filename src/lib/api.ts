// Server-side calls to the public API. Used from Server Components inside <Suspense>,
// so every request gets fresh data (an admin change is visible on the next page load).
import type {
  BlogArticle,
  BlogCard,
  BlogSitemapEntry,
  CarDetail,
  CarSummary,
  FilterOptions,
  PageResponse,
  PostSettings,
  PublicDeliveredCar,
  SeoMakeEntry,
  SeoPage,
  SiteLogo,
  SitemapCars,
} from "./types";
/** URL the Next.js server uses; differs from the public one inside Docker/Kubernetes. */
/** Server components call the backend directly (not through the /api rewrite). */
const SERVER_API_URL = process.env.API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function get<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${SERVER_API_URL}${path}`, { headers: { Accept: "application/json" } });
  } catch {
    throw new ApiError(503, `Няма връзка с бекенда (${SERVER_API_URL}). Стартиран ли е?`);
  }
  if (!res.ok) {
    throw new ApiError(res.status, `API ${res.status} for ${path}`);
  }
  return res.json() as Promise<T>;
}

export type CarSearch = Record<string, string | undefined>;

/** Query keys the catalog understands; anything else in the URL is ignored. */
export const SEARCH_KEYS = [
  "q",
  "make",
  "model",
  "fuelType",
  "transmission",
  "origin",
  "yearFrom",
  "yearTo",
  "priceFrom",
  "priceTo",
  "mileageTo",
  "sort",
  "page",
] as const;

export function toQuery(params: CarSearch): string {
  const qs = new URLSearchParams();
  for (const key of SEARCH_KEYS) {
    const value = params[key];
    if (value !== undefined && value !== "") qs.set(key, value);
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/**
 * One page of the public cars. `repeated` sends a key once per value (the backend selects the cars of any of them,
 * e.g. the spellings of one make on its landing page) in place of that key's single value in `params`.
 */
export function searchCars(params: CarSearch, size = 12, repeated?: Record<string, string[]>) {
  const qs = new URLSearchParams(toQuery(params));
  for (const [key, values] of Object.entries(repeated ?? {})) {
    qs.delete(key);
    for (const value of values) qs.append(key, value);
  }
  qs.set("size", String(size));
  return get<PageResponse<CarSummary>>(`/api/public/cars?${qs.toString()}`);
}

export async function getCar(slug: string): Promise<CarDetail | null> {
  try {
    return await get<CarDetail>(`/api/public/cars/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export function getFilterOptions() {
  return get<FilterOptions>("/api/public/filters");
}

/** Phone, Viber channel link and office saved in the admin panel; null when the backend cannot be reached. */
export async function getContact(): Promise<PostSettings | null> {
  try {
    return await get<PostSettings>("/api/public/contact");
  } catch {
    return null;
  }
}

/** The site's logo uploaded in the admin panel; null = the built-in one (also when the backend cannot be reached or is older). */
export async function getLogo(): Promise<SiteLogo | null> {
  try {
    const logo = await get<SiteLogo>("/api/public/logo");
    return logo.url ? logo : null;
  } catch {
    return null;
  }
}

/** One page of the public cars for the sitemap (backend `GET /api/public/sitemap/cars`); throws when the backend cannot answer. */
export function getSitemapCars(page: number, size: number) {
  return get<SitemapCars>(`/api/public/sitemap/cars?page=${page}&size=${size}`);
}

/** The picture shown when a link to the site is shared, uploaded in the admin panel; null = the generated default. */
export async function getShareImage(): Promise<string | null> {
  try {
    return (await get<SiteLogo>("/api/public/share-image")).url ?? null;
  } catch {
    return null;
  }
}

/** A backend-relative URL (e.g. /media/site/x.jpg) made absolute for a server-side fetch; absolute ones stay. */
export function resolveBackendUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `${SERVER_API_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** "Доставени коли" the admins published, newest first; empty when the backend cannot be reached. */
export async function getDeliveredCars(limit = 12): Promise<PublicDeliveredCar[]> {
  try {
    return await get<PublicDeliveredCar[]>(`/api/public/delivered-cars?limit=${limit}`);
  } catch {
    return [];
  }
}

/** One page (0-based) of the published blog articles, newest first; throws when the backend cannot answer. */
export function getBlogPage(page: number, size: number) {
  return get<PageResponse<BlogCard>>(`/api/public/blog?page=${page}&size=${size}`);
}

/** A published article; null when there is none at the address (404). Other failures throw. */
export async function getBlogArticle(slug: string): Promise<BlogArticle | null> {
  try {
    return await get<BlogArticle>(`/api/public/blog/${encodeURIComponent(slug)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

/** Every published article for the sitemap; throws when the backend cannot answer. */
export function getSitemapBlog() {
  return get<BlogSitemapEntry[]>("/api/public/sitemap/blog");
}

/** The makes (and their models) with public cars, the most cars first; throws when the backend cannot answer. */
export function fetchSeoMakes() {
  return get<SeoMakeEntry[]>("/api/public/seo/makes");
}

/** The makes with public cars for the landing pages; empty when the backend cannot be reached. */
export async function getSeoMakes(): Promise<SeoMakeEntry[]> {
  try {
    return await fetchSeoMakes();
  } catch {
    return [];
  }
}

/**
 * A make's (or, with modelSlug, a model's) landing page data; null when there is no such page (404). Other failures
 * throw, so a backend that is down shows a notice instead of "not found".
 */
export async function getSeoPage(makeSlug: string, modelSlug?: string | null): Promise<SeoPage | null> {
  const path = `/api/public/seo/pages/${encodeURIComponent(makeSlug)}${modelSlug ? `/${encodeURIComponent(modelSlug)}` : ""}`;
  try {
    return await get<SeoPage>(path);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

/** Whether cars from Canada are on the site (the "Коли от Канада" links show only then); false when unknown. */
export async function hasCanadaCars(): Promise<boolean> {
  try {
    return (await searchCars({ origin: "CA" }, 1)).totalItems > 0;
  } catch {
    return false;
  }
}
