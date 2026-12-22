import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock3, MapPin, MessageCircle } from "lucide-react";
import BookButton from "@/components/booking/BookButton";
import { fetchPublishedCmsSection } from "@/lib/cms";

export const metadata: Metadata = {
  title: "Plan Your Visit",
  description: "Find Porunai Sports & Recreation Club in Tirunelveli, check opening hours and plan time at the turf, pool, coworking space or café.",
};

interface VisitDetails {
  title: string;
  description: string;
  address: string[];
  hours: string;
  hoursNote: string;
  image: string;
  mapUrl: string;
  parkingUrl: string;
  facilities: { name: string; href: string; detail: string }[];
}

const primaryAction = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#F5C724] px-6 py-3 text-sm font-bold text-[#081116] transition-colors hover:bg-[#ffd644] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C724]";

export default async function VisitPage() {
  const visit = await fetchPublishedCmsSection<VisitDetails>("visit", "details");
  if (!visit?.title || !Array.isArray(visit.address) || !Array.isArray(visit.facilities)) {
    return <h1 className="p-8 text-2xl">Visit details are currently unavailable.</h1>;
  }
  return (
    <div className="bg-[#0B1B14] text-[#F7F4EB]">
      <section className="mx-auto grid max-w-7xl gap-8 px-5 pt-10 pb-12 sm:px-8 sm:pt-16 lg:grid-cols-[.9fr_1.1fr] lg:items-end lg:pb-16">
        <div className="max-w-xl lg:pb-5">
          <h1 className="font-editorial text-[clamp(3.25rem,7vw,6.5rem)] font-semibold leading-[.98] tracking-tight">{visit.title}</h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-[#D5E1DA] sm:text-lg">
            {visit.description}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={visit.mapUrl} target="_blank" rel="noopener noreferrer" className={primaryAction}>
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Find us on Google Maps
            </a>
            <BookButton className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-[#F5C724]/55 px-6 py-3 text-sm font-bold text-[#F7F4EB] transition-colors hover:bg-[#17362A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C724]">
              Book a slot
            </BookButton>
          </div>
        </div>
        <div className="relative aspect-[16/9] overflow-hidden rounded-[28px] border border-white/15 bg-[#122B21] lg:aspect-[6/4]">
          <Image
            src={visit.image}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="object-cover"
          />
        </div>
      </section>

      <section aria-label="Location and opening hours" className="mx-auto max-w-7xl px-5 sm:px-8">
        <dl className="grid gap-px overflow-hidden rounded-[24px] border border-[#E3DDCB] bg-[#E3DDCB] text-[#122B21] md:grid-cols-3">
          <div className="bg-[#F7F4EB] p-6 sm:p-8">
            <dt className="flex items-center gap-2 text-sm font-bold"><MapPin className="h-4 w-4" aria-hidden="true" />Location</dt>
            <dd className="mt-3 leading-relaxed">{visit.address.map(line => <span key={line} className="block">{line}</span>)}</dd>
          </div>
          <div className="bg-[#F7F4EB] p-6 sm:p-8">
            <dt className="flex items-center gap-2 text-sm font-bold"><Clock3 className="h-4 w-4" aria-hidden="true" />Club hours</dt>
            <dd className="mt-3 leading-relaxed">{visit.hours}<br /><span className="text-sm">{visit.hoursNote}</span></dd>
          </div>
          <div className="bg-[#F7F4EB] p-6 sm:p-8">
            <dt className="flex items-center gap-2 text-sm font-bold"><MessageCircle className="h-4 w-4" aria-hidden="true" />Parking and entrance</dt>
            <dd className="mt-3">
              <a
                href={visit.parkingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4 hover:text-[#245842] focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Ask the club on WhatsApp <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="visit-facilities" className="mx-auto grid max-w-7xl gap-6 px-5 py-14 sm:px-8 lg:grid-cols-[.65fr_1.35fr] lg:gap-12 lg:py-20">
        <h2 id="visit-facilities" className="font-editorial text-4xl font-semibold leading-none sm:text-5xl">Choose a facility</h2>
        <ul className="border-t border-white/20">
          {visit.facilities.map(({ name, detail, href }) => (
            <li key={href} className="border-b border-white/20">
              <Link href={href} className="group flex min-h-16 items-center justify-between gap-4 py-3 transition-colors hover:text-[#F5C724] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C724]">
                <span><span className="block text-base font-bold sm:text-lg">{name}</span><span className="block text-sm text-[#D5E1DA]">{detail}</span></span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#F5C724]" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
