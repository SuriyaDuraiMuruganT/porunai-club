import type { Metadata } from "next";
import BanquetExperience from "@/components/banquet/BanquetExperience";
import { BanquetBundle } from "@/components/banquet/banquetTypes";
import { API_BASE_URL } from "@/lib/cms";

export const metadata: Metadata = {
  title: "Mini Banquet & Events in Tirunelveli",
  description:
    "Host birthdays, corporate meets and celebrations at the Porunai Club mini banquet hall. See packages and send an enquiry.",
};

async function fetchInitialBanquetBundle(): Promise<BanquetBundle | null> {
  "use cache";
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${API_BASE_URL}/api/cms/banquet`, {
      signal: controller.signal,
      next: { revalidate: 15 },
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    return (await res.json()) as BanquetBundle;
  } catch {
    return null;
  }
}

export default async function BanquetPage() {
  const initialBundle = await fetchInitialBanquetBundle();
  return <BanquetExperience initialBundle={initialBundle} />;
}
