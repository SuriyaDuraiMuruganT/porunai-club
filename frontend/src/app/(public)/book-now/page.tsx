import type { Metadata } from "next";
import Link from "next/link";
import Announcements from "@/components/client/Announcements";
import ServicesSection from "@/components/home/ServicesSection";
import BookButton from "@/components/booking/BookButton";
import { fetchGlobalCms } from "@/lib/cms";
import type { GlobalHomeCmsBundle } from "@/types/homeCms";

export const metadata: Metadata = { title: "Book Your Visit" };

export default async function BookNowPage() {
  const { services } = await fetchGlobalCms<GlobalHomeCmsBundle>();

  return (
    <div className="bg-[#0B1B14]">
      <section className="relative isolate overflow-hidden border-b border-white/10 bg-[#122B21] py-14 sm:py-20">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[url('/images/turf-golden-hour.webp')] bg-cover bg-center" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#122B21] via-[#122B21]/90 to-[#122B21]/45" />
        <div className="mx-auto max-w-[1200px] space-y-5 px-4 sm:px-6 lg:px-8">
          <h1 className="font-editorial text-4xl font-semibold text-white sm:text-6xl">Your Day. Your Way.</h1>
          <div aria-hidden="true" className="h-[3px] w-24 rounded-full bg-[#F5C724]" />
          <p className="max-w-lg text-base text-white/85 sm:text-lg">Choose an activity and see available times at Porunai.</p>
          <div className="flex flex-wrap gap-3">
            <BookButton className="inline-flex min-h-11 items-center rounded-full bg-[#F5C724] px-6 py-3 text-sm font-bold text-[#122B21]">
              Choose an activity
            </BookButton>
            <Link href="/visit" className="inline-flex min-h-11 items-center rounded-full border border-[#F5C724]/60 bg-[#0B1B14]/70 px-6 py-3 text-sm font-semibold text-white">
              Plan your visit
            </Link>
          </div>
        </div>
      </section>
      <Announcements placement="booking" />
      <ServicesSection data={services} loading={false} />
    </div>
  );
}
