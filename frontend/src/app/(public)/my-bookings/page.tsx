"use client";

import { useBookingSheet } from "@/components/booking/BookingSheetContext";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, LogIn, Ticket } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { API_BASE_URL as API_BASE } from "@/lib/api";


interface UserBookingItem {
  id: string;
  booking_reference: string;
  service_slug: string;
  sport_slug?: string | null;
  resource_name?: string;
  source?: string;
  external_booking_id?: string | null;
  booking_date: string;
  start_time: string;
  end_time: string;
  guest_count: number;
  total_amount: string | number;
  booking_status: string;
  payment_status: string;
  refund_amount?: string | number;
  refund_status?: string;
  qr_token?: string | null;
  qr_status?: string | null;
  scanned_at?: string | null;
  slots?: Array<{ start_time: string; end_time: string; slot_status: string }>;
}

type BookingTab = "upcoming" | "past" | "cancelled";

export default function MyBookingsPage() {
  const { user, token, loading: authLoading, openAuthModal } = useAuth();
  const { openBooking } = useBookingSheet();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<BookingTab>("upcoming");
  const [bookings, setBookings] = useState<{
    upcoming: UserBookingItem[];
    past: UserBookingItem[];
    cancelled: UserBookingItem[];
  }>({ upcoming: [], past: [], cancelled: [] });
  const [fetching, setFetching] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    setErrorMsg(null);
    try {
      const storedToken =
        token ||
        (typeof window !== "undefined" ? window.localStorage.getItem("porunai_token") : null);
      const res = await fetch(`${API_BASE}/api/users/me/bookings`, {
        credentials: "include",
        headers: storedToken ? { Authorization: `Bearer ${storedToken}` } : {},
      });
      if (!res.ok) {
        setErrorMsg("Unable to load bookings from server.");
        setFetching(false);
        return;
      }
      const data = await res.json();
      setBookings({
        upcoming: Array.isArray(data.upcoming) ? data.upcoming : [],
        past: Array.isArray(data.past) ? data.past : [],
        cancelled: Array.isArray(data.cancelled) ? data.cancelled : [],
      });
    } catch {
      setErrorMsg("Could not connect to booking service.");
    } finally {
      setFetching(false);
    }
  }, [user, token]);

  useEffect(() => {
    if (user) {
      void loadBookings();
    }
  }, [user, loadBookings]);

  const downloadInvoice = async (bookingId: string, bookingReference: string) => {
    setErrorMsg(null);
    try {
      const storedToken =
        token ||
        (typeof window !== "undefined" ? window.localStorage.getItem("porunai_token") : null);
      const res = await fetch(`${API_BASE}/api/bookings/${bookingId}/invoice`, {
        credentials: "include",
        headers: storedToken ? { Authorization: `Bearer ${storedToken}` } : {},
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.error || "Unable to download the invoice.");
        return;
      }
      const pdf = await res.blob();
      if (pdf.type !== "application/pdf" || pdf.size === 0) {
        setErrorMsg("The server did not return an invoice PDF.");
        return;
      }
      const url = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Invoice-${bookingReference}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setErrorMsg("Could not connect to booking service.");
    }
  };

  const handleCancelBooking = async (booking: UserBookingItem) => {
    if (cancellingId) return;
    setCancellingId(booking.id);
    setErrorMsg(null);
    setActionNotice(null);
    try {
      const storedToken =
        token ||
        (typeof window !== "undefined" ? window.localStorage.getItem("porunai_token") : null);
      const res = await fetch(`${API_BASE}/api/bookings/${booking.id}/cancel`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(storedToken ? { Authorization: `Bearer ${storedToken}` } : {}),
        },
        body: JSON.stringify({ reason: "Cancelled by member from My Bookings" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to cancel booking.");
      } else {
        setActionNotice(
          `Booking ${booking.booking_reference} cancelled (${data.refund_percent}% refund: ₹${data.refund_amount}).`
        );
        await loadBookings();
      }
    } catch {
      setErrorMsg("Could not reach server to cancel booking.");
    } finally {
      setCancellingId(null);
    }
  };

  const activeList = bookings[activeTab];

  if (authLoading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#F5C724]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-5">
        <div className="mx-auto h-14 w-14 rounded-full border border-[#F5C724]/35 bg-[#F5C724]/10 flex items-center justify-center text-[#F5C724]">
          <Ticket className="h-6 w-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Sign in to view your bookings</h1>
        <p className="text-sm text-[#B5C7BF]">
          Access your upcoming slot reservations, past sessions, and One-Time QR entry passes.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal({ ctaLabel: "Continue" })}
          className="inline-flex items-center gap-2 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-6 py-3 text-sm font-bold text-[#081116] shadow-lg transition cursor-pointer"
        >
          <LogIn className="h-4 w-4" />
          <span>Login with Mobile OTP</span>
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-14">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? router.back() : router.push("/profile"))}
        className="mb-5 inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-[#0B1F19] pl-3 pr-5 text-sm font-bold text-white transition hover:border-[#F5C724] hover:text-[#F5C724] cursor-pointer"
      >
        <ArrowLeft className="h-5 w-5 text-[#F5C724]" /> Back
      </button>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-5xl sm:text-6xl font-semibold leading-none text-white">
            My Bookings
          </h1>
          <p className="mt-3 text-sm text-[#B5C7BF]">Show the QR pass at reception or the facility gate. Each pass works once.</p>
        </div>
        <button
          type="button"
          onClick={() => void loadBookings()}
          disabled={fetching}
          className="text-xs font-semibold text-[#B5C7BF] underline-offset-4 transition hover:text-[#F5C724] hover:underline cursor-pointer disabled:opacity-50"
        >
          {fetching ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      <nav className="mt-6 flex gap-7 border-b border-white/10" aria-label="Booking status">
        {(
          [
            { key: "upcoming", label: "Upcoming", count: bookings.upcoming.length },
            { key: "past", label: "Past", count: bookings.past.length },
            { key: "cancelled", label: "Cancelled", count: bookings.cancelled.length },
          ] as { key: BookingTab; label: string; count: number }[]
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => setActiveTab(tab.key)}
              className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition cursor-pointer ${
                isActive ? "border-[#F5C724] text-white" : "border-transparent text-[#B5C7BF] hover:text-white"
              }`}
            >
              {tab.label}
              <span className="ml-1.5 text-xs font-medium tabular-nums text-[#B5C7BF]">{tab.count}</span>
            </button>
          );
        })}
      </nav>

      {errorMsg && <p className="mt-6 border-l-2 border-rose-400 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">{errorMsg}</p>}
      {actionNotice && <p className="mt-6 border-l-2 border-emerald-400 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200">{actionNotice}</p>}

      {fetching && activeList.length === 0 ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#F5C724]" />
        </div>
      ) : activeList.length === 0 ? (
        <div className="py-16">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-white">Nothing {activeTab} yet.</h2>
          <p className="mt-2 max-w-md text-sm text-[#B5C7BF]">Turf, pool, coworking and cafe slots you book will show up here with their entry pass.</p>
          <button
            type="button"
            onClick={() => openBooking()}
            className="mt-6 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-6 py-2.5 text-sm font-bold text-[#081116] transition cursor-pointer"
          >
            Book a slot
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {activeList.map((b) => {
            const hasActiveQr = Boolean(b.qr_token) && b.qr_status === "ACTIVE" && b.booking_status === "CONFIRMED";
            const when = new Date(`${String(b.booking_date).slice(0, 10)}T12:00:00Z`);
            const status =
              b.booking_status === "CONFIRMED" ? "text-emerald-300" : b.booking_status === "CANCELLED" ? "text-rose-300" : "text-amber-300";

            return (
              <motion.article
                key={b.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid border border-white/10 bg-[#0c1a14] sm:grid-cols-[1fr_auto]"
              >
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.12em]">
                    <span className={status}>{b.booking_status.replace("_", " ")}</span>
                    <span className="text-[#B5C7BF]">{b.booking_reference}</span>
                    {b.external_booking_id && <span className="text-[#B5C7BF]">PlaySpots #{b.external_booking_id}</span>}
                  </div>

                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold capitalize leading-tight text-white">
                    {b.service_slug === "turf"
                      ? `Turf${b.sport_slug ? `, ${b.sport_slug}` : ""}`
                      : `${b.service_slug}${b.resource_name ? `, ${b.resource_name}` : ""}`}
                  </h3>

                  <p className="mt-2 text-base text-white">
                    {when.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
                  </p>
                  <p className="text-sm text-[#B5C7BF]">
                    {b.start_time} to {b.end_time}
                    {b.guest_count > 1 ? `, ${b.guest_count} guests` : ""}
                  </p>
                  {b.booking_status === "CANCELLED" && Number(b.refund_amount || 0) > 0 && (
                    <p className="mt-1 text-xs text-emerald-300">
                      Refund ₹{Number(b.refund_amount).toLocaleString("en-IN")} ({b.refund_status})
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4">
                    <span className="mr-auto text-lg font-semibold tabular-nums text-[#F5C724]">₹{Number(b.total_amount).toLocaleString("en-IN")}</span>
                    {(b.booking_status === "CONFIRMED" || b.booking_status === "CHECKED_IN") && (
                      <button
                        type="button"
                        onClick={() => void downloadInvoice(b.id, b.booking_reference)}
                        className="min-h-11 rounded-md border border-white/25 px-5 text-sm font-semibold text-white transition hover:border-[#F5C724] hover:text-[#F5C724] cursor-pointer"
                      >
                        Download invoice
                      </button>
                    )}
                    {activeTab === "upcoming" && (b.booking_status === "CONFIRMED" || b.booking_status === "PENDING") && (
                      <button
                        type="button"
                        onClick={() => setConfirmId(b.id)}
                        className="min-h-11 rounded-md border border-rose-400/50 px-5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/10 cursor-pointer"
                      >
                        Cancel booking
                      </button>
                    )}
                  </div>

                  {confirmId === b.id && (
                    <div role="alertdialog" aria-label="Confirm cancellation" className="mt-4 border-l-2 border-rose-400 bg-rose-500/10 p-4">
                      <p className="text-sm font-semibold text-white">Cancel this booking?</p>
                      <p className="mt-1 text-xs text-[#B5C7BF]">
                        {b.booking_reference} will be released and its QR pass stops working. This can&apos;t be undone.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={cancellingId === b.id}
                          onClick={() => void handleCancelBooking(b).then(() => setConfirmId(null))}
                          className="min-h-11 rounded-md bg-rose-500 px-5 text-sm font-bold text-white transition hover:bg-rose-400 cursor-pointer disabled:opacity-50"
                        >
                          {cancellingId === b.id ? "Cancelling…" : "Yes, cancel it"}
                        </button>
                        <button
                          type="button"
                          disabled={cancellingId === b.id}
                          onClick={() => setConfirmId(null)}
                          className="min-h-11 rounded-md border border-white/25 px-5 text-sm font-semibold text-white transition hover:border-[#F5C724] cursor-pointer disabled:opacity-50"
                        >
                          Keep booking
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {b.qr_token && (
                  <div className="flex flex-col items-center justify-center gap-3 border-t border-dashed border-white/20 p-5 sm:w-52 sm:border-l sm:border-t-0">
                    <div className={`bg-white p-2 ${hasActiveQr ? "" : "opacity-40"}`}>
                      <QRCodeSVG value={b.qr_token} size={104} level="M" bgColor="#ffffff" fgColor="#081116" />
                    </div>
                    <div className="text-center">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F5C724]">
                        {hasActiveQr ? "Entry pass" : (b.qr_status || "QR pass").toString().toLowerCase()}
                      </div>
                      <div className="mt-1 break-all font-mono text-[10px] text-[#B5C7BF]">{b.qr_token}</div>
                    </div>
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
