"use client";

import { useState } from "react";
import { ScanLine, X } from "lucide-react";
import { API_BASE_URL as API_BASE, apiFetch } from "@/lib/api";
import GateScanner from "./GateScanner";

type Slot = { start_time: string; end_time: string; resource_name?: string };
type Booking = {
  id: string;
  booking_reference: string;
  customer_name: string;
  customer_phone: string;
  source?: string;
  resource_name?: string;
  sport_slug?: string | null;
  team_name?: string | null;
  booking_date: string;
  start_time: string;
  end_time: string;
  guest_count?: number;
  total_amount?: string | number;
  amount_paid_paise?: number | null;
  balance_amount_paise?: number | null;
  payment_status?: string;
  booking_status: string;
  booking_notes?: string | null;
  qr_token?: string | null;
  qr_status?: string | null;
  checked_in_at?: string | null;
  checked_in_by?: string | null;
  slots?: Slot[];
};

const inr = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN")}`;
const dateLabel = (d: string) => String(d).slice(0, 10);

/** Floating "Scan QR" button for every signed-in staff member / admin: scan → see booking → Verify. */
export default function StaffScanner({ staffName }: { staffName: string }) {
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0); // bump to restart the camera
  const [scanning, setScanning] = useState(true);
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const reset = () => {
    setBooking(null);
    setMessage(null);
    setScanning(true);
    setRound((r) => r + 1);
  };

  const lookup = async (code: string) => {
    setScanning(false);
    setLoading(true);
    try {
      const res = await apiFetch(`${API_BASE}/api/gate/lookup?q=${encodeURIComponent(code)}`);
      const data = await res.json();
      const matches: Booking[] = Array.isArray(data.matches) ? data.matches : [];
      const exact = matches.find((m) => m.qr_token?.toUpperCase() === code.toUpperCase()) ?? matches[0];
      if (!res.ok || !exact) setMessage({ ok: false, text: data.error || "No booking found for this code." });
      else setBooking(exact);
    } catch {
      setMessage({ ok: false, text: "Could not reach the server." });
    } finally {
      setLoading(false);
    }
  };

  const verify = async () => {
    if (!booking) return;
    setLoading(true);
    try {
      const res = await apiFetch(`${API_BASE}/api/gate/check-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ booking_id: booking.id, staff_name: staffName }),
      });
      const data = await res.json();
      if (res.ok) {
        setBooking({ ...booking, ...data.booking });
        setMessage({ ok: true, text: "Verified. Entry allowed." });
      } else {
        setMessage({ ok: false, text: data.error || "Verification blocked." });
      }
    } catch {
      setMessage({ ok: false, text: "Could not reach the server." });
    } finally {
      setLoading(false);
    }
  };

  const row = (k: string, v?: string | number | null) =>
    v === undefined || v === null || v === "" ? null : (
      <div className="flex justify-between gap-4 text-sm">
        <span className="text-[#B5C7BF]">{k}</span>
        <span className="text-right font-semibold text-white">{v}</span>
      </div>
    );

  const verified = booking?.booking_status === "CHECKED_IN" || booking?.qr_status === "USED";
  const canVerify = booking?.booking_status === "CONFIRMED" && !verified && !message?.ok;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className="fixed bottom-5 right-5 z-[60] inline-flex items-center gap-2 rounded-full bg-[#F5C724] px-5 py-3 text-sm font-extrabold text-[#081116] shadow-lg cursor-pointer"
      >
        <ScanLine className="h-5 w-5" /> Scan QR
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/80 p-4">
          <div className="mx-auto max-w-md space-y-3 rounded-2xl border border-white/15 bg-[#081116] p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase text-[#F5C724]">Verify booking</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="cursor-pointer text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            {scanning && <GateScanner key={round} onScan={lookup} onClose={() => setOpen(false)} />}
            {loading && <p className="text-xs text-[#B5C7BF]">Working…</p>}

            {booking && (
              <div className="space-y-2 rounded-xl border border-white/15 bg-[#0f1e26] p-4">
                <div
                  className={`rounded-lg px-3 py-2 text-xs font-extrabold uppercase ${
                    verified || message?.ok
                      ? "bg-emerald-500/20 text-emerald-300"
                      : booking.booking_status === "CONFIRMED"
                        ? "bg-[#F5C724]/20 text-[#F5C724]"
                        : "bg-red-500/20 text-red-300"
                  }`}
                >
                  {verified || message?.ok
                    ? `Verified${booking.checked_in_by ? ` by ${booking.checked_in_by}` : ""}`
                    : booking.booking_status}
                </div>
                {row("Name", booking.customer_name)}
                {row("Phone", booking.customer_phone)}
                {row("Booking code", booking.booking_reference)}
                {row("Service / court", booking.resource_name)}
                {row("Sport", booking.sport_slug)}
                {row("Team", booking.team_name)}
                {row("Date", dateLabel(booking.booking_date))}
                {row("Time", `${booking.start_time} – ${booking.end_time}`)}
                {row("Guests", booking.guest_count)}
                {row("Payment", booking.payment_status)}
                {row("Paid", booking.amount_paid_paise != null ? inr(booking.amount_paid_paise) : undefined)}
                {row(
                  "Balance to collect",
                  booking.balance_amount_paise ? inr(booking.balance_amount_paise) : undefined
                )}
                {row("Source", booking.source)}
                {row("Notes", booking.booking_notes)}
              </div>
            )}

            {message && (
              <p className={`rounded-lg px-3 py-2 text-sm font-bold ${message.ok ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}`}>
                {message.text}
              </p>
            )}

            {!scanning && (
              <div className="flex gap-2">
                {booking && canVerify && (
                  <button
                    type="button"
                    onClick={verify}
                    disabled={loading}
                    className="flex-1 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-[#081116] cursor-pointer disabled:opacity-60"
                  >
                    Verify
                  </button>
                )}
                <button
                  type="button"
                  onClick={reset}
                  className="flex-1 rounded-xl border border-[#F5C724] px-4 py-3 text-sm font-extrabold text-[#F5C724] cursor-pointer"
                >
                  Scan next
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
