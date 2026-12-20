"use client";

import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { addDaysIso } from "./bookingFormat";
import type { BookingFlow } from "./useBookingFlow";

export default function QuickDateStrip({ c }: { c: BookingFlow }) {
  const {
    selectedDateIso,
    calendarMap,
    quickDateStartOffset,
    setQuickDateStartOffset,
    quickStripRef,
    todayIso,
    allWindowDates,
    visibleQuickDates,
    handleSelectDate,
  } = c;
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={quickDateStartOffset <= 0}
        onClick={() => setQuickDateStartOffset((o) => Math.max(0, o - 1))}
        aria-label="Previous dates"
        className="hidden sm:inline-flex h-10 w-8 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-[#0B1F19] text-white disabled:opacity-30 hover:border-[#FED93C]/50 cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <div
        ref={quickStripRef}
        className="flex-1 flex sm:grid sm:grid-cols-7 gap-2 overflow-x-auto sm:overflow-visible pb-1 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {visibleQuickDates.map((iso, idx) => {
          const info = calendarMap[iso];
          const isSelected = iso === selectedDateIso;
          const isToday = iso === todayIso;
          const isTomorrow = iso === addDaysIso(todayIso, 1);
          const d = new Date(`${iso}T12:00:00Z`);
          const topLabel = isToday
            ? "Today"
            : isTomorrow
            ? "Tomorrow"
            : d.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" });
          const dayNum = d.toLocaleDateString("en-IN", { day: "2-digit", timeZone: "UTC" });
          const monthShort = d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
          const prevIso = idx > 0 ? visibleQuickDates[idx - 1] : null;
          const monthChanged = prevIso ? prevIso.slice(5, 7) !== iso.slice(5, 7) : false;

          const status = info?.availabilityStatus || "AVAILABLE";
          const isBlockedDay =
            status === "FULL" || status === "HOLIDAY" || status === "MAINTENANCE";

          const dotColor =
            status === "LIMITED"
              ? "bg-amber-500"
              : status === "MODERATE"
              ? "bg-amber-300"
              : isBlockedDay
              ? "bg-rose-400"
              : "bg-emerald-400";

          return (
            <button
              key={iso}
              type="button"
              onClick={() => handleSelectDate(iso)}
              aria-label={`${topLabel}, ${dayNum} ${monthShort}, ${status}`}
              className={`min-w-[84px] sm:min-w-0 rounded-2xl border py-2.5 px-2.5 text-center transition cursor-pointer relative ${
                isSelected
                  ? "border-[#FED93C] bg-[#FED93C] text-[#142D27] shadow-[0_10px_22px_-6px_rgba(254,217,60,0.55)]"
                  : isToday
                  ? "border-[#FED93C]/65 bg-[#0B1F19] text-white hover:bg-[#1a3a31]"
                  : "border-white/12 bg-[#0B1F19]/85 text-white hover:border-[#FED93C]/45"
              }`}
            >
              {monthChanged && (
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-[#142D27] border border-[#FED93C]/40 px-1.5 text-[11px] font-bold text-[#FED93C]">
                  {monthShort}
                </span>
              )}
              <span
                className={`block text-[11px] font-bold uppercase tracking-normal ${
                  isSelected ? "text-[#142D27]/80" : "text-[#ADC6BC]"
                }`}
              >
                {topLabel}
              </span>
              <span className="block text-sm font-black mt-0.5 tabular-nums">
                {dayNum} {monthShort}
              </span>
              <span className="mt-1 inline-flex items-center justify-center gap-1 text-[11px] font-bold">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isSelected ? "bg-[#142D27]" : dotColor
                  }`}
                />
                <span className={isSelected ? "text-[#142D27]/80" : "text-[#ADC6BC]"}>
                  {status === "FULL"
                    ? "Full"
                    : status === "HOLIDAY"
                    ? "Closed"
                    : status === "MAINTENANCE"
                    ? "Maint"
                    : info?.bookingMode === "FIXED"
                    ? `${info.availableSlots} left`
                    : "Open"}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={quickDateStartOffset + 7 >= allWindowDates.length}
        onClick={() =>
          setQuickDateStartOffset((o) =>
            Math.min(Math.max(0, allWindowDates.length - 7), o + 1)
          )
        }
        aria-label="Next dates"
        className="hidden sm:inline-flex h-10 w-8 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-[#0B1F19] text-white disabled:opacity-30 hover:border-[#FED93C]/50 cursor-pointer"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
