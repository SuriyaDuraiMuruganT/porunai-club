import HeroSection from "@/components/home/HeroSection";
import ServicesSection from "@/components/home/ServicesSection";
import ReelsGridSection from "@/components/home/ReelsGridSection";
import MembershipSection from "@/components/home/MembershipSection";
import FounderSection from "@/components/home/FounderSection";
import TestimonialsSection from "@/components/home/TestimonialsSection";
import { GlobalHomeCmsBundle } from "@/types/homeCms";
import HomeClient from "@/components/home/HomeClient";
import { fetchGlobalCms } from "@/lib/cms";

export default async function HomePage() {
  const bundle = await fetchGlobalCms<GlobalHomeCmsBundle>();

  // Server could not load the content (API unreachable): let the browser load it instead.
  if (!bundle.hero) return <HomeClient />;

  return (
    <>
      <HeroSection data={bundle.hero} loading={false} />
      <ServicesSection data={bundle.services} loading={false} />
      <ReelsGridSection data={bundle.reels_grid} loading={false} />
      <MembershipSection data={bundle.membership_section} loading={false} />
      <FounderSection data={bundle.founder_section} loading={false} />
      <TestimonialsSection />
    </>
  );
}
