"use client";

import {
  Info,
} from "lucide-react";
import BookingCheckoutModal from "@/components/booking/BookingCheckoutModal";
import TurfMascot from "./TurfMascot";
import TurfCalendarModal from "./TurfCalendarModal";
import EndTimeSheet from "./EndTimeSheet";
import { addDaysIso, formatLongDate } from "./booking/bookingFormat";
import BookingHeader from "./booking/BookingHeader";
import StageProgress from "./booking/StageProgress";
import SportStep from "./booking/SportStep";
import DateTimeStep from "./booking/DateTimeStep";
import ReviewStep from "./booking/ReviewStep";
import StepNavigation from "./booking/StepNavigation";
import ReservationSummary from "./booking/ReservationSummary";
import MobileSummaryBar from "./booking/MobileSummaryBar";
import { useBookingFlow } from "./booking/useBookingFlow";

interface BookingSlotsSectionProps {
  onBookingComplete?: (summaryText: string, estimatedFee: number) => void;
}

/** The turf booking page: three steps (sport, date and time, review and payment). State and handlers live in booking/useBookingFlow.ts, each step in its own file in booking/. */
export default function BookingSlotsSection({
  onBookingComplete,
}: BookingSlotsSectionProps) {
  const c = useBookingFlow();
  const {
    stage,
    selectedSport,
    selectedDateIso,
    availability,
    calendarMap,
    calendarOpen,
    setCalendarOpen,
    flexEndOffset,
    activeSheetStart,
    setActiveSheetStart,
    mascotSignal,
    setMascotSignal,
    mascotReaction,
    setMascotReaction,
    setConfirmedRef,
    checkoutDraft,
    setCheckoutDraft,
    fetchDayAvailability,
    fetchCalendarRange,
    activeSportObj,
    todayIso,
    firstBookableDate,
    lastBookableDate,
    handleSelectDate,
    selectionSummary,
    grandTotalInr,
    handleConfirmEndSheet,
  } = c;

  return (
    <section
      id="book-slots"
      aria-labelledby="book-slots-heading"
      className="relative overflow-x-clip bg-[#0B1F19] text-white py-14 sm:py-20 px-4 sm:px-6 lg:px-8 border-b border-[#FED93C]/15 pb-28 lg:pb-20"
    >
      {/* Standing Mascot on Left Edge */}
      <TurfMascot
        visible={availability?.config?.mascot_visible !== false}
        animationEnabled={availability?.config?.mascot_animation_enabled !== false}
        imageUrl={availability?.config?.mascot_image_url}
        selectedSport={selectedSport}
        reactionSignal={mascotSignal}
        reactionKind={mascotReaction}
      />

      <div className="relative z-10 mx-auto max-w-7xl lg:pl-52 xl:pl-64 2xl:pl-72">
        <BookingHeader c={c} />

        {/* Two-Column Desktop Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-7 items-start">
          {/* Left Interactive Booking Panel */}
          <div className="lg:col-span-8 rounded-[26px] border border-[#FED93C]/25 bg-[#142D27]/75 backdrop-blur-2xl overflow-hidden shadow-[0_24px_56px_-16px_rgba(0,0,0,0.75)]">
            <StageProgress c={c} />

            <div className="p-5 sm:p-7">
              {availability?.config && !availability.config.online_booking_enabled && (
                <div className="mb-5 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-center gap-2.5">
                  <Info className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>Online booking is currently paused by club management. Please contact reception desk.</span>
                </div>
              )}

              {stage === "sport" && <SportStep c={c} />}

              {stage === "datetime" && <DateTimeStep c={c} />}

              {stage === "review" && <ReviewStep c={c} />}

              <StepNavigation c={c} />
            </div>
          </div>

          <ReservationSummary c={c} />
        </div>
      </div>

      <MobileSummaryBar c={c} />

      {/* Full Monthly Calendar Modal / Bottom Sheet */}
      {calendarOpen && (
        <TurfCalendarModal
          key={`cal-${selectedDateIso}`}
          open={calendarOpen}
          onClose={() => setCalendarOpen(false)}
          selectedDate={selectedDateIso}
          onSelectDate={handleSelectDate}
          todayIso={todayIso}
          firstBookableDate={firstBookableDate}
          lastBookableDate={lastBookableDate}
          calendarMap={calendarMap}
          onMonthChange={(s, e) => void fetchCalendarRange(s, e)}
          showRemainingAvailability={availability?.config?.show_remaining_availability !== false}
          showHolidayInfo={availability?.config?.show_holiday_info !== false}
          showPromoDates={availability?.config?.show_promo_dates !== false}
        />
      )}

      {/* Flexible End-Time Bottom Sheet */}
      {Boolean(activeSheetStart) && (
        <EndTimeSheet
          key={`sheet-${activeSheetStart?.startOffset ?? "none"}`}
          open={Boolean(activeSheetStart)}
          startOption={activeSheetStart}
          selectedEndOffset={flexEndOffset}
          onClose={() => setActiveSheetStart(null)}
          onConfirm={handleConfirmEndSheet}
        />
      )}

      {/* Payment & QR Pass Modal */}
      <BookingCheckoutModal
        open={Boolean(checkoutDraft)}
        draft={checkoutDraft}
        onClose={() => {
          setCheckoutDraft(null);
          void fetchDayAvailability(selectedDateIso);
        }}
        onConfirmed={({ refCode }) => {
          setConfirmedRef(refCode);
          setMascotReaction("success");
          setMascotSignal((n) => n + 1);
          void fetchDayAvailability(selectedDateIso);
          void fetchCalendarRange(todayIso, addDaysIso(todayIso, 35));
          onBookingComplete?.(
            `${activeSportObj?.name_en || "Turf"} (${formatLongDate(selectedDateIso)}, ${
              selectionSummary.slotRangeLabel
            })`,
            grandTotalInr
          );
        }}
      />
    </section>
  );
}
