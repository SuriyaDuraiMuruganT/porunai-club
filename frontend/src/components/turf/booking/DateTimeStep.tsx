"use client";

import {
  Calendar,
  Loader2,
  Lock,
  Moon,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { formatLongDate } from "./bookingFormat";
import QuickDateStrip from "./QuickDateStrip";
import FixedSlotsView from "./FixedSlotsView";
import FlexibleSlotsView from "./FlexibleSlotsView";
import type { BookingFlow } from "./useBookingFlow";

export default function DateTimeStep({ c }: { c: BookingFlow }) {
  const {
    lang,
    selectedDateIso,
    availability,
    loadingAvail,
    availError,
    setCalendarOpen,
    fetchDayAvailability,
    activeSportObj,
    t,
    tonightOperatingDate,
    handleSelectDate,
    bookingMode,
  } = c;
  return (
    <div className="space-y-6">
      {/* Top Bar: Selected Sport + Tonight Shortcut + Calendar Button + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl sm:text-2xl font-black text-white">
            {activeSportObj
              ? `${lang === "ta" ? activeSportObj.name_ta : activeSportObj.name_en} · ${t("dateTimeStageTitleEn", "dateTimeStageTitleTa", "Date & Time", "தேதி & நேரம்")}`
              : t("dateTimeStageTitleEn", "dateTimeStageTitleTa", "Date & Time", "தேதி & நேரம்")}
          </h3>
          <p className="mt-0.5 text-xs text-[#ADC6BC]">
            {bookingMode === "FIXED"
              ? lang === "ta"
                ? `${availability?.rules?.fixedDurationMins || 75}-நிமிட நிலையான நேரங்கள் · ${
                    availability?.summary?.availableFixedSlots ?? 0
                  } / ${availability?.summary?.totalFixedSlots ?? 16} கிடைக்கின்றன`
                : `${availability?.rules?.fixedDurationMins || 75}-minute fixed sessions · ${
                    availability?.summary?.availableFixedSlots ?? 0
                  } of ${availability?.summary?.totalFixedSlots ?? 16} available`
              : lang === "ta"
              ? `நெகிழ்வான நேரம் · குறைந்தபட்சம் ${availability?.rules?.flexMinDurationMins || 75} நிமிடம்`
              : `Flexible booking · Min ${availability?.rules?.flexMinDurationMins || 75} mins (₹${
                  Math.round((availability?.rules?.flexDayBasePaise || 80000) / 100)
                } day / ₹${Math.round(
                  (availability?.rules?.flexNightBasePaise || 99900) / 100
                )} night)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tonightOperatingDate && selectedDateIso !== tonightOperatingDate && (
            <button
              type="button"
              onClick={() => handleSelectDate(tonightOperatingDate)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#FED93C]/45 bg-[#FED93C]/15 px-3 py-1.5 text-xs font-bold text-[#FED93C] hover:bg-[#FED93C]/25 cursor-pointer"
            >
              <Moon className="h-3.5 w-3.5" />
              <span>{lang === "ta" ? "இன்றிரவு / அதிகாலை" : "Tonight / Early AM"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCalendarOpen(true)}
            aria-label="Open full monthly calendar"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#FED93C]/45 bg-[#0B1F19] px-3.5 py-2 text-xs font-bold text-[#FED93C] hover:bg-[#1a3a31] transition cursor-pointer"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>{t("calendarLabelEn", "calendarLabelTa", "Calendar", "நாட்காட்டி")}</span>
          </button>
          <button
            type="button"
            onClick={() => void fetchDayAvailability(selectedDateIso)}
            aria-label="Refresh availability"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1F19] px-3 py-2 text-xs font-bold text-[#ADC6BC] hover:text-white transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingAvail ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <QuickDateStrip c={c} />

      {/* Special Offer / Holiday Notice */}
      {(availability?.rules?.offerBadge || availability?.rules?.holidayName) && (
        <div className="rounded-2xl border border-[#FED93C]/35 bg-[#FED93C]/10 px-4 py-2.5 text-xs flex flex-wrap items-center gap-2 text-[#FED93C]">
          <Sparkles className="h-4 w-4 shrink-0" />
          {availability.rules.offerBadge && (
            <span className="font-extrabold">{availability.rules.offerBadge}</span>
          )}
          {availability.rules.offerDescription && (
            <span className="text-white/90">{availability.rules.offerDescription}</span>
          )}
          {availability.rules.holidayName && (
            <span className="text-amber-200 font-semibold">
              {availability.rules.holidayName}
            </span>
          )}
        </div>
      )}

      {/* Loading / Error / Closed */}
      {availError ? (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 p-5 text-center space-y-3">
          <p className="text-xs font-semibold text-rose-200">{availError}</p>
          <button
            type="button"
            onClick={() => void fetchDayAvailability(selectedDateIso)}
            className="rounded-xl bg-[#FED93C] px-4 py-2 text-xs font-bold text-[#142D27] cursor-pointer"
          >
            {lang === "ta" ? "மீண்டும் முயற்சி" : "Retry"}
          </button>
        </div>
      ) : loadingAvail && !availability ? (
        <div className="py-12 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#FED93C]" />
        </div>
      ) : availability?.rules?.isClosed ? (
        <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-6 text-center space-y-2">
          <Lock className="mx-auto h-6 w-6 text-amber-300" />
          <p className="text-sm font-bold text-white">Turf Unavailable on {formatLongDate(selectedDateIso)}</p>
          <p className="text-xs text-[#ADC6BC]">
            {availability.rules.closureReason || "Closed on this date. Please select another date."}
          </p>
        </div>
      ) : bookingMode === "FIXED" ? (
        <FixedSlotsView c={c} />
      ) : (
        <FlexibleSlotsView c={c} />
      )}
    </div>
  );
}
