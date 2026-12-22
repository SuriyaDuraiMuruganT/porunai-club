import { API_BASE_URL } from "@/lib/api";

export { API_BASE_URL };

export interface CmsSectionData {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  badge?: string;
  description?: string;
  ctaLabel?: string;
  items?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

/**
 * Fetches CMS content for a pageKey and section ("overview" | "hero")
 * from the backend PostgreSQL CMS API, falling back gracefully to defaults.
 */
export async function fetchCmsSection<T extends object>(pageKey: string, section: string, fallback: T): Promise<T> {
  return { ...fallback, ...await fetchPublishedCmsSection<T>(pageKey, section) };
}

export async function fetchPublishedCmsSection<T extends object>(pageKey: string, section: string): Promise<T | null> {
  "use cache";
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);

    const res = await fetch(
      `${API_BASE_URL}/api/cms/${encodeURIComponent(pageKey)}/${encodeURIComponent(section)}`,
      {
        signal: controller.signal,
        next: { revalidate: 60 },
      }
    );
    clearTimeout(timeout);

    if (!res.ok) return null;
    const { data, is_visible } = await res.json();
    if (is_visible === false || !data || typeof data !== "object" || Array.isArray(data)) return null;
    return data as T;
  } catch {
    return null;
  }
}

/**
 * Home-page and About-page content (hero, services, reels, membership, founder...).
 * Loaded on the server so the HTML already contains the text, which search engines and
 * slow phones see immediately. Falls back to {} (each section then shows its built-in defaults).
 */
export async function fetchGlobalCms<T extends object>(): Promise<T> {
  "use cache";
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${API_BASE_URL}/api/cms/global`, {
      signal: controller.signal,
      next: { revalidate: 30 },
    });
    clearTimeout(timeout);
    if (!res.ok) return {} as T;
    const json = await res.json();
    return (json?.sections ?? {}) as T;
  } catch {
    return {} as T;
  }
}
