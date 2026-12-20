"use client";

import {
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { formatLongDate } from "./bookingFormat";
import type { BookingFlow } from "./useBookingFlow";

export default function MobileSummaryBar({ c }: { c: BookingFlow }) {
  const {
    lang,
    stage,
    setStage,
    selectedSport,
    selectedDateIso,
    mobileSummaryExpanded,
    setMobileSummaryExpanded,
    activeSportObj,
    t,
    selectionSummary,
    grandTotalInr,
  } = c;
  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#FED93C]/30 bg-[#0B1F19]/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_36px_rgba(0,0,0,0.65)]">
      {mobileSummaryExpanded && (
        <div className="mb-3 pb-3 border-b border-white/10 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-[#ADC6BC]">Sport</span>
            <span className="font-bold text-white">
              {activeSportObj ? activeSportObj.name_en : "Not selected"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#ADC6BC]">Date</span>
            <span className="font-semibold text-white">{formatLongDate(selectedDateIso)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#ADC6BC]">Time</span>
            <span className="font-semibold text-white tabular-nums">
              {selectionSummary.hasTiming
                ? `${selectionSummary.startLabel} – ${selectionSummary.endLabel} (${selectionSummary.durationLabel})`
                : "Not chosen"}
            </span>
          </div>
          {selectionSummary.hasTiming && (
            <div className="flex justify-between">
              <span className="text-[#ADC6BC]">Base + Extra</span>
              <span className="font-semibold text-white tabular-nums">
                ₹{Math.round(selectionSummary.basePaise / 100)} + ₹
                {Math.round(selectionSummary.extPaise / 100)}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setMobileSummaryExpanded((v) => !v)}
          className="min-w-0 text-left flex items-center gap-2 cursor-pointer"
        >
          <div className="min-w-0">
            {/* What the customer has picked, on one line */}
            <div className="truncate text-xs font-semibold text-white">
              {selectionSummary.hasTiming
                ? `${activeSportObj ? activeSportObj.name_en : "Slot"} · ${selectionSummary.startLabel} – ${selectionSummary.endLabel}`
                : activeSportObj
                  ? `${activeSportObj.name_en} · choose a time`
                  : "Choose a sport"}
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#ADC6BC] flex items-center gap-1">
              <span>{lang === "ta" ? "மொத்தம்" : "Total"}</span>
              {mobileSummaryExpanded ? (
                <ChevronDown className="h-3 w-3 text-[#FED93C]" />
              ) : (
                <ChevronUp className="h-3 w-3 text-[#FED93C]" />
              )}
            </div>
            <div className="text-lg font-black text-[#FED93C] tabular-nums">
              ₹{grandTotalInr.toLocaleString("en-IN")}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            if (stage === "sport") {
              if (selectedSport) setStage("datetime");
            } else if (stage === "datetime") {
              if (selectionSummary.hasTiming) setStage("review");
            } else {
              const form = document.querySelector<HTMLFormElement>("#book-slots form");
              form?.requestSubmit();
            }
          }}
          disabled={
            (stage === "sport" && !selectedSport) ||
            (stage === "datetime" && !selectionSummary.hasTiming)
          }
          className="rounded-xl bg-[#FED93C] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[#142D27] disabled:opacity-40 cursor-pointer"
        >
          {stage === "review"
            ? t("confirmBtnEn", "confirmBtnTa", "Confirm & Pay", "உறுதி செய்து பணம் செலுத்தவும்")
            : t("continueBtnEn", "continueBtnTa", "Continue", "தொடரவும்")}
        </button>
      </div>
    </div>
  );
}
