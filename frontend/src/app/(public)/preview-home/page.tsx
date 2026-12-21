import type { Metadata } from "next";
import HomeClient from "@/components/home/HomeClient";

// Used by the admin "Home page" preview: loads content fresh in the browser (no 30s server cache).
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PreviewHomePage() {
  return <HomeClient />;
}
