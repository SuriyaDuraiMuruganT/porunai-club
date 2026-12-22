"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, AtSign, BadgeCheck, CalendarCheck, CalendarDays, Check, Loader2, LogOut, Mail, Phone, Ticket, User } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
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

const panel = "rounded-2xl border border-white/10 bg-[#0B1F19]";
const input =
  "h-12 w-full rounded-xl border border-white/15 bg-[#122B21] pl-11 pr-3 text-[15px] text-white placeholder:text-white/35 focus:border-[#F5C724] focus:outline-none focus:ring-2 focus:ring-[#F5C724]/25";

function Tile({ icon: Icon, title, hint, primary = false, ...rest }: { icon: React.ElementType; title: string; hint: string; primary?: boolean } & ({ href: string; onNavigate?: () => void; onClick?: never } | { onClick: () => void; href?: never })) {
  const cls = `group flex items-center gap-3.5 rounded-2xl border p-4 text-left transition cursor-pointer ${
    primary ? "border-[#F5C724] bg-[#F5C724] text-[#081116] hover:bg-[#ffd644]" : "border-white/12 bg-[#0B1F19] text-white hover:border-[#F5C724]/60 hover:bg-[#10281f]"
  }`;
  const body = (
    <>
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${primary ? "bg-[#081116]/12" : "bg-[#F5C724]/15 text-[#F5C724]"}`}>
        <Icon className="h-6 w-6" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold leading-tight">{title}</span>
        <span className={`block text-xs ${primary ? "text-[#081116]/70" : "text-[#B5C7BF]"}`}>{hint}</span>
      </span>
      <ArrowRight className={`h-5 w-5 shrink-0 transition group-hover:translate-x-0.5 ${primary ? "" : "text-[#F5C724]"}`} />
    </>
  );
  return "href" in rest && rest.href ? (
    <Link href={rest.href} onNavigate={rest.onNavigate} className={cls}>{body}</Link>
  ) : (
    <button type="button" onClick={rest.onClick} className={cls}>{body}</button>
  );
}

export default function ProfileContent({ onClose, onLogout }: { onClose?: () => void; onLogout?: () => void }) {
  const { user, token, loading, logout, openAuthModal, setAuthSession } = useAuth();
  const { openBooking } = useBookingSheet();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [handle, setHandle] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [bookings, setBookings] = useState<{ upcoming: BookingLite[]; past: number } | null>(null);

  useEffect(() => {
    if (!onClose && !loading && !user) openAuthModal();
  }, [onClose, loading, user, openAuthModal]);

  useEffect(() => {
    if (!user) return;
    setName(user.full_name || "");
    setEmail(user.email || "");
    setHandle(user.club_handle || "");
  }, [user]);

  useEffect(() => {
    if (!user) return;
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
        // the summary is optional; the rest of the page still works
      }
    })();
    return () => {
      off = true;
    };
  }, [user, token]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-[#F5C724]">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  }
  if (!user) {
    return <p className="px-4 pt-32 text-center text-sm text-[#B5C7BF]">Please sign in to see your profile.</p>;
  }

  const dirty = name.trim() !== (user.full_name || "") || email.trim() !== (user.email || "") || handle.trim().replace(/^@/, "").toLowerCase() !== (user.club_handle || "");
  const since = user.created_at ? new Date(user.created_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : null;
  const next = bookings?.upcoming[0];
  const phone = user.whatsapp_phone || user.phone;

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

  const doLogout = async () => {
    if (!window.confirm("Log out of your account?")) return;
    await logout();
    router.push("/");
  };

  return (
    <div className={onClose ? "p-5" : "mx-auto w-full max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14"}>
      {!onClose && <h1 className="font-[family-name:var(--font-display)] text-5xl font-semibold leading-none text-white sm:text-6xl">My Profile</h1>}
      {!onClose && <p className="mt-3 text-sm text-[#B5C7BF]">Your details, bookings and shortcuts in one place.</p>}

      <div className={onClose ? "grid gap-6" : "mt-8 grid gap-6 lg:grid-cols-[300px_1fr]"}>
        {/* Identity */}
        <aside className={onClose ? undefined : "lg:sticky lg:top-36 lg:self-start"}>
          <div className={`${panel} p-6`}>
            <div className="flex items-center gap-4 lg:flex-col lg:items-start">
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#F5C724] text-2xl font-extrabold text-[#081116]">{initials(user.full_name)}</span>
              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold text-white">{user.full_name}</h2>
                <p className="truncate text-sm font-semibold text-[#F5C724]">{user.club_handle ? `@${user.club_handle}` : "No club handle yet"}</p>
                {since && <p className="mt-0.5 text-xs text-[#B5C7BF]">Member since {since}</p>}
              </div>
            </div>
            <dl className="mt-5 space-y-3 border-t border-white/10 pt-5 text-sm">
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-[#F5C724]" />
                <span className="flex-1 truncate text-white">{phone}</span>
                {user.is_verified && <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-400" aria-label="Verified" />}
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 shrink-0 text-[#F5C724]" />
                <span className="flex-1 truncate text-white">{user.email || <span className="text-[#B5C7BF]">No email added</span>}</span>
              </div>
            </dl>
            <button
              type="button"
              onClick={onLogout ?? doLogout}
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-rose-400/50 text-sm font-bold text-rose-200 transition hover:bg-rose-500/15 cursor-pointer"
            >
              <LogOut className="h-5 w-5" /> Log out
            </button>
          </div>
        </aside>

        <div className="space-y-6">
          {/* Shortcuts */}
          <section aria-label="Shortcuts" className="grid gap-3 sm:grid-cols-2">
            <Tile primary icon={CalendarCheck} title="Book now" hint="Turf, pool, cafe & more" onClick={() => {
              onClose?.();
              openBooking();
            }} />
            <Tile icon={Ticket} title="My bookings" hint="QR passes & invoices" href="/my-bookings" onNavigate={onClose} />
          </section>

          {/* Bookings summary */}
          <section className={`${panel} p-5 sm:p-6`}>
            <h3 className="text-lg font-bold text-white">Your bookings</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#122B21] p-4">
                <p className="text-3xl font-extrabold text-[#F5C724]">{bookings ? bookings.upcoming.length : "–"}</p>
                <p className="text-sm text-[#B5C7BF]">Upcoming</p>
              </div>
              <div className="rounded-xl bg-[#122B21] p-4">
                <p className="text-3xl font-extrabold text-white">{bookings ? bookings.past : "–"}</p>
                <p className="text-sm text-[#B5C7BF]">Completed</p>
              </div>
            </div>
            {next ? (
              <Link href="/my-bookings" onNavigate={onClose} className="mt-3 flex items-center gap-4 rounded-xl border border-[#F5C724]/40 bg-[#F5C724]/10 p-4 transition hover:bg-[#F5C724]/15">
                <CalendarDays className="h-6 w-6 shrink-0 text-[#F5C724]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-white">Next: {next.resource_name || next.service_slug}</span>
                  <span className="text-sm text-[#B5C7BF]">{day(next.booking_date)} · {next.start_time} · {next.booking_reference}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-[#F5C724]" />
              </Link>
            ) : (
              bookings && <p className="mt-3 text-sm text-[#B5C7BF]">Nothing upcoming. Ready to book your next session?</p>
            )}
          </section>

          {/* Details */}
          <form onSubmit={save} className={`${panel} p-5 sm:p-6`}>
            <h3 className="text-lg font-bold text-white">Personal details</h3>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-white">Full name
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#F5C724]" />
                  <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={input} />
                </div>
              </label>
              <label className="block text-sm font-semibold text-white">Club handle
                <div className="relative mt-1.5">
                  <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#F5C724]" />
                  <input value={handle} onChange={(e) => setHandle(e.target.value)} maxLength={24} autoComplete="username" className={input} />
                </div>
                <span className="mt-1 block text-xs font-normal text-[#B5C7BF]">3–24 letters, numbers, . or _</span>
              </label>
              <label className="block text-sm font-semibold text-white">Email <span className="font-normal text-[#B5C7BF]">(for receipts)</span>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#F5C724]" />
                  <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="you@example.com" className={input} />
                </div>
              </label>
              <div className="text-sm font-semibold text-white">Mobile number
                <div className="relative mt-1.5">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#F5C724]" />
                  <div className="flex h-12 items-center rounded-xl border border-white/10 bg-white/[0.04] pl-11 pr-3 text-[15px] font-normal text-white/85">
                    <span className="flex-1">{phone}</span>
                    {user.is_verified && <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300"><BadgeCheck className="h-4 w-4" /> Verified</span>}
                  </div>
                </div>
                <span className="mt-1 block text-xs font-normal text-[#B5C7BF]">To change your number, please contact the club.</span>
              </div>
            </div>

            {msg && (
              <p role="status" className={`mt-5 flex items-center gap-2 rounded-xl p-3 text-sm ${msg.ok ? "bg-emerald-500/10 text-emerald-200" : "bg-red-500/10 text-red-200"}`}>
                {msg.ok && <Check className="h-4 w-4 shrink-0" />} {msg.text}
              </p>
            )}
            <div className="mt-6 flex justify-end">
              <button type="submit" disabled={saving || !dirty} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#F5C724] px-7 text-sm font-bold text-[#081116] transition hover:bg-[#ffd644] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer">
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />} Save changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
