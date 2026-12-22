import GoldenSignatureIntro from "@/components/home/GoldenSignatureIntro";
import Announcements from "@/components/client/Announcements";
import { DEFAULT_HOME_MOTION_SETTINGS } from "@/types/homeCms";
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

  const motionSettings = { ...DEFAULT_HOME_MOTION_SETTINGS, ...bundle.motion_settings };

  return (
    <>
      <GoldenSignatureIntro enabled={motionSettings.firstVisitIntro && motionSettings.intensity !== "off"} loading={false} />
      <HeroSection data={bundle.hero} loading={false} motionSettings={motionSettings} />
      <ServicesSection data={bundle.services} loading={false} motionSettings={motionSettings} />
      <Announcements placement="home" />
      <ReelsGridSection data={bundle.reels_grid} loading={false} motionSettings={motionSettings} />
      <MembershipSection data={bundle.membership_section} loading={false} motionSettings={motionSettings} />
      <FounderSection data={bundle.founder_section} loading={false} motionSettings={motionSettings} />
      <TestimonialsSection />
    </>
  );
}
