"use client";

import {
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import FlexibleTimeline from "../FlexibleTimeline";
import type { BookingFlow } from "./useBookingFlow";

export default function FlexibleSlotsView({ c }: { c: BookingFlow }) {
  const {
    selectedDateIso,
    availability,
    flexStartOffset,
    flexEndOffset,
    setActiveSheetStart,
    expandedFlexPeriods,
    setExpandedFlexPeriods,
    todayIso,
    handleFlexibleTimelineChange,
    handleConfirmEndSheet,
    groupedFlexStarts,
  } = c;
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-white/12 bg-[#0B1F19]/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#ADC6BC]">
          Daytime (6 AM–6 PM):{" "}
          <strong className="text-white">
            ₹{Math.round((availability?.rules?.flexDayBasePaise || 80000) / 100)}
          </strong>{" "}
          first {availability?.rules?.flexMinDurationMins || 75}m +{" "}
          <strong className="text-white">
            ₹{Math.round((availability?.rules?.flexDayExtPaise || 16000) / 100)}
          </strong>
          /{availability?.rules?.flexExtensionIntervalMins || 15}m
        </span>
        <span className="text-[#ADC6BC]">
          Night (6 PM–2 AM):{" "}
          <strong className="text-[#FED93C]">
            ₹{Math.round((availability?.rules?.flexNightBasePaise || 99900) / 100)}
          </strong>{" "}
          first {availability?.rules?.flexMinDurationMins || 75}m +{" "}
          <strong className="text-[#FED93C]">
            ₹{Math.round((availability?.rules?.flexNightExtPaise || 20000) / 100)}
          </strong>
          /{availability?.rules?.flexExtensionIntervalMins || 15}m
        </span>
      </div>

      {availability?.config?.flex_timeline_enabled !== false && availability && (
        <FlexibleTimeline
          openTimeMins={availability.rules.openTimeMins}
          closeTimeMins={availability.rules.closeTimeMins}
          nightStartMins={availability.rules.nightStartMins}
          minDurationMins={availability.rules.flexMinDurationMins}
          maxDurationMins={availability.rules.flexMaxDurationMins}
          stepMins={availability.rules.flexStartIntervalMins}
          blockedIntervals={availability.blockedIntervals}
          selectedStartOffset={flexStartOffset}
          selectedEndOffset={flexEndOffset}
          currentIstOffset={
            selectedDateIso === todayIso ? availability.windowInfo.istMinuteOfDay : null
          }
          onSelectRange={handleFlexibleTimelineChange}
        />
      )}

      <div className="space-y-3">
        <p className="text-xs font-bold text-[#ADC6BC]">
          Tap a start time to choose your end time &amp; duration:
        </p>

        {(["Morning", "Afternoon", "Evening", "Late Night"] as const).map(
          (period) => {
            const starts = groupedFlexStarts[period];
            if (!starts || starts.length === 0) return null;
            const isOpen = expandedFlexPeriods[period];
            const availCount = starts.filter((s) => s.status === "AVAILABLE").length;

            return (
              <div
                key={period}
                className="rounded-2xl border border-white/12 bg-[#0B1F19]/70 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedFlexPeriods((prev) => ({
                      ...prev,
                      [period]: !prev[period],
                    }))
                  }
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-extrabold cursor-pointer hover:bg-white/[0.03]"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[#FED93C] uppercase tracking-wider">
                      {period}
                    </span>
                    <span className="text-[#ADC6BC] font-semibold">
                      · {availCount} start times available
                    </span>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-[#ADC6BC]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#ADC6BC]" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {starts.map((st) => {
                      const isAvail = st.status === "AVAILABLE";
                      const isSelected = flexStartOffset === st.startOffset;
                      return (
                        <button
                          key={st.startOffset}
                          type="button"
                          disabled={!isAvail}
                          onClick={() => {
                            if (availability?.config?.flex_bottom_sheet_enabled !== false) {
                              setActiveSheetStart(st);
                            } else if (st.endOptions[0]) {
                              handleConfirmEndSheet(st, st.endOptions[0]);
                            }
                          }}
                          className={`rounded-xl border px-3 py-2.5 text-left transition ${
                            isSelected
                              ? "border-[#FED93C] bg-[#FED93C] text-[#142D27] cursor-pointer"
                              : isAvail
                              ? "border-white/12 bg-[#142D27] text-white hover:border-[#FED93C]/60 cursor-pointer"
                              : "border-white/5 bg-white/[0.02] text-white/25 cursor-not-allowed"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold tabular-nums">
                              {st.startLabel}
                            </span>
                            {st.isRecommended && isAvail && (
                              <Sparkles
                                className={`h-3 w-3 ${
                                  isSelected ? "text-[#142D27]" : "text-emerald-300"
                                }`}
                              />
                            )}
                          </div>
                          <div
                            className={`text-[10px] mt-0.5 tabular-nums ${
                              isSelected
                                ? "text-[#142D27]/80 font-bold"
                                : "text-[#ADC6BC]"
                            }`}
                          >
                            {isAvail
                              ? `From ₹${st.startingPriceInr}`
                              : st.status === "GAP_TOO_SHORT"
                              ? "< 75m left"
                              : st.status === "HELD"
                              ? "Held"
                              : st.status === "MAINTENANCE"
                              ? "Maint"
                              : st.status === "PAST"
                              ? "Past"
                              : "Booked"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }
        )}
      </div>
    </div>
  );
}
