"use client";

import {
  Lock,
  Wrench,
} from "lucide-react";
import type { BookingFlow } from "./useBookingFlow";

export default function FixedSlotsView({ c }: { c: BookingFlow }) {
  const {
    selectedFixedIds,
    handleToggleFixedSlot,
    groupedFixedSlots,
  } = c;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#ADC6BC]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FED93C]" /> Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Held (10m)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3 w-3 text-white/40" /> Booked / Past
        </span>
      </div>

      {(["Morning", "Afternoon", "Evening", "Late Night"] as const).map((period) => {
        const group = groupedFixedSlots[period];
        if (!group || group.length === 0) return null;
        return (
          <div key={period} className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold uppercase tracking-wider text-[#FED93C]">
                {period}
              </span>
              <span className="text-[#ADC6BC]">
                {group.filter((s) => s.status === "AVAILABLE").length} open
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {group.map((slot) => {
                const isAvail = slot.status === "AVAILABLE";
                const isSelected = isAvail && selectedFixedIds.includes(slot.id);
                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={!isAvail}
                    onClick={() => handleToggleFixedSlot(slot)}
                    aria-label={`${slot.startLabel} to ${slot.endLabel}, ₹${slot.priceInr}, ${slot.status}`}
                    className={`rounded-2xl border p-3 text-left transition-all ${
                      isSelected
                        ? "border-[#FED93C] bg-[#FED93C] text-[#142D27] shadow-[0_12px_24px_-8px_rgba(254,217,60,0.55)] cursor-pointer"
                        : isAvail
                        ? "border-white/15 bg-[#0B1F19]/80 text-white hover:border-[#FED93C]/60 hover:-translate-y-0.5 cursor-pointer"
                        : slot.status === "HELD"
                        ? "border-amber-400/35 bg-amber-500/10 text-amber-200 cursor-not-allowed"
                        : slot.status === "MAINTENANCE"
                        ? "border-amber-400/25 bg-[#0B1F19]/60 text-amber-300/75 cursor-not-allowed"
                        : "border-white/5 bg-[#0B1F19]/45 text-white/30 cursor-not-allowed"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs sm:text-sm font-extrabold tabular-nums">
                        {slot.startLabel}
                      </span>
                      {slot.status === "BOOKED" && (
                        <Lock className="h-3 w-3 shrink-0 opacity-60" />
                      )}
                      {slot.status === "MAINTENANCE" && (
                        <Wrench className="h-3 w-3 shrink-0 opacity-80" />
                      )}
                    </div>
                    <div
                      className={`text-[11px] tabular-nums ${
                        isSelected ? "text-[#142D27]/80 font-bold" : "text-[#ADC6BC]"
                      }`}
                    >
                      {slot.endLabel}
                    </div>
                    {slot.nextDayNote && (
                      <div
                        className={`mt-1 text-[11px] font-bold uppercase ${
                          isSelected ? "text-[#142D27]" : "text-[#FED93C]/85"
                        }`}
                      >
                        {slot.nextDayNote}
                      </div>
                    )}
                    <div
                      className={`mt-1.5 text-xs font-black tabular-nums ${
                        isSelected
                          ? "text-[#142D27]"
                          : isAvail
                          ? "text-[#FED93C]"
                          : slot.status === "HELD"
                          ? "text-amber-300"
                          : "opacity-75"
                      }`}
                    >
                      {isAvail
                        ? `₹${slot.priceInr.toLocaleString("en-IN")}`
                        : slot.status === "HELD"
                        ? "Held (10m)"
                        : slot.status === "MAINTENANCE"
                        ? "Maintenance"
                        : slot.status === "PAST"
                        ? "Past"
                        : "Booked"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
