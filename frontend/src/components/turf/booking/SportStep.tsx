"use client";

import {
  Check,
} from "lucide-react";
import type { BookingFlow } from "./useBookingFlow";

export default function SportStep({ c }: { c: BookingFlow }) {
  const {
    lang,
    selectedSport,
    availability,
    sportsList,
    t,
    handleChooseSport,
    startingPriceDisplay,
  } = c;
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xl sm:text-2xl font-black text-white">
          {t("sportStageTitleEn", "sportStageTitleTa", "Select Your Sport", "விளையாட்டைத் தேர்ந்தெடுக்கவும்")}
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-[#ADC6BC]">
          All sports share the same FIFA-grade Porunai Turf arena.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {sportsList.map((sp) => {
          const isSelected = selectedSport === sp.slug;
          const hoverMotionClass =
            sp.slug === "football"
              ? "group-hover:rotate-6"
              : sp.slug === "cricket"
              ? "group-hover:-translate-y-1.5"
              : "group-hover:-translate-y-2 group-hover:scale-[1.03]";

          return (
            <button
              key={sp.slug}
              type="button"
              onClick={() => handleChooseSport(sp.slug)}
              className={`group relative rounded-2xl border p-4 sm:p-5 text-left transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                isSelected
                  ? "border-[#FED93C] bg-gradient-to-b from-[#1e463b] to-[#142D27] shadow-[0_14px_30px_-10px_rgba(254,217,60,0.4)]"
                  : "border-white/12 bg-[#0B1F19]/75 hover:border-[#FED93C]/55 hover:bg-[#142D27]"
              }`}
            >
              {/* Selected Checkmark Badge */}
              {isSelected && (
                <span className="absolute top-3 right-3 h-6 w-6 rounded-full bg-[#FED93C] text-[#142D27] flex items-center justify-center shadow">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </span>
              )}

              <div className="h-28 w-full flex items-center justify-center mb-3">
                <img
                  src={encodeURI(decodeURI(sp.image_url))}
                  alt={lang === "ta" ? sp.name_ta : sp.name_en}
                  loading="lazy"
                  className={`h-24 w-auto object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.75)] transition-transform duration-300 motion-reduce:transform-none ${hoverMotionClass}`}
                />
              </div>

              <div className="text-[11px] font-black uppercase tracking-[0.16em] text-[#FED93C]">
                {sp.format_label}
              </div>
              <p className="mt-1 text-lg font-black text-white">
                {lang === "ta" ? sp.name_ta : sp.name_en}
              </p>
              <p className="mt-1 text-xs text-[#ADC6BC] line-clamp-2">
                {lang === "ta" ? sp.description_ta : sp.description_en}
              </p>

              <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-[#ADC6BC]">
                  Min {availability?.rules?.flexMinDurationMins || 75} mins
                </span>
                <span className="font-extrabold text-[#FED93C] tabular-nums">
                  From ₹{startingPriceDisplay}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
