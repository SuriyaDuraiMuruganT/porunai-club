import AboutExperience from "@/components/client/about/AboutExperience";
import type { AboutBundle } from "@/types/aboutCms";
import { clubPolicies } from "@/lib/clubPolicies";
import { fallbackImageFor } from "@/lib/imageFallback";
import BookButton from "@/components/booking/BookButton";
import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import { FounderCmsData, GlobalHomeCmsBundle } from "@/types/homeCms";
import { fetchGlobalCms, fetchPublishedCmsSection } from "@/lib/cms";

interface AboutContent {
  sections: AboutBundle["sections"];
  storyTitle: string;
  storyTab: string;
  storyImage: string;
  storyImageAlt: string;
}

export default async function AboutPage() {
  const [bundle, content] = await Promise.all([
    fetchGlobalCms<GlobalHomeCmsBundle>(),
    fetchPublishedCmsSection<AboutContent>("about", "content"),
  ]);
  if (!content?.sections?.hero) {
    return <h1 className="p-8 text-2xl">Club information is currently unavailable.</h1>;
  }
  const founder: FounderCmsData | null = bundle.founder_section ?? null;

  const campusImage = content.storyImage;
  const facilities = (bundle.services?.items || []).filter(service => service.isVisible !== false);
  const gallery = facilities.flatMap((service, index) => {
    const imageUrl = service.imageUrl || fallbackImageFor(service.title);
    return imageUrl ? [{
      id: service.id, slug: service.id, title: service.title, caption: service.bannerText,
      category: service.title, imageUrl, imageAlt: service.title, sortOrder: index, isVisible: true,
    }] : [];
  });
  const about: AboutBundle = {
    sections: content.sections,
    stories: founder?.bio ? [{
      id: "club", slug: "club", tabLabel: content.storyTab, title: content.storyTitle, body: founder.bio,
      imageUrl: campusImage, imageAlt: content.storyImageAlt, caption: founder?.locationText,
      sortOrder: 0, isVisible: true,
    }] : [],
    benefits: facilities.map((service, index) => ({
      id: service.id, slug: service.id, title: service.title, side: index % 2 === 0 ? "left" : "right",
      shortDesc: service.bannerText, revealImageUrl: service.imageUrl || fallbackImageFor(service.title) || campusImage,
      revealImageAlt: service.title, sortOrder: index, isVisible: true,
    })),
    leaders: founder?.founderName ? [{
      id: "founder", slug: "founder", sharedFounderRef: null, name: founder.founderName,
      roleTitle: founder.founderRole, quote: founder.founderQuote || "", bio: founder.bio,
      portraitUrl: founder.portraitUrl, portraitAlt: founder.founderName,
      locationText: founder.locationText, isPrimary: true, sortOrder: 0, isVisible: true,
    }] : [],
    gallery,
    sharedFounder: null,
  };

  return (
    <>
      <AboutExperience bundle={about} />
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6">
        {founder?.locationText && (
          <div className="inline-flex items-center gap-2 text-sm text-[#F5C724]">
            <MapPin className="h-4 w-4" />
            {founder.locationText}
          </div>
        )}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {clubPolicies(founder).map(policy => (
            <section key={policy.id} id={policy.id} className="scroll-mt-32 space-y-2.5 rounded-3xl border border-[#F5C724]/25 bg-[#081116]/90 p-6">
              {policy.id === "safety" && <ShieldCheck className="h-5 w-5 text-[#F5C724]" aria-hidden="true" />}
              <h2 className="text-base font-bold text-white">{policy.title}</h2>
              <p className="text-xs leading-relaxed text-[#B5C7BF]">{policy.description}</p>
            </section>
          ))}
        </div>

        <div>
          <BookButton className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-7 py-3.5 text-xs font-bold text-[#081116] transition">
            <span>Explore Facilities &amp; Book</span>
            <ArrowRight className="h-4 w-4" />
          </BookButton>
        </div>
      </div>
    </>
  );
}
