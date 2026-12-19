"use client";

import {
  ShieldCheck,
} from "lucide-react";
import { formatLongDate } from "./bookingFormat";
import type { BookingFlow } from "./useBookingFlow";

export default function ReservationSummary({ c }: { c: BookingFlow }) {
  const {
    lang,
    selectedDateIso,
    activeSportObj,
    t,
    selectionSummary,
    discountInr,
    gstMode,
    gstPct,
    exclusiveGstInr,
    grandTotalInr,
  } = c;
  return (
    <aside
      aria-label="Your Reservation Summary"
      className="hidden lg:block lg:col-span-4 lg:sticky lg:top-8"
    >
      <div className="rounded-[26px] border border-[#FED93C]/35 bg-gradient-to-b from-[#142D27]/95 via-[#0F241E]/95 to-[#0B1F19] p-6 shadow-[0_24px_54px_-14px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
          <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#FED93C]">
            {t("summaryHeadingEn", "summaryHeadingTa", "YOUR RESERVATION", "உங்கள் முன்பதிவு")}
          </span>
          <span className="text-xs font-bold text-[#ADC6BC]">
            Porunai Turf
          </span>
        </div>

        <dl className="mt-3 divide-y divide-white/10 text-xs sm:text-sm">
          <div className="py-2.5 flex items-center justify-between gap-3">
            <dt className="text-[#ADC6BC]">{lang === "ta" ? "விளையாட்டு" : "Sport"}</dt>
            <dd className="font-extrabold text-white">
              {activeSportObj ? (lang === "ta" ? activeSportObj.name_ta : activeSportObj.name_en) : lang === "ta" ? "தேர்வு செய்யப்படவில்லை" : "Not selected"}
            </dd>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <dt className="text-[#ADC6BC]">{lang === "ta" ? "தேதி" : "Date"}</dt>
            <dd className="font-bold text-white text-right">
              {selectedDateIso ? formatLongDate(selectedDateIso) : lang === "ta" ? "தேதியைத் தேர்ந்தெடுக்கவும்" : "Select date"}
            </dd>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <dt className="text-[#ADC6BC]">{lang === "ta" ? "தொடக்க நேரம்" : "Start Time"}</dt>
            <dd className="font-bold text-white tabular-nums">{selectionSummary.startLabel}</dd>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <dt className="text-[#ADC6BC]">{lang === "ta" ? "முடிவு நேரம்" : "End Time"}</dt>
            <dd className="font-bold text-white tabular-nums text-right">
              {selectionSummary.endLabel}
              {selectionSummary.nextDayNote && (
                <span className="block text-[10px] font-semibold text-[#FED93C]">
                  {selectionSummary.nextDayNote}
                </span>
              )}
            </dd>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <dt className="text-[#ADC6BC]">{lang === "ta" ? "விளையாட்டு நேரம்" : "Duration"}</dt>
            <dd className="font-bold text-white">{selectionSummary.durationLabel}</dd>
          </div>

          {selectionSummary.hasTiming && (
            <>
              <div className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <dt className="text-[#ADC6BC]">{lang === "ta" ? "அடிப்படை கட்டணம்" : "Base Session"}</dt>
                <dd className="font-semibold text-white tabular-nums">
                  ₹{Math.round(selectionSummary.basePaise / 100).toLocaleString("en-IN")}
                </dd>
              </div>
              {selectionSummary.extMins > 0 && (
                <div className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <dt className="text-[#ADC6BC]">
                    {lang === "ta" ? `கூடுதல் ${selectionSummary.extMins} நிமிடங்கள்` : `Extra ${selectionSummary.extMins} Minutes`}
                  </dt>
                  <dd className="font-semibold text-white tabular-nums">
                    ₹{Math.round(selectionSummary.extPaise / 100).toLocaleString("en-IN")}
                  </dd>
                </div>
              )}
              <div className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <dt className="text-[#ADC6BC]">{lang === "ta" ? "தள்ளுபடி" : "Discount"}</dt>
                <dd className="font-semibold text-emerald-300 tabular-nums">
                  ₹{discountInr.toLocaleString("en-IN")}
                </dd>
              </div>
              {gstMode === "EXCLUSIVE" && (
                <div className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <dt className="text-[#ADC6BC]">GST ({gstPct}%)</dt>
                  <dd className="font-semibold text-white tabular-nums">
                    ₹{exclusiveGstInr.toLocaleString("en-IN")}
                  </dd>
                </div>
              )}
            </>
          )}
        </dl>

        <div className="mt-4 rounded-2xl border border-[#FED93C]/30 bg-[#0B1F19] p-4 flex items-baseline justify-between">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#ADC6BC]">
              {lang === "ta" ? "மொத்தத் தொகை" : "Total"}
            </span>
            {gstMode === "INCLUSIVE" && selectionSummary.hasTiming && (
              <span className="block text-[10px] text-emerald-300 mt-0.5">
                Incl. of GST
              </span>
            )}
          </div>
          <span className="text-2xl sm:text-3xl font-black text-[#FED93C] tabular-nums">
            ₹{grandTotalInr.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 text-[11px] text-[#ADC6BC]">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>Shared availability across Football, Cricket &amp; Volleyball.</span>
        </div>
      </div>
    </aside>
  );
}
