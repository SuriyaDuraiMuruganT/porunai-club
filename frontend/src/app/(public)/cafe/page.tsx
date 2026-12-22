import type { Metadata } from "next";
import CafeExperience, {
  CafeHeroData,
  CafeGalleryContent,
  CafeOverviewData,
} from "@/components/facilities/CafeExperience";
import { fetchCmsSection, fetchPublishedCmsSection } from "@/lib/cms";

export const metadata: Metadata = {
  title: "Refuel Cafe",
  description:
    "Fresh food, coffee and post-game refuels at the Porunai Club cafe in Tirunelveli.",
};

const DEFAULT_HERO: CafeHeroData = {
  eyebrow: "Artisan Club Cafe",
  tamilTag: "பொருநை கஃபே",
  title: "Post-Session Refuel & Artisan Coffee.",
  subtitle:
    "From single-origin filter brews and high-protein recovery bowls to team booths and match-day platters.",
};

const DEFAULT_OVERVIEW: CafeOverviewData = {
  heading: "Seating & Platter Experiences",
  subheading:
    "Switch between Table / Booth Booking and Team / Custom Catering Enquiry.",
};

export default async function CafePage() {
  const [hero, overview, gallery] = await Promise.all([
    fetchCmsSection("cafe", "hero", DEFAULT_HERO),
    fetchCmsSection("cafe", "overview", DEFAULT_OVERVIEW),
    fetchPublishedCmsSection<CafeGalleryContent>("cafe", "gallery"),
  ]);

  return <CafeExperience hero={hero} overview={overview} gallery={gallery} />;
}
