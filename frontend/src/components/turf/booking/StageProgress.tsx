"use client";

import {
  Check,
} from "lucide-react";
import type { BookingFlow } from "./useBookingFlow";

export default function StageProgress({ c }: { c: BookingFlow }) {
  const {
    stage,
    setStage,
    selectedSport,
    availability,
    bookingMode,
    selectionSummary,
    stages,
  } = c;
  return (
    <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#0B1F19]/80 px-4 sm:px-6 py-3">
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {stages.map((item) => {
          const isActive = item.id === stage;
          const isDone =
            (item.id === "sport" && Boolean(selectedSport) && stage !== "sport") ||
            (item.id === "datetime" && selectionSummary.hasTiming && stage === "review");
          const canClick =
            item.id === "sport" ||
            (item.id === "datetime" && Boolean(selectedSport)) ||
            (item.id === "review" && Boolean(selectedSport) && selectionSummary.hasTiming);
          return (
            <button
              key={item.id}
              type="button"
              disabled={!canClick}
              onClick={() => canClick && setStage(item.id)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-extrabold transition ${
                isActive
                  ? "bg-[#FED93C] text-[#142D27] shadow-md cursor-pointer"
                  : isDone
                  ? "border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 cursor-pointer"
                  : canClick
                  ? "border border-white/15 bg-[#142D27] text-[#ADC6BC] hover:text-white cursor-pointer"
                  : "border border-white/5 bg-white/[0.03] text-white/30 cursor-not-allowed"
              }`}
            >
              {isDone && <Check className="h-3 w-3" />}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {availability && (
        <span className="hidden sm:inline-block rounded-full border border-white/12 bg-[#142D27] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#ADC6BC]">
          {bookingMode === "FIXED" ? "Fixed 75m Slots" : "Flexible Timing"}
        </span>
      )}
    </div>
  );
}
