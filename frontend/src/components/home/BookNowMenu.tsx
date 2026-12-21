"use client";

import React from "react";
import { useBookingSheet } from "@/components/booking/BookingSheetContext";

/** "Book Now": opens the booking sheet. `inline` is the full-width phone-menu version. */
export default function BookNowMenu({ inline = false, onPick, label = "Book Now" }: { inline?: boolean; onPick?: () => void; label?: string }) {
  const { openBooking } = useBookingSheet();
  return (
    <button
      type="button"
      onClick={() => {
        onPick?.();
        openBooking();
      }}
      className={
        inline
          ? "w-full rounded-full bg-[#F5C724] px-5 py-3 text-sm font-bold text-[#081116] cursor-pointer"
          : "hidden sm:inline-flex items-center rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] shadow-[0_6px_20px_rgba(245,199,36,0.28)] transition cursor-pointer"
      }
    >
      {label}
    </button>
  );
}
