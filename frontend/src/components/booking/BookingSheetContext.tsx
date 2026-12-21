"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import dynamic from "next/dynamic";
import type { ServiceSlug } from "./BookingSheet";

const BookingSheet = dynamic(() => import("./BookingSheet"), { ssr: false });

const Ctx = createContext<{ openBooking: (service?: ServiceSlug) => void }>({ openBooking: () => {} });

/** Any "Book" button calls openBooking("pool") (or no argument to let the visitor choose). */
export const useBookingSheet = () => useContext(Ctx);

/** Turns a CMS link like "/pool" or "/turf#book-slots" into a service, or undefined when it is not one. */
export function serviceFromHref(href?: string): ServiceSlug | undefined {
  const m = /^\/(turf|pool|coworking|banquet|cafe)(?:[/#?]|$)/.exec(href || "");
  return m ? (m[1] as ServiceSlug) : undefined;
}

export function BookingSheetProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ open: boolean; service?: ServiceSlug; key: number }>({ open: false, key: 0 });
  const openBooking = useCallback(
    (service?: ServiceSlug) => setState((s) => ({ open: true, service, key: s.key + 1 })),
    []
  );
  return (
    <Ctx.Provider value={{ openBooking }}>
      {children}
      {state.open && (
        <BookingSheet key={state.key} initialService={state.service} onClose={() => setState((s) => ({ ...s, open: false }))} />
      )}
    </Ctx.Provider>
  );
}
