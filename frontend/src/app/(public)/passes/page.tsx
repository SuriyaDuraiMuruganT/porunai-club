import type { Metadata } from "next";
import PassesExperience, {
  PassesHeroData,
  PassesPricing,
} from "@/components/facilities/PassesExperience";
import { fetchCmsSection, fetchPublishedCmsSection } from "@/lib/cms";

export const metadata: Metadata = {
  title: "Club Passes & Memberships",
  description:
    "Compare Porunai Club passes and memberships for the turf, saltwater pool, co-working space and cafe.",
};

const DEFAULT_HERO: PassesHeroData = {
  eyebrow: "Membership Architecture & Privileges",
  tamilTag: "உறுப்பினர் சலுகைகள்",
  title: "One Club Pass. Every Porunai Privilege.",
  subtitle:
    "Compare club memberships, facility passes and custom bundles, then ask the club about availability and how to join.",
};

export default async function PassesPage() {
  const [hero, pricing] = await Promise.all([
    fetchCmsSection("passes", "hero", DEFAULT_HERO),
    fetchPublishedCmsSection<PassesPricing>("passes", "pricing"),
  ]);
  if (!pricing?.tiers?.length || !Array.isArray(pricing.servicePasses) || !Array.isArray(pricing.bundleFacilities) || !Array.isArray(pricing.defaultBundle) ||
      ![pricing.annualDiscount, pricing.bundleDiscountTwo, pricing.bundleDiscountThree].every(rate => Number.isFinite(rate) && rate >= 0 && rate <= 100)) {
    return <h1 className="p-8 text-2xl">Membership prices are currently unavailable.</h1>;
  }

  return <PassesExperience hero={hero} pricing={pricing} />;
}
