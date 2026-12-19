"use client";

import type { BookingFlow } from "./useBookingFlow";

export default function BookingHeader({ c }: { c: BookingFlow }) {
  const {
    lang,
    setLang,
    availability,
    t,
  } = c;
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-7 sm:mb-9">
      <div className="max-w-2xl">
        <h2
          id="book-slots-heading"
          className="text-2xl sm:text-4xl font-black tracking-tight text-white"
        >
          {t("headingEn", "headingTa", "Book Porunai Turf", "பொருநை டர்ஃப் முன்பதிவு")}
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-[#ADC6BC]">
          {t(
            "subheadingEn",
            "subheadingTa",
            "One unified arena for Football, Cricket & Volleyball. Live availability & instant QR pass.",
            "ஃபுட்பால், கிரிக்கெட் மற்றும் வாலிபால் விளையாட்டுகளுக்கு ஒரே மைதானம். உடனடி QR அனுமதி."
          )}
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <div
          role="group"
          aria-label="Language toggle"
          className="inline-flex rounded-full border border-white/15 bg-[#142D27]/90 p-0.5 text-[11px] font-bold"
        >
          <button
            type="button"
            onClick={() => setLang("en")}
            className={`rounded-full px-3 py-1 transition cursor-pointer ${
              lang === "en" ? "bg-[#FED93C] text-[#142D27]" : "text-[#ADC6BC] hover:text-white"
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang("ta")}
            className={`rounded-full px-3 py-1 transition cursor-pointer ${
              lang === "ta" ? "bg-[#FED93C] text-[#142D27]" : "text-[#ADC6BC] hover:text-white"
            }`}
          >
            தமிழ்
          </button>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-[#142D27] px-3.5 py-1.5 text-xs font-bold text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Live · {availability?.config?.hold_duration_mins || 10}m Hold
        </span>
      </div>
    </div>
  );
}
