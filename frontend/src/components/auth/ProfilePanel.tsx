"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, CalendarDays, CheckCircle2, ChevronRight, Loader2, LogOut, Mail, Phone, Ticket, X } from "lucide-react";
import { useAuth } from "./AuthContext";
import { useBookingSheet } from "@/components/booking/BookingSheetContext";
import { API_BASE_URL as API_BASE } from "@/lib/api";

interface BookingLite {
  id: string;
  booking_reference: string;
  service_slug: string;
  resource_name?: string;
  booking_date: string;
  start_time: string;
}

const initials = (n?: string | null) => {
  const p = (n || "").trim().split(/\s+/).filter(Boolean);
  if (p.length === 0) return "PC";
  return (p.length === 1 ? p[0].slice(0, 2) : `${p[0][0]}${p[p.length - 1][0]}`).toUpperCase();
};
const day = (iso: string) =>
  new Date(`${String(iso).slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const field = "mt-1 w-full rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#F5C724] focus:outline-none";

/** The member's profile window: details they can edit, a look at their bookings, and the main shortcuts. */
export default function ProfilePanel({ onClose, onLogout }: { onClose: () => void; onLogout: () => void }) {
  const { user, token, setAuthSession } = useAuth();
  const { openBooking } = useBookingSheet();
  const [name, setName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [handle, setHandle] = useState(user?.club_handle || "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [bookings, setBookings] = useState<{ upcoming: BookingLite[]; past: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const t = token || window.localStorage.getItem("porunai_token");
        const res = await fetch(`${API_BASE}/api/users/me/bookings`, { credentials: "include", headers: t ? { Authorization: `Bearer ${t}` } : {} });
        if (!res.ok) return;
        const d = await res.json();
        const up = ((d.upcoming || []) as BookingLite[]).slice().reverse(); // soonest first
        if (!off) setBookings({ upcoming: up, past: (d.past || []).length });
      } catch {
        // the summary is optional; the rest of the window still works
      }
    })();
    return () => {
      off = true;
    };
  }, [token]);

  if (!user) return null;

  const dirty = name.trim() !== (user.full_name || "") || email.trim() !== (user.email || "") || handle.trim().replace(/^@/, "").toLowerCase() !== (user.club_handle || "");
  const since = user.created_at ? new Date(user.created_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (name.trim().length < 2) return setMsg({ ok: false, text: "Please enter your full name." });
    setSaving(true);
    try {
      const t = token || window.localStorage.getItem("porunai_token");
      const res = await fetch(`${API_BASE}/api/auth/complete-profile`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}) },
        body: JSON.stringify({ full_name: name.trim(), email: email.trim() || null, club_handle: handle.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setMsg({ ok: false, text: data.error || "Could not save your details." });
      setAuthSession(data.user, data.token);
      setMsg({ ok: true, text: "Your details are saved." });
    } catch {
      setMsg({ ok: false, text: "Could not reach the server. Try again." });
    } finally {
      setSaving(false);
    }
  };

  const next = bookings?.upcoming[0];

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/65" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="My profile" className="flex h-full w-full flex-col border-l border-[#F5C724]/30 bg-[#081116] text-[#F4F6F5] shadow-2xl sm:max-w-md">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F5C724] to-[#d9a811] text-lg font-extrabold text-[#081116]">{initials(user.full_name)}</span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">{user.full_name}</h2>
              <p className="truncate text-sm font-medium text-[#F5C724]">{user.club_handle ? `@${user.club_handle}` : "No club handle yet"}</p>
              {since && <p className="text-[11px] text-[#B5C7BF]">Member since {since}</p>}
            </div>
          </div>
          <button type="button" aria-label="Close profile" onClick={onClose} className="rounded-full p-2 text-[#B5C7BF] hover:bg-white/10 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#B5C7BF]">Your bookings</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-white/10 bg-[#0f1e26] p-3">
                <p className="text-2xl font-extrabold text-[#F5C724]">{bookings ? bookings.upcoming.length : "–"}</p>
                <p className="text-[11px] text-[#B5C7BF]">Upcoming</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#0f1e26] p-3">
                <p className="text-2xl font-extrabold">{bookings ? bookings.past : "–"}</p>
                <p className="text-[11px] text-[#B5C7BF]">Completed</p>
              </div>
            </div>
            {next ? (
              <Link href="/my-bookings" onClick={onClose} className="flex items-center gap-3 rounded-xl border border-[#F5C724]/30 bg-[#F5C724]/10 p-3 text-xs">
                <CalendarDays className="h-5 w-5 shrink-0 text-[#F5C724]" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">Next: {next.resource_name || next.service_slug}</span>
                  <span className="text-[#B5C7BF]">{day(next.booking_date)} · {next.start_time} · {next.booking_reference}</span>
                </span>
                <ChevronRight className="h-4 w-4 text-[#B5C7BF]" />
              </Link>
            ) : (
              bookings && <p className="text-xs text-[#B5C7BF]">Nothing upcoming. Ready to book your next session?</p>
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => { onClose(); openBooking(); }} className="flex-1 rounded-full bg-[#F5C724] py-2.5 text-xs font-bold text-[#081116] hover:bg-[#ffd644] cursor-pointer">Book now</button>
              <Link href="/my-bookings" onClick={onClose} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#F5C724]/50 py-2.5 text-xs font-bold text-[#F5C724] hover:bg-[#F5C724]/10">
                <Ticket className="h-3.5 w-3.5" /> All bookings
              </Link>
            </div>
          </section>

          <form onSubmit={save} className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#B5C7BF]">Your details</h3>
            <label className="block text-xs font-semibold">Full name
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={field} />
            </label>
            <label className="block text-xs font-semibold">Club handle
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-white/40">@</span>
                <input value={handle} onChange={(e) => setHandle(e.target.value)} maxLength={24} autoComplete="username" className={`${field} pl-7`} />
              </div>
              <span className="text-[11px] font-normal text-[#B5C7BF]">3–24 letters, numbers, . or _</span>
            </label>
            <label className="block text-xs font-semibold">Email <span className="font-normal text-[#B5C7BF]">(optional, for receipts)</span>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="you@example.com" className={`${field} pl-9`} />
              </div>
            </label>
            <div className="text-xs font-semibold">Mobile number
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-white/80">
                <Phone className="h-4 w-4 text-white/40" />
                <span className="flex-1">{user.whatsapp_phone || user.phone}</span>
                {user.is_verified && <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300"><BadgeCheck className="h-3.5 w-3.5" /> Verified</span>}
              </div>
              <span className="text-[11px] font-normal text-[#B5C7BF]">To change your number, please contact the club.</span>
            </div>
            {msg && (
              <p role="status" className={`flex items-center gap-1.5 rounded-xl p-2.5 text-xs ${msg.ok ? "bg-emerald-500/10 text-emerald-200" : "bg-red-500/10 text-red-200"}`}>
                {msg.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />} {msg.text}
              </p>
            )}
            <button type="submit" disabled={saving || !dirty} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F5C724] py-3 text-sm font-bold text-[#081116] hover:bg-[#ffd644] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
            </button>
          </form>

          <section className="space-y-1">
            <h3 className="pb-1 text-xs font-bold uppercase tracking-wider text-[#B5C7BF]">More</h3>
            <Link href="/passes" onClick={onClose} className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold hover:bg-white/5">
              Club passes &amp; memberships <ChevronRight className="h-4 w-4 text-[#B5C7BF]" />
            </Link>
          </section>
        </div>

        <div className="border-t border-white/10 px-5 py-4">
          <button type="button" onClick={onLogout} className="flex w-full items-center justify-center gap-2 rounded-full border border-rose-400/40 py-3 text-sm font-semibold text-rose-200 hover:bg-rose-500/15 cursor-pointer">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </div>
    </div>
  );
}
