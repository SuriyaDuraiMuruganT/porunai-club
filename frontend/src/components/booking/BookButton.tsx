"use client";

import React from "react";
import { useBookingSheet } from "./BookingSheetContext";
import type { ServiceSlug } from "./BookingSheet";

/** A plain button that opens the booking sheet; usable from server components. */
export default function BookButton({ service, className, children }: { service?: ServiceSlug; className?: string; children: React.ReactNode }) {
  const { openBooking } = useBookingSheet();
  return (
    <button type="button" onClick={() => openBooking(service)} className={`${className || ""} cursor-pointer`}>
      {children}
    </button>
  );
}
