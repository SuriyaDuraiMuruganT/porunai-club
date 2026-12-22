"use client";

import { useBookingSheet } from "@/components/booking/BookingSheetContext";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { CheckCircle2, Coffee, UtensilsCrossed } from "lucide-react";
import CafeHeroSection from "@/components/client/cafe/CafeHeroSection";
import type { CafeGalleryCms, CafeGalleryItem } from "@/types/cafeCms";
import CafeGallerySection from "@/components/client/cafe/CafeGallerySection";
import SplitBookingPanel, {
  BookingOption,
  BookingSlot,
} from "@/components/booking/SplitBookingPanel";

export interface CafeHeroData {
  eyebrow: string;
  tamilTag: string;
  title: string;
  subtitle: string;
}

export interface CafeOverviewData {
  heading: string;
  subheading: string;
}

const CAFE_OPTIONS: BookingOption[] = [
  {
    id: "solo-pair",
    title: "Solo / Pair Table",
    subtitle: "Quiet window or lounge table with artisan coffee & protein bowls.",
    price: 299,
    priceUnit: "cover / redeemable",
  },
  {
    id: "team-booth",
    title: "Team Booth (6–8 Guests)",
    subtitle: "Plush booth seating ideal for post-session squad catch-ups.",
    price: 1200,
    priceUnit: "table cover",
    badge: "Popular",
  },
  {
    id: "turf-deck",
    title: "Open-Air Club Deck",
    subtitle: "Breezy sunset deck overlooking the club grounds.",
    price: 600,
    priceUnit: "table cover",
  },
  {
    id: "platter-enquiry",
    title: "Group / Match-Day Platter Enquiry",
    subtitle: "Custom sliders, hydration pitchers & high-protein team platters.",
    price: 4500,
    priceUnit: "estimated platter",
    badge: "Custom Catering",
    isEstimate: true,
  },
];

const CAFE_SLOTS: BookingSlot[] = [
  { id: "cf-morning", label: "Morning Brew", time: "07:30 AM – 11:00 AM", period: "Morning" },
  { id: "cf-lunch", label: "Lunch Lounge", time: "12:30 PM – 03:30 PM", period: "Morning" },
  { id: "cf-sunset", label: "Sunset Refuel", time: "05:00 PM – 07:30 PM", period: "Evening" },
  { id: "cf-dinner", label: "Evening Supper", time: "07:45 PM – 10:30 PM", period: "Evening" },
];

export type CafeGalleryContent = CafeGalleryCms & { items: CafeGalleryItem[] };

export default function CafeExperience({
  hero,
  overview,
  gallery,
}: {
  hero: CafeHeroData;
  overview: CafeOverviewData;
  gallery: CafeGalleryContent | null;
}) {
  const router = useRouter();
  const { openBooking } = useBookingSheet();
  const [mode, setMode] = useState<"booking" | "catering">("booking");
  const [selectedOptionId, setSelectedOptionId] = useState("team-booth");
  const [selectedSlotId, setSelectedSlotId] = useState("cf-sunset");

  const handleCardSelect = (id: string) => {
    setSelectedOptionId(id);
    if (id === "platter-enquiry") {
      setMode("catering");
    }
    document
      .getElementById("booking-panel")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="porunai-bg-shine">
      <CafeHeroSection
        data={{
          heading: hero.title,
          description: hero.subtitle,
          exploreLabel: "Reserve table or platter",
          visitLabel: "Plan your visit",
          desktopImageUrl: "/images/cafe.webp",
          mobileImageUrl: "/images/cafe.webp",
          heroDrinks: [],
        }}
        menuItems={[]}
        motionPreset="subtle"
        onExploreMenu={() => openBooking("cafe")}
        onVisitUs={() => router.push("/visit")}
      />

      {/* Seating / Experience Cards */}
      <section className="py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F6F5]">
                {overview.heading}
              </h2>
              <p className="mt-1 text-sm text-[#B5C7BF]">{overview.subheading}</p>
            </div>

            <div className="inline-flex rounded-full bg-[#081116] p-1 border border-[#F5C724]/30 self-start">
              <button
                type="button"
                onClick={() => setMode("booking")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === "booking"
                    ? "bg-[#F5C724] text-[#081116]"
                    : "text-[#B5C7BF] hover:text-white"
                }`}
              >
                <Coffee className="h-3.5 w-3.5" />
                Table / Booth Booking
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("catering");
                  setSelectedOptionId("platter-enquiry");
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === "catering"
                    ? "bg-[#F5C724] text-[#081116]"
                    : "text-[#B5C7BF] hover:text-white"
                }`}
              >
                <UtensilsCrossed className="h-3.5 w-3.5" />
                Team / Catering Enquiry
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CAFE_OPTIONS.map((opt) => {
              const active = opt.id === selectedOptionId;
              return (
                <div
                  key={opt.id}
                  onClick={() => handleCardSelect(opt.id)}
                  className={`porunai-card-shine rounded-3xl p-5 cursor-pointer flex flex-col justify-between ${
                    active ? "ring-2 ring-[#F5C724]" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F5C724]">
                        {opt.priceUnit}
                      </span>
                      {opt.badge && (
                        <span className="rounded-full bg-[#F5C724]/15 border border-[#F5C724]/40 px-2.5 py-0.5 text-[10px] font-bold text-[#F5C724]">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#F4F6F5]">
                      {opt.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#B5C7BF] leading-relaxed">
                      {opt.subtitle}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
                    <span className="text-xl font-extrabold text-[#F5C724]">
                      ₹{opt.price.toLocaleString("en-IN")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {active ? "Selected" : "Select"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Split Booking / Catering Panel */}
      <SplitBookingPanel
        facility="Club Cafe"
        heading={
          mode === "catering"
            ? "Team & Custom Catering Enquiry"
            : "Reserve Your Table or Booth"
        }
        subheading={
          mode === "catering"
            ? "Plan post-match platters, corporate lunches, or custom hydration bars."
            : "Pick your seating, date, and dining slot with ₹0.00 direct booking fee."
        }
        options={CAFE_OPTIONS}
        selectedOptionId={selectedOptionId}
        onSelectOption={setSelectedOptionId}
        slots={CAFE_SLOTS}
        selectedSlotId={selectedSlotId}
        onSelectSlot={setSelectedSlotId}
        countLabel={mode === "catering" ? "Platter Packs" : "Tables / Booths"}
        defaultCount={1}
        maxCount={10}
        isEnquiryMode={mode === "catering"}
        primaryCtaLabel={
          mode === "catering" ? "Submit Catering Enquiry" : "Confirm Table Booking"
        }
        extraNotesPlaceholder="e.g. Dietary preferences, allergies, or match-day timing..."
      />
      {gallery && Array.isArray(gallery.items) && (
        <CafeGallerySection
          data={gallery}
          items={gallery.items.filter(item => item.is_visible !== false && !item.is_archived)
            .sort((a, b) => a.sort_order - b.sort_order)}
          motionPreset="subtle"
        />
      )}
    </div>
  );
}
