"use client";

import {
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import type { BookingFlow } from "./useBookingFlow";

export default function StepNavigation({ c }: { c: BookingFlow }) {
  const {
    stage,
    setStage,
    selectedSport,
    t,
    selectionSummary,
    stageIdx,
  } = c;
  return (
    <div className="mt-7 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
      <button
        type="button"
        disabled={stageIdx === 0}
        onClick={() => {
          if (stage === "review") setStage("datetime");
          else if (stage === "datetime") setStage("sport");
        }}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition ${
          stageIdx === 0
            ? "border-white/5 text-white/25 cursor-not-allowed"
            : "border-white/15 bg-[#0B1F19] text-[#ADC6BC] hover:border-[#FED93C]/50 hover:text-white cursor-pointer"
        }`}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{t("backBtnEn", "backBtnTa", "Back", "பின்செல்")}</span>
      </button>

      {stage !== "review" && (
        <button
          type="button"
          disabled={
            (stage === "sport" && !selectedSport) ||
            (stage === "datetime" && !selectionSummary.hasTiming)
          }
          onClick={() => {
            if (stage === "sport" && selectedSport) setStage("datetime");
            else if (stage === "datetime" && selectionSummary.hasTiming) setStage("review");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FED93C] px-5 py-2 text-xs font-black text-[#142D27] hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
        >
          <span>{t("continueBtnEn", "continueBtnTa", "Continue", "தொடரவும்")}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
