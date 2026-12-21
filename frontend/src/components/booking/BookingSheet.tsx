"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  History,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  Tag,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { API_BASE_URL as API_BASE } from "@/lib/api";
import BookingCheckoutModal, { type CheckoutBookingDraft } from "./BookingCheckoutModal";
import { mergeRanges, rangesLabel, toMins, type Range } from "./bookingTime";
import type { AvailabilityPayload } from "@/components/turf/booking/bookingTypes";
import { DEFAULT_TURF_SPORTS, type FixedSlotOption, type SportId } from "@/components/turf/turfData";
import {
  addDaysIso,
  format12hFromOffset,
  formatDurationText,
  formatLongDate,
  getIstTodayIso,
} from "@/components/turf/booking/bookingFormat";

export type ServiceSlug = "turf" | "pool" | "coworking" | "banquet" | "cafe";

const MAX_SLOTS = 6; // shortcut: fixed cap per booking, move to a CMS setting if the club wants it editable
const CLUB_WHATSAPP_NUMBER = "916381406998";
const PERIOD_ORDER = ["Morning", "Afternoon", "Evening", "Late Night", "Full Day"];

const SERVICES: { slug: ServiceSlug; label: string; hint: string; guests: string }[] = [
  { slug: "turf", label: "Turf", hint: "Football, cricket & more", guests: "Players" },
  { slug: "pool", label: "Swimming Pool", hint: "Lane slots by the hour", guests: "Swimmers" },
  { slug: "coworking", label: "Coworking", hint: "Desks & meeting rooms", guests: "People" },
  { slug: "cafe", label: "Cafe", hint: "Reserve a table", guests: "Guests" },
  { slug: "banquet", label: "Banquet", hint: "Events & celebrations", guests: "Guests" },
];
const EVENT_TYPES = ["Wedding", "Reception", "Birthday", "Corporate", "Other"];

interface LiveSlot {
  id: string;
  resource_id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  range_label: string;
  period: string;
  mode: "EXCLUSIVE" | "CAPACITY";
  remaining_capacity: number;
  status: "PAST" | "BLOCKED_ADMIN" | "BOOKED" | "HELD" | "AVAILABLE";
  unit_price: number;
  is_peak?: boolean;
}
interface GenericData {
  resources: { id: string; name: string; capacity: number }[];
  slots: LiveSlot[];
  pricing?: { gst_mode?: string; gst_percentage?: number; base_rate?: string | number; peak_rate?: string | number };
  coupons?: { code: string; discount_type: string; discount_value: string | number; min_amount?: string | number | null }[];
}

interface Recent {
  service: ServiceSlug;
  resourceId: string;
  sport: string;
  name: string;
  date: string;
  guests: number;
}

const DRAFT_KEY = "porunai_booking_sheet_draft_v1";
interface SavedDraft {
  service: ServiceSlug;
  dateIso: string;
  resourceId: string;
  sport: SportId | "";
  picked: string[];
  flex: { start: number | null; end: number | null };
  guests: number;
  couponCode: string;
  savedAt: number;
  endAt?: number; // when the picked time ends (epoch ms); unset while no end time is chosen
}
// A half-finished selection is kept for a day, and dropped once its date or its picked time has passed.
function readSaved(): SavedDraft | null {
  try {
    const r = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null") as SavedDraft | null;
    if (r && Date.now() - r.savedAt < 864e5 && r.dateIso >= getIstTodayIso() && !(r.endAt && r.endAt <= Date.now())) return r;
  } catch {
    // unreadable storage: start fresh
  }
  return null;
}
const hm = (t: string) => toMins(t) ?? 0;
const slotRange = (s: { start_time: string; end_time: string }): Range => {
  const a = hm(s.start_time);
  const b = hm(s.end_time);
  return { s: a, e: b <= a ? b + 1440 : b };
};
const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

const guestWord = (plural: string, n: number) => (n === 1 ? (plural === "People" ? "Person" : plural.slice(0, -1)) : plural).toLowerCase();
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const chip = (active: boolean, disabled = false) =>
  `rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
    disabled
      ? "cursor-not-allowed border-white/5 bg-white/[0.03] text-white/25 line-through"
      : active
      ? "cursor-pointer border-[#F5C724] bg-[#F5C724] text-[#081116]"
      : "cursor-pointer border-white/15 bg-[#0f1e26] text-[#F4F6F5] hover:border-[#F5C724]/60"
  }`;

function groupByPeriod<T extends { period: string }>(items: T[]) {
  const groups: Record<string, T[]> = {};
  for (const it of items) (groups[it.period] ||= []).push(it);
  return Object.entries(groups).sort(
    (a, b) => PERIOD_ORDER.indexOf(a[0]) - PERIOD_ORDER.indexOf(b[0])
  );
}

function Step({ n, title, note, children }: { n: number; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline gap-2">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F5C724] text-[11px] font-extrabold text-[#081116]">
          {n}
        </span>
        <h3 className="text-sm font-bold">{title}</h3>
        {note && <span className="text-[11px] text-[#B5C7BF]">{note}</span>}
      </div>
      {children}
    </section>
  );
}

function RecentRow({ items, onPick }: { items: Recent[]; onPick: (r: Recent) => void }) {
  return (
    <div className="space-y-2">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#B5C7BF]"><History className="h-3.5 w-3.5" /> Book again</p>
      <div className="flex flex-wrap gap-2">
        {items.map((r) => {
          const m = SERVICES.find((x) => x.slug === r.service)!;
          return (
            <button key={`${r.service}${r.resourceId}${r.sport}`} type="button" onClick={() => onPick(r)} className="rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2 text-left text-xs hover:border-[#F5C724]/60 cursor-pointer">
              <span className="block font-bold">{m.label}{r.sport ? ` · ${r.sport}` : r.name ? ` · ${r.name}` : ""}</span>
              <span className="block text-[11px] text-[#B5C7BF]">Last booked {shortDate(r.date)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/15 bg-[#0f1e26] px-3 py-2">
      <span className="text-xs font-semibold">{label}</span>
      <div className="flex items-center gap-3">
        <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="rounded-full border border-white/20 p-1.5 disabled:opacity-30 cursor-pointer">
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-6 text-center text-sm font-bold" aria-live="polite">{value}</span>
        <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="rounded-full border border-white/20 p-1.5 disabled:opacity-30 cursor-pointer">
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

/** One booking interface for every service: date, space, times, people, then pay. Login is asked only at the pay step. */
export default function BookingSheet({ initialService, onClose }: { initialService?: ServiceSlug; onClose: () => void }) {
  const { user, token, openAuthModal } = useAuth();
  const [saved] = useState(readSaved);
  const init = saved && initialService && saved.service === initialService ? saved : null;
  const [service, setService] = useState<ServiceSlug | null>(initialService ?? null);
  const [dateIso, setDateIso] = useState(init?.dateIso ?? getIstTodayIso());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generic, setGeneric] = useState<GenericData | null>(null);
  const [turf, setTurf] = useState<AvailabilityPayload | null>(null);
  const [resourceId, setResourceId] = useState(init?.resourceId ?? "");
  const [sport, setSport] = useState<SportId | "">(init?.sport ?? "");
  const [picked, setPicked] = useState<string[]>(init?.picked ?? []);
  const [flex, setFlex] = useState<{ start: number | null; end: number | null }>(init?.flex ?? { start: null, end: null });
  const [guests, setGuests] = useState(init?.guests ?? 1);
  const [couponCode, setCouponCode] = useState(init?.couponCode ?? "");
  const [recent, setRecent] = useState<Recent[]>([]);
  const [eventType, setEventType] = useState(EVENT_TYPES[0]);
  const [checkoutDraft, setCheckoutDraft] = useState<CheckoutBookingDraft | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const meta = SERVICES.find((s) => s.slug === service) || null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !checkoutDraft && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, checkoutDraft]);

  const load = useCallback(async () => {
    if (!service || service === "banquet") return;
    setLoading(true);
    setError(null);
    try {
      const url =
        service === "turf"
          ? `${API_BASE}/api/turf/availability?date=${dateIso}`
          : `${API_BASE}/api/services/${service}/slots?date=${dateIso}`;
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not load times. Please try again.");
        return;
      }
      if (service === "turf") {
        const t = data as AvailabilityPayload;
        setTurf(t);
        const ids = new Set(t.fixedSlots.map((x) => x.id));
        setPicked((p) => p.filter((id) => ids.has(id)));
      } else {
        const g = data as GenericData;
        setGeneric(g);
        const ids = new Set(g.slots.map((x) => x.id));
        setPicked((p) => p.filter((id) => ids.has(id)));
        setResourceId((prev) => (g.resources?.some((r) => r.id === prev) ? prev : g.resources?.[0]?.id ?? ""));
      }
    } catch {
      setError("Could not reach the booking server. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }, [service, dateIso]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!user) return;
    let off = false;
    (async () => {
      try {
        const t = token || window.localStorage.getItem("porunai_token");
        const res = await fetch(`${API_BASE}/api/users/me/bookings`, { credentials: "include", headers: t ? { Authorization: `Bearer ${t}` } : {} });
        if (!res.ok) return;
        const d = await res.json();
        const seen = new Set<string>();
        const out: Recent[] = [];
        for (const b of [...(d.upcoming || []), ...(d.past || [])]) {
          const key = `${b.service_slug}|${b.resource_id}|${b.sport_slug || ""}`;
          if (seen.has(key) || b.service_slug === "banquet" || !SERVICES.some((x) => x.slug === b.service_slug)) continue;
          seen.add(key);
          out.push({ service: b.service_slug, resourceId: b.resource_id || "", sport: b.sport_slug || "", name: b.resource_name || "", date: b.booking_date, guests: Number(b.guest_count) || 1 });
          if (out.length >= 3) break;
        }
        if (!off) setRecent(out);
      } catch {
        // shortcuts are optional: no list if the server is unreachable
      }
    })();
    return () => {
      off = true;
    };
  }, [user, token]);

  const clearPicks = () => {
    setPicked([]);
    setFlex({ start: null, end: null });
  };
  const chooseService = (s: ServiceSlug) => {
    setService(s);
    setGeneric(null);
    setTurf(null);
    setResourceId("");
    setSport("");
    setGuests(1);
    setCouponCode("");
    clearPicks();
  };
  const bookAgain = (r: Recent) => {
    chooseService(r.service);
    setResourceId(r.resourceId);
    setSport(r.sport as SportId | "");
    setGuests(r.guests);
  };
  const resume = () => {
    if (!saved) return;
    setService(saved.service);
    setDateIso(saved.dateIso);
    setResourceId(saved.resourceId);
    setSport(saved.sport);
    setPicked(saved.picked);
    setFlex(saved.flex);
    setGuests(saved.guests);
    setCouponCode(saved.couponCode);
  };
  const changeDate = (d: string) => {
    setDateIso(d);
    clearPicks();
  };
  const toggle = (id: string, single = false) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : single ? [id] : p.length >= MAX_SLOTS ? p : [...p, id]));

  // ---- date strip (turf has its own booking window)
  const today = getIstTodayIso();
  const first = turf?.windowInfo?.firstBookableDate ?? today;
  const last = turf?.windowInfo?.lastBookableDate ?? addDaysIso(today, 20);
  const days: string[] = [];
  for (let d = first, i = 0; d <= last && i < 30; d = addDaysIso(d, 1), i++) days.push(d);

  // ---- price + draft, per service type
  const label = meta?.label || "";
  let total = 0;
  let missing = "";
  let draft: CheckoutBookingDraft | null = null;
  let maxGuests = 1;
  let capacityMode = false;
  let slotCount = 0;
  let availableCount = 0;
  let timeBody: React.ReactNode = null;
  let summary = "";
  let totalMins = 0;
  let endMin: number | null = null; // minutes after midnight (IST) when the picked time ends
  const offerLines: string[] = [];
  let couponOffer: { code: string; text: string } | null = null;

  if (service === "turf" && turf) {
    const rules = turf.rules;
    const fixedMode = rules.bookingMode !== "FLEXIBLE";
    const gstExcl = turf.gstConfig?.gst_mode === "EXCLUSIVE";
    const gstPct = Number(turf.gstConfig?.gst_percentage ?? 18);
    const withGst = (n: number) => (gstExcl ? n + Math.round((n * gstPct) / 100) : n);
    const resource = turf.resourceId || "";
    const sel = fixedMode
      ? turf.fixedSlots.filter((s) => picked.includes(s.id) && s.status === "AVAILABLE").sort((a, b) => a.startOffset - b.startOffset)
      : [];
    const startOpt = fixedMode ? null : turf.flexStarts.find((f) => f.startOffset === flex.start && f.status === "AVAILABLE") || null;
    const endOpt = startOpt?.endOptions.find((e) => e.endOffset === flex.end) || null;
    availableCount = fixedMode ? turf.fixedSlots.filter((s) => s.status === "AVAILABLE").length : turf.flexStarts.filter((f) => f.status === "AVAILABLE").length;
    slotCount = fixedMode ? sel.length : endOpt ? 1 : 0;
    const subtotal = fixedMode ? sel.reduce((a, s) => a + Math.round(s.pricePaise / 100), 0) : endOpt?.breakdown.totalInr || 0;
    total = withGst(subtotal);
    summary = fixedMode ? rangesLabel(sel.map((s) => ({ s: s.startOffset, e: s.endOffset }))) : endOpt ? `${startOpt!.startLabel} – ${endOpt.endLabel}` : "";
    if (fixedMode) totalMins = sel.reduce((a, s) => a + s.durationMins, 0);
    else if (endOpt) totalMins = endOpt.endOffset - startOpt!.startOffset;
    endMin = fixedMode ? (sel.length ? Math.max(...sel.map((s) => s.endOffset)) : null) : endOpt ? endOpt.endOffset : null;
    if (rules.offerBadge || rules.offerDescription || rules.holidayName) offerLines.push([rules.offerBadge, rules.offerDescription || rules.holidayName].filter(Boolean).join(" · "));
    if (!sport) missing = "Choose a sport";
    else if (slotCount === 0) missing = fixedMode ? "Pick at least one time slot" : flex.start == null ? "Pick a start time" : "Pick an end time";

    if (!missing && sport) {
      const sportName = (turf.sports?.length ? turf.sports : DEFAULT_TURF_SPORTS).find((s) => s.slug === sport)?.name_en || "Turf";
      const durationMins = fixedMode ? sel.reduce((a, s) => a + s.durationMins, 0) : endOpt!.endOffset - startOpt!.startOffset;
      draft = {
        serviceSlug: "turf",
        sportSlug: sport,
        title: `${sportName} · Porunai Turf`,
        subtitle: `${formatDurationText(durationMins)} · ${fixedMode ? "Fixed Session" : "Flexible Session"}`,
        dateLabel: formatLongDate(dateIso),
        slotLabel: summary,
        durationLabel: formatDurationText(durationMins),
        guestCount: 1,
        totalAmount: total,
        bookingDate: dateIso,
        resourceId: resource,
        holdDurationMins: turf.config?.hold_duration_mins || 10,
        slots: fixedMode
          ? sel.map((s) => ({ resource_id: resource, booking_date: dateIso, start_time: s.startTime, end_time: s.endTime, start_offset: s.startOffset, end_offset: s.endOffset, duration_mins: s.durationMins, guest_count: 1 }))
          : [{ resource_id: resource, booking_date: dateIso, start_time: format12hFromOffset(startOpt!.startOffset), end_time: format12hFromOffset(endOpt!.endOffset), start_offset: startOpt!.startOffset, end_offset: endOpt!.endOffset, duration_mins: durationMins, guest_count: 1 }],
      };
    }

    timeBody = rules.isClosed ? (
      <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-200">{rules.closureReason || "The turf is closed on this day."}</p>
    ) : !turf.windowCheck?.allowed ? (
      <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-200">{turf.windowCheck?.reason || "This date isn't open for booking yet."}</p>
    ) : fixedMode ? (
      groupByPeriod<FixedSlotOption>(turf.fixedSlots.filter((s) => s.status !== "PAST")).map(([period, list]) => (
        <div key={period} className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B5C7BF]">{period}</p>
          <div className="grid grid-cols-2 gap-2">
            {list.map((s) => (
              <button key={s.id} type="button" disabled={s.status !== "AVAILABLE"} aria-pressed={picked.includes(s.id)} onClick={() => toggle(s.id, !rules.fixedMultiSelect)} className={chip(picked.includes(s.id), s.status !== "AVAILABLE")}>
                <span className="block">{s.startLabel} – {s.endLabel}</span>
                <span className="block text-[11px] font-medium opacity-75">{s.status === "AVAILABLE" ? `${inr(s.pricePaise / 100)}${s.rateType === "NIGHT" ? " · Night rate" : ""}` : s.status === "HELD" ? "On hold" : "Booked"}</span>
              </button>
            ))}
          </div>
        </div>
      ))
    ) : (
      <>
        {groupByPeriod(turf.flexStarts.filter((f) => f.status !== "PAST")).map(([period, list]) => (
          <div key={period} className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B5C7BF]">{period} · start time</p>
            <div className="grid grid-cols-3 gap-2">
              {list.map((f) => (
                <button key={f.startOffset} type="button" disabled={f.status !== "AVAILABLE"} aria-pressed={flex.start === f.startOffset} onClick={() => setFlex({ start: f.startOffset, end: null })} className={chip(flex.start === f.startOffset, f.status !== "AVAILABLE")}>
                  {f.startLabel}
                </button>
              ))}
            </div>
          </div>
        ))}
        {startOpt && (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F5C724]">How long? (ends at)</p>
            <div className="grid grid-cols-2 gap-2">
              {startOpt.endOptions.map((e) => (
                <button key={e.endOffset} type="button" aria-pressed={flex.end === e.endOffset} onClick={() => setFlex((f) => ({ ...f, end: e.endOffset }))} className={chip(flex.end === e.endOffset)}>
                  <span className="block">{e.durationLabel} · till {e.endLabel}</span>
                  <span className="block text-[11px] font-medium opacity-75">{inr(e.breakdown.totalInr)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </>
    );
  } else if (service && service !== "turf" && service !== "banquet" && generic) {
    const slots = generic.slots.filter((s) => s.resource_id === resourceId && s.status !== "PAST");
    const res = generic.resources.find((r) => r.id === resourceId);
    const sel = slots.filter((s) => picked.includes(s.id) && s.status === "AVAILABLE").sort((a, b) => a.start_time.localeCompare(b.start_time));
    capacityMode = (sel[0]?.mode ?? slots[0]?.mode) === "CAPACITY";
    maxGuests = Math.max(1, sel.length ? Math.min(...sel.map((s) => s.remaining_capacity)) : Number(res?.capacity || 1));
    const g = Math.min(guests, maxGuests);
    availableCount = slots.filter((s) => s.status === "AVAILABLE").length;
    slotCount = sel.length;
    const subtotal = sel.reduce((a, s) => a + Number(s.unit_price) * (capacityMode ? g : 1), 0);
    const gstPct = Number(generic.pricing?.gst_percentage ?? 18);
    total = generic.pricing?.gst_mode === "EXCLUSIVE" ? subtotal + Math.round((subtotal * gstPct) / 100) : subtotal;
    summary = rangesLabel(sel.map(slotRange));
    totalMins = mergeRanges(sel.map(slotRange)).reduce((a, r) => a + (r.e - r.s), 0);
    endMin = sel.length ? Math.max(...sel.map((s) => slotRange(s).e)) : null;
    const baseRate = Number(generic.pricing?.base_rate ?? 0);
    const peakRate = Number(generic.pricing?.peak_rate ?? 0);
    if (peakRate > baseRate && baseRate > 0) offerLines.push(`Off-peak ${inr(baseRate)} · Peak hours ${inr(peakRate)}`);
    const c = generic.coupons?.[0];
    if (c) couponOffer = { code: c.code, text: `${/perc/i.test(c.discount_type) ? `${Number(c.discount_value)}%` : inr(Number(c.discount_value))} off${Number(c.min_amount) > 0 ? ` above ${inr(Number(c.min_amount))}` : ""}` };
    if (slotCount === 0) missing = "Pick at least one time slot";
    else if (res) {
      draft = {
        serviceSlug: service,
        title: `${label} · ${res.name}`,
        subtitle: `${slotCount} slot${slotCount > 1 ? "s" : ""}${capacityMode ? ` · ${g} ${guestWord(meta!.guests, g)}` : ""}`,
        dateLabel: formatLongDate(dateIso),
        slotLabel: summary,
        guestCount: capacityMode ? g : 1,
        totalAmount: total,
        bookingDate: dateIso,
        resourceId: res.id,
        couponCode: couponCode || undefined,
        slots: sel.map((s) => ({ resource_id: s.resource_id, booking_date: s.booking_date, start_time: s.start_time, end_time: s.end_time, guest_count: capacityMode ? g : 1 })),
      };
    }
    timeBody = slots.length === 0 ? (
      <p className="rounded-xl bg-white/5 p-3 text-xs text-[#B5C7BF]">No times are published for this day yet.</p>
    ) : (
      groupByPeriod(slots).map(([period, list]) => (
        <div key={period} className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B5C7BF]">{period}</p>
          <div className="grid grid-cols-2 gap-2">
            {list.map((s) => {
              const ok = s.status === "AVAILABLE";
              return (
                <button key={s.id} type="button" disabled={!ok} aria-pressed={picked.includes(s.id)} onClick={() => toggle(s.id)} className={chip(picked.includes(s.id), !ok)}>
                  <span className="block">{s.range_label}</span>
                  <span className="block text-[11px] font-medium opacity-75">
                    {ok ? `${inr(s.unit_price)}${s.is_peak ? " · Peak" : ""}${s.mode === "CAPACITY" && s.remaining_capacity <= 5 ? ` · ${s.remaining_capacity} left` : ""}` : s.status === "HELD" ? "On hold" : "Full"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))
    );
  }

  useEffect(() => {
    if (!service || confirmed || !(picked.length || flex.start != null || sport)) return;
    const endAt = endMin != null ? Date.parse(`${dateIso}T00:00:00+05:30`) + endMin * 60000 : undefined;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ service, dateIso, resourceId, sport, picked, flex, guests, couponCode, savedAt: Date.now(), endAt } satisfies SavedDraft));
    } catch {
      // storage full or blocked: the selection just is not remembered
    }
  }, [service, dateIso, resourceId, sport, picked, flex, guests, couponCode, confirmed, endMin]);

  const guestValue = Math.min(guests, maxGuests);
  const goPay = () => {
    if (!draft) return;
    const d = draft;
    if (!user) {
      openAuthModal({ ctaLabel: "Continue to payment", onSuccess: () => setCheckoutDraft(d) });
      return;
    }
    setCheckoutDraft(d);
  };

  const nextOpenDay = days.find((d) => d > dateIso);
  const waText = `Hi Porunai Club, I'd like to ${service === "banquet" ? `enquire about the banquet for a ${eventType.toLowerCase()} on ${formatLongDate(dateIso)} for about ${guests} guests` : `book ${label} on ${formatLongDate(dateIso)}`}.`;
  const waHref = `https://wa.me/${CLUB_WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-end bg-black/65 sm:items-stretch" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Book Porunai Club" className="flex h-[92dvh] w-full flex-col rounded-t-3xl border-[#F5C724]/30 bg-[#081116] text-[#F4F6F5] shadow-2xl sm:h-full sm:max-w-lg sm:rounded-none sm:border-l">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            {service && (
              <button type="button" aria-label="Change service" onClick={() => setService(null)} className="rounded-full p-1.5 text-[#B5C7BF] hover:bg-white/10 cursor-pointer">
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <h2 className="text-base font-bold">{meta ? `Book ${meta.label}` : "What would you like to book?"}</h2>
              {user && <p className="text-[11px] text-[#B5C7BF]">Booking as {user.full_name}</p>}
            </div>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-full p-2 text-[#B5C7BF] hover:bg-white/10 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {!service ? (
            <div className="grid">
              {saved && (
                <button type="button" onClick={resume} className="group mb-3 flex items-baseline gap-4 border-l-2 border-[#F5C724] bg-white/[0.03] py-3 pl-4 pr-3 text-left cursor-pointer">
                  <span className="flex-1">
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C724]">Pick up where you left off</span>
                    <span className="mt-1 block text-sm text-[#F4F6F5]">{SERVICES.find((x) => x.slug === saved.service)?.label}, {shortDate(saved.dateIso)}{saved.picked.length ? `, ${saved.picked.length} slot${saved.picked.length > 1 ? "s" : ""}` : ""}</span>
                  </span>
                  <span aria-hidden className="text-[#B5C7BF] transition group-hover:translate-x-1 group-hover:text-[#F5C724]">→</span>
                </button>
              )}
              {recent.length > 0 && <RecentRow items={recent} onPick={bookAgain} />}
              {SERVICES.map(({ slug, label: l, hint }, i) => (
                <button key={slug} type="button" onClick={() => chooseService(slug)} className="group flex items-baseline gap-4 border-b border-white/10 py-4 text-left cursor-pointer">
                  <span className="w-6 font-[family-name:var(--font-display)] text-base tabular-nums text-[#F5C724]/70">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1">
                    <span className="block font-[family-name:var(--font-display)] text-[26px] font-semibold leading-none">{l}</span>
                    <span className="mt-1.5 block text-xs text-[#B5C7BF]">{hint}</span>
                  </span>
                  <span aria-hidden className="text-[#B5C7BF] transition group-hover:translate-x-1 group-hover:text-[#F5C724]">→</span>
                </button>
              ))}
            </div>
          ) : (
            <>
              {recent.some((r) => r.service === service) && (
                <RecentRow items={recent.filter((r) => r.service === service)} onPick={bookAgain} />
              )}
              <Step n={1} title="Pick a date">
                <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {days.map((d) => {
                    const dt = new Date(`${d}T12:00:00Z`);
                    return (
                      <button key={d} type="button" aria-pressed={d === dateIso} onClick={() => changeDate(d)} className={`${chip(d === dateIso)} shrink-0 text-center`}>
                        <span className="block text-[10px] uppercase opacity-75">{d === today ? "Today" : dt.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" })}</span>
                        <span className="block text-base font-bold leading-tight">{dt.getUTCDate()}</span>
                        <span className="block text-[10px] opacity-75">{dt.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}</span>
                      </button>
                    );
                  })}
                </div>
                {offerLines.map((o) => (
                  <p key={o} className="flex items-start gap-1.5 rounded-xl bg-[#F5C724]/10 px-3 py-2 text-xs text-[#F5C724]"><Tag className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {o}</p>
                ))}
                {couponOffer && (
                  <button type="button" aria-pressed={couponCode === couponOffer.code} onClick={() => setCouponCode((c) => (c ? "" : couponOffer!.code))} className={`flex w-full items-center gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold cursor-pointer ${couponCode ? "border-[#F5C724] bg-[#F5C724] text-[#081116]" : "border-[#F5C724]/40 text-[#F5C724]"}`}>
                    <Tag className="h-3.5 w-3.5 shrink-0" /> {couponCode ? `Code ${couponOffer.code} added — apply it at payment` : `Offer: ${couponOffer.text} with code ${couponOffer.code}. Tap to use`}
                  </button>
                )}
              </Step>

              {service === "banquet" ? (
                <>
                  <Step n={2} title="Type of event">
                    <div className="flex flex-wrap gap-2">
                      {EVENT_TYPES.map((t) => (
                        <button key={t} type="button" aria-pressed={eventType === t} onClick={() => setEventType(t)} className={chip(eventType === t)}>{t}</button>
                      ))}
                    </div>
                  </Step>
                  <Step n={3} title="Approximate guests">
                    <Stepper label="Guests" value={guests} min={10} max={1000} onChange={setGuests} />
                  </Step>
                  <p className="rounded-xl bg-white/5 p-3 text-xs text-[#B5C7BF]">Banquets are quoted by the club team. Send your date and guest count and we&apos;ll reply with availability and pricing.</p>
                </>
              ) : (
                <>
                  {service === "turf" && turf && (
                    <Step n={2} title="Choose your sport">
                      <div className="flex flex-wrap gap-2">
                        {(turf.sports?.length ? turf.sports : DEFAULT_TURF_SPORTS).filter((s) => s.is_active !== false).map((s) => (
                          <button key={s.slug} type="button" aria-pressed={sport === s.slug} onClick={() => setSport(s.slug)} className={chip(sport === s.slug)}>{s.name_en}</button>
                        ))}
                      </div>
                    </Step>
                  )}
                  {service !== "turf" && generic && generic.resources.length > 1 && (
                    <Step n={2} title={service === "pool" ? "Choose your lane" : service === "cafe" ? "Choose a table" : "Choose your space"}>
                      <div className="flex flex-wrap gap-2">
                        {generic.resources.map((r) => (
                          <button key={r.id} type="button" aria-pressed={resourceId === r.id} onClick={() => { setResourceId(r.id); clearPicks(); }} className={chip(resourceId === r.id)}>{r.name}</button>
                        ))}
                      </div>
                    </Step>
                  )}

                  <Step n={service === "turf" || (generic && generic.resources.length > 1) ? 3 : 2} title="Choose your time" note={`Pick up to ${MAX_SLOTS} slots`}>
                    {loading ? (
                      <div className="flex items-center gap-2 text-xs text-[#B5C7BF]"><Loader2 className="h-4 w-4 animate-spin" /> Loading live availability…</div>
                    ) : error ? (
                      <div className="space-y-2 rounded-xl bg-red-500/10 p-3 text-xs text-red-200">
                        <p>{error}</p>
                        <button type="button" onClick={() => void load()} className="font-bold underline cursor-pointer">Try again</button>
                      </div>
                    ) : (
                      <>
                        {timeBody}
                        {availableCount === 0 && (turf || generic) && (
                          <div className="rounded-xl bg-white/5 p-3 text-xs text-[#B5C7BF]">
                            Nothing free on this day.{" "}
                            {nextOpenDay && <button type="button" onClick={() => changeDate(nextOpenDay)} className="font-bold text-[#F5C724] underline cursor-pointer">Check the next day</button>}
                          </div>
                        )}
                      </>
                    )}
                  </Step>

                  {capacityMode && slotCount > 0 && (
                    <Step n={service === "turf" || (generic && generic.resources.length > 1) ? 4 : 3} title={`How many ${meta!.guests.toLowerCase()}?`} note={`up to ${maxGuests} for your slots`}>
                      <Stepper label={meta!.guests} value={guestValue} min={1} max={maxGuests} onChange={setGuests} />
                    </Step>
                  )}
                </>
              )}

              <a href={waHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B5C7BF] hover:text-[#F5C724]">
                <MessageCircle className="h-3.5 w-3.5" /> Need help? Chat with the club on WhatsApp
              </a>
            </>
          )}
        </div>

        {service && (
          <div className="space-y-3 border-t border-white/10 bg-[#0f1e26]/90 px-5 py-4">
            {service === "banquet" ? (
              <a href={waHref} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F5C724] py-3.5 text-sm font-bold text-[#081116] hover:bg-[#ffd644]">
                <MessageCircle className="h-4 w-4" /> Send enquiry on WhatsApp
              </a>
            ) : (
              <>
                {slotCount > 0 && (
                  <div className="flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold">{formatLongDate(dateIso)} · {slotCount} slot{slotCount > 1 ? "s" : ""}{totalMins ? ` · ${formatDurationText(totalMins)}` : ""}{capacityMode ? ` · ${guestValue} ${guestWord(meta!.guests, guestValue)}` : ""}</p>
                      <p className="truncate text-[#B5C7BF]">{summary}</p>
                    </div>
                    <p className="shrink-0 text-lg font-extrabold text-[#F5C724]">{inr(total)}</p>
                  </div>
                )}
                <button type="button" disabled={!draft} onClick={goPay} className="w-full rounded-full bg-[#F5C724] py-3.5 text-sm font-bold text-[#081116] transition hover:bg-[#ffd644] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer">
                  {draft ? `Continue to pay · ${inr(total)}` : missing || "Loading…"}
                </button>
                {draft && !user && <p className="text-center text-[11px] text-[#B5C7BF]">You&apos;ll log in or sign up on the next step — nothing is charged yet.</p>}
              </>
            )}
          </div>
        )}
      </div>

      <BookingCheckoutModal
        open={Boolean(checkoutDraft)}
        draft={checkoutDraft}
        onConfirmed={() => {
          setConfirmed(true);
          try {
            localStorage.removeItem(DRAFT_KEY);
          } catch {
            // nothing to clear
          }
        }}
        onClose={() => {
          setCheckoutDraft(null);
          if (confirmed) onClose();
          else void load();
        }}
      />
    </div>
  );
}
