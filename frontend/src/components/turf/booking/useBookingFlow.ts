"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CheckoutBookingDraft } from "@/components/booking/BookingCheckoutModal";
import { useAuth } from "@/components/auth/AuthContext";
import {
  CalendarDaySummary,
  DEFAULT_TURF_SPORTS,
  FixedSlotOption,
  FlexEndOption,
  FlexPriceBreakdown,
  FlexStartOption,
  SportId,
} from "../turfData";
import { API_BASE_URL as API_BASE } from "@/lib/api";
import { getIstTodayIso, addDaysIso, formatLongDate, format12hFromOffset, formatDurationText } from "./bookingFormat";
import type { WizardStage, AvailabilityPayload } from "./bookingTypes";

/** All state and handlers of the turf booking page. The step components only draw what it returns. */
export function useBookingFlow() {
  const { user: authUser, openAuthModal } = useAuth();

  const [lang, setLang] = useState<"en" | "ta">("en");
  const [stage, setStage] = useState<WizardStage>("sport");
  const [selectedSport, setSelectedSport] = useState<SportId | null>(null);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => getIstTodayIso());

  const [availability, setAvailability] = useState<AvailabilityPayload | null>(null);
  const [calendarMap, setCalendarMap] = useState<Record<string, CalendarDaySummary>>({});
  const [loadingAvail, setLoadingAvail] = useState<boolean>(true);
  const [availError, setAvailError] = useState<string | null>(null);

  // Quick date strip & calendar modal
  const [quickDateStartOffset, setQuickDateStartOffset] = useState<number>(0);
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const quickStripRef = useRef<HTMLDivElement>(null);

  // Fixed selection
  const [selectedFixedIds, setSelectedFixedIds] = useState<string[]>([]);

  // Flexible selection
  const [flexStartOffset, setFlexStartOffset] = useState<number | null>(null);
  const [flexEndOffset, setFlexEndOffset] = useState<number | null>(null);
  const [flexBreakdown, setFlexBreakdown] = useState<FlexPriceBreakdown | null>(null);
  const [activeSheetStart, setActiveSheetStart] = useState<FlexStartOption | null>(null);
  const [expandedFlexPeriods, setExpandedFlexPeriods] = useState<Record<string, boolean>>({
    Morning: false,
    Afternoon: false,
    Evening: true,
    "Late Night": false,
  });

  // Mobile sticky summary expand
  const [mobileSummaryExpanded, setMobileSummaryExpanded] = useState<boolean>(false);

  // Mascot subtle reaction
  const [mascotSignal, setMascotSignal] = useState(0);
  const [mascotReaction, setMascotReaction] = useState<"sport" | "timing" | "success" | "idle">("idle");

  // Review & Payment fields
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [teamName, setTeamName] = useState("");
  const [bookingNotes, setBookingNotes] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"RAZORPAY" | "PAY_AT_VENUE">("RAZORPAY");
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);
  const [checkoutDraft, setCheckoutDraft] = useState<CheckoutBookingDraft | null>(null);

  useEffect(() => {
    if (authUser) {
      if (!customerName) setCustomerName(authUser.full_name || "");
      if (!customerPhone) setCustomerPhone(authUser.whatsapp_phone || authUser.phone || "");
      if (!customerEmail && authUser.email) setCustomerEmail(authUser.email);
    }
  }, [authUser, customerName, customerPhone, customerEmail]);

  const fetchDayAvailability = useCallback(async (dateIso: string) => {
    setLoadingAvail(true);
    setAvailError(null);
    try {
      const res = await fetch(`${API_BASE}/api/turf/availability?date=${dateIso}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setAvailError(d.error || "Unable to load live turf availability.");
        return;
      }
      const data = (await res.json()) as AvailabilityPayload;
      setAvailability(data);
    } catch {
      setAvailError("Could not reach the Porunai booking server. Retry below.");
    } finally {
      setLoadingAvail(false);
    }
  }, []);

  const fetchCalendarRange = useCallback(async (startIso: string, endIso: string) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/turf/calendar?start=${startIso}&end=${endIso}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.days)) {
        setCalendarMap((prev) => {
          const next = { ...prev };
          for (const d of data.days as CalendarDaySummary[]) {
            next[d.date] = d;
          }
          return next;
        });
      }
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    void fetchDayAvailability(selectedDateIso);
  }, [selectedDateIso, fetchDayAvailability]);

  useEffect(() => {
    const today = getIstTodayIso();
    void fetchCalendarRange(today, addDaysIso(today, 35));
  }, [fetchCalendarRange]);

  const sportsList = useMemo(
    () => (availability?.sports?.length ? availability.sports : DEFAULT_TURF_SPORTS),
    [availability]
  );

  const activeSportObj = useMemo(
    () => sportsList.find((s) => s.slug === selectedSport) || null,
    [sportsList, selectedSport]
  );

  const cms = availability?.cms?.booking_ui || {};
  const t = (enKey: string, taKey: string, fallbackEn: string, fallbackTa?: string) => {
    if (lang === "ta") return cms[taKey] || fallbackTa || cms[enKey] || fallbackEn;
    return cms[enKey] || fallbackEn;
  };

  const todayIso = availability?.windowInfo?.todayIso || getIstTodayIso();
  const firstBookableDate = availability?.windowInfo?.firstBookableDate || todayIso;
  const lastBookableDate = availability?.windowInfo?.lastBookableDate || addDaysIso(todayIso, 29);
  const tonightOperatingDate = availability?.windowInfo?.tonightOperatingDate || null;

  // Generate rolling quick dates within permitted window
  const allWindowDates = useMemo(() => {
    const list: string[] = [];
    let cur = firstBookableDate;
    let guard = 0;
    while (cur <= lastBookableDate && guard < 95) {
      guard++;
      list.push(cur);
      cur = addDaysIso(cur, 1);
    }
    return list;
  }, [firstBookableDate, lastBookableDate]);

  const visibleQuickDates = useMemo(() => {
    return allWindowDates.slice(quickDateStartOffset, quickDateStartOffset + 7);
  }, [allWindowDates, quickDateStartOffset]);

  const handleSelectDate = useCallback(
    (dateIso: string) => {
      setSelectedDateIso(dateIso);
      setSelectedFixedIds([]);
      setFlexStartOffset(null);
      setFlexEndOffset(null);
      setFlexBreakdown(null);
      setConfirmedRef(null);

      // Keep quick strip scrolled to include dateIso
      const idx = allWindowDates.indexOf(dateIso);
      if (idx >= 0) {
        if (idx < quickDateStartOffset || idx >= quickDateStartOffset + 7) {
          setQuickDateStartOffset(Math.max(0, Math.min(allWindowDates.length - 7, idx)));
        }
      }
    },
    [allWindowDates, quickDateStartOffset]
  );

  // Clear invalid fixed/flex selections if availability refreshes and slot became unavailable
  useEffect(() => {
    if (!availability) return;
    if (availability.rules.bookingMode === "FIXED") {
      setSelectedFixedIds((prev) =>
        prev.filter((id) =>
          availability.fixedSlots.some((s) => s.id === id && s.status === "AVAILABLE")
        )
      );
    } else if (flexStartOffset != null && flexEndOffset != null) {
      const startOpt = availability.flexStarts.find(
        (f) => f.startOffset === flexStartOffset && f.status === "AVAILABLE"
      );
      const endOpt = startOpt?.endOptions.find((e) => e.endOffset === flexEndOffset);
      if (!startOpt || !endOpt) {
        setFlexStartOffset(null);
        setFlexEndOffset(null);
        setFlexBreakdown(null);
      } else {
        setFlexBreakdown(endOpt.breakdown);
      }
    }
  }, [availability, flexStartOffset, flexEndOffset]);

  const selectedFixedSlots = useMemo(() => {
    if (!availability) return [];
    return availability.fixedSlots.filter(
      (s) => selectedFixedIds.includes(s.id) && s.status === "AVAILABLE"
    );
  }, [availability, selectedFixedIds]);

  const bookingMode = availability?.rules?.bookingMode || "FIXED";

  // Unified Selected Timing Summary values
  const selectionSummary = useMemo(() => {
    if (bookingMode === "FIXED") {
      if (selectedFixedSlots.length === 0) {
        return {
          hasTiming: false,
          startLabel: "—",
          endLabel: "—",
          durationLabel: "—",
          basePaise: 0,
          extMins: 0,
          extPaise: 0,
          subtotalInr: 0,
          nextDayNote: null as string | null,
          slotRangeLabel: "",
        };
      }
      const sorted = [...selectedFixedSlots].sort((a, b) => a.startOffset - b.startOffset);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const totalDur = sorted.reduce((sum, s) => sum + s.durationMins, 0);
      const subtotalPaise = sorted.reduce((sum, s) => sum + s.pricePaise, 0);
      return {
        hasTiming: true,
        startLabel: first.startLabel,
        endLabel: last.endLabel,
        durationLabel: formatDurationText(totalDur),
        basePaise: subtotalPaise,
        extMins: 0,
        extPaise: 0,
        subtotalInr: Math.round(subtotalPaise / 100),
        nextDayNote: last.nextDayNote || first.nextDayNote,
        slotRangeLabel: sorted.map((s) => `${s.startLabel} – ${s.endLabel}`).join(", "),
      };
    }

    if (flexStartOffset == null || flexEndOffset == null || !flexBreakdown) {
      return {
        hasTiming: false,
        startLabel: "—",
        endLabel: "—",
        durationLabel: "—",
        basePaise: 0,
        extMins: 0,
        extPaise: 0,
        subtotalInr: 0,
        nextDayNote: null as string | null,
        slotRangeLabel: "",
      };
    }

    const sLabel = format12hFromOffset(flexStartOffset);
    const eLabel = format12hFromOffset(flexEndOffset);
    const dur = flexEndOffset - flexStartOffset;
    const nextDayNote =
      flexStartOffset >= 1440
        ? `${formatLongDate(addDaysIso(selectedDateIso, 1)).split(",")[0]} • Next day`
        : flexEndOffset > 1440
        ? `Ends ${formatLongDate(addDaysIso(selectedDateIso, 1)).split(",")[0]}`
        : null;

    return {
      hasTiming: true,
      startLabel: sLabel,
      endLabel: eLabel,
      durationLabel: formatDurationText(dur),
      basePaise: flexBreakdown.basePaise,
      extMins: flexBreakdown.extensionMins,
      extPaise: flexBreakdown.totalExtensionPaise,
      subtotalInr: flexBreakdown.totalInr,
      nextDayNote,
      slotRangeLabel: `${sLabel} – ${eLabel}`,
    };
  }, [bookingMode, selectedFixedSlots, flexStartOffset, flexEndOffset, flexBreakdown, selectedDateIso]);

  const discountInr = appliedCoupon?.discount || 0;
  const gstMode = availability?.gstConfig?.gst_mode || "INCLUSIVE";
  const gstPct = Number(availability?.gstConfig?.gst_percentage ?? 18);
  const discountedSubtotalInr = Math.max(0, selectionSummary.subtotalInr - discountInr);
  const exclusiveGstInr =
    gstMode === "EXCLUSIVE" ? Math.round((discountedSubtotalInr * gstPct) / 100) : 0;
  const grandTotalInr = discountedSubtotalInr + exclusiveGstInr;

  const handleChooseSport = (slug: SportId) => {
    setSelectedSport(slug);
    setConfirmedRef(null);
    setMascotReaction("sport");
    setMascotSignal((n) => n + 1);
    setStage("datetime");
  };

  const handleToggleFixedSlot = (slot: FixedSlotOption) => {
    if (slot.status !== "AVAILABLE") return;
    setConfirmedRef(null);
    setMascotReaction("timing");
    setMascotSignal((n) => n + 1);

    if (availability?.rules?.fixedMultiSelect) {
      setSelectedFixedIds((prev) =>
        prev.includes(slot.id) ? prev.filter((id) => id !== slot.id) : [...prev, slot.id]
      );
    } else {
      setSelectedFixedIds([slot.id]);
    }
  };

  const handleFlexibleTimelineChange = (sOff: number, eOff: number) => {
    if (!availability) return;
    const startOpt = availability.flexStarts.find(
      (f) => f.startOffset === sOff && f.status === "AVAILABLE"
    );
    const endOpt = startOpt?.endOptions.find((e) => e.endOffset === eOff);
    if (startOpt && endOpt) {
      setFlexStartOffset(sOff);
      setFlexEndOffset(eOff);
      setFlexBreakdown(endOpt.breakdown);
      setMascotReaction("timing");
      setMascotSignal((n) => n + 1);
    }
  };

  const handleConfirmEndSheet = (startOpt: FlexStartOption, endOpt: FlexEndOption) => {
    setFlexStartOffset(startOpt.startOffset);
    setFlexEndOffset(endOpt.endOffset);
    setFlexBreakdown(endOpt.breakdown);
    setActiveSheetStart(null);
    setConfirmedRef(null);
    setMascotReaction("timing");
    setMascotSignal((n) => n + 1);
  };

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon(null);
      setCouponMsg(null);
      return;
    }
    setCouponMsg("Validating...");
    try {
      const res = await fetch(`${API_BASE}/api/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          service_slug: "turf",
          subtotal: selectionSummary.subtotalInr,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponMsg(data.error || "Invalid coupon code.");
        return;
      }
      setAppliedCoupon({ code: data.coupon.code, discount: Number(data.discount_amount || 0) });
      setCouponMsg(`Saved ₹${data.discount_amount} with ${data.coupon.code}`);
    } catch {
      setCouponMsg("Could not validate coupon right now.");
    }
  };

  const handleProceedToCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSport || !activeSportObj) {
      setFormError("Please select a sport first.");
      setStage("sport");
      return;
    }
    if (!selectionSummary.hasTiming) {
      setFormError("Please choose an available timing on the calendar.");
      setStage("datetime");
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setFormError("Please enter your full name and mobile number.");
      return;
    }
    if (!termsAccepted) {
      setFormError("Please accept the club terms & conditions to continue.");
      return;
    }
    setFormError(null);

    const resourceId = availability?.resourceId || "";
    const slotsPayload =
      bookingMode === "FIXED"
        ? selectedFixedSlots.map((s) => ({
            resource_id: resourceId,
            booking_date: selectedDateIso,
            start_time: s.startTime,
            end_time: s.endTime,
            start_offset: s.startOffset,
            end_offset: s.endOffset,
            duration_mins: s.durationMins,
            guest_count: 1,
          }))
        : [
            {
              resource_id: resourceId,
              booking_date: selectedDateIso,
              start_time: format12hFromOffset(flexStartOffset!),
              end_time: format12hFromOffset(flexEndOffset!),
              start_offset: flexStartOffset!,
              end_offset: flexEndOffset!,
              duration_mins: flexEndOffset! - flexStartOffset!,
              guest_count: 1,
            },
          ];

    const draft: CheckoutBookingDraft = {
      serviceSlug: "turf",
      sportSlug: selectedSport,
      teamName: teamName.trim() || undefined,
      bookingNotes: bookingNotes.trim() || undefined,
      title: `${activeSportObj.name_en} · Porunai Turf`,
      subtitle: `${selectionSummary.durationLabel} · ${bookingMode === "FIXED" ? "Fixed Session" : "Flexible Session"}`,
      dateLabel: formatLongDate(selectedDateIso),
      slotLabel: selectionSummary.slotRangeLabel,
      durationLabel: selectionSummary.durationLabel,
      guestCount: 1,
      totalAmount: grandTotalInr,
      paymentMethod,
      couponCode: appliedCoupon?.code,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim() || undefined,
      bookingDate: selectedDateIso,
      resourceId,
      holdDurationMins: availability?.config?.hold_duration_mins || 10,
      slots: slotsPayload,
    };

    if (!authUser) {
      openAuthModal({
        ctaLabel: "Continue to Payment",
        onSuccess: () => setCheckoutDraft(draft),
      });
      return;
    }
    setCheckoutDraft(draft);
  };

  // Group fixed slots by period
  const groupedFixedSlots = useMemo(() => {
    const groups: Record<"Morning" | "Afternoon" | "Evening" | "Late Night", FixedSlotOption[]> = {
      Morning: [],
      Afternoon: [],
      Evening: [],
      "Late Night": [],
    };
    for (const s of availability?.fixedSlots || []) {
      groups[s.period].push(s);
    }
    return groups;
  }, [availability]);

  // Group flexible start times by period
  const groupedFlexStarts = useMemo(() => {
    const groups: Record<"Morning" | "Afternoon" | "Evening" | "Late Night", FlexStartOption[]> = {
      Morning: [],
      Afternoon: [],
      Evening: [],
      "Late Night": [],
    };
    for (const f of availability?.flexStarts || []) {
      groups[f.period].push(f);
    }
    return groups;
  }, [availability]);

  const stages: Array<{ id: WizardStage; label: string }> = [
    { id: "sport", label: t("sportStageTitleEn", "sportStageTitleTa", "Sport", "விளையாட்டு") },
    { id: "datetime", label: t("dateTimeStageTitleEn", "dateTimeStageTitleTa", "Date & Time", "தேதி & நேரம்") },
    { id: "review", label: t("reviewStageTitleEn", "reviewStageTitleTa", "Review & Payment", "சரிபார்ப்பு & கட்டணம்") },
  ];
  const stageIdx = stages.findIndex((s) => s.id === stage);

  const startingPriceDisplay = availability?.summary?.startingPriceInr ?? 800;

  return {
    authUser, openAuthModal, lang, setLang, stage, setStage,
    selectedSport, setSelectedSport, selectedDateIso, setSelectedDateIso, availability, setAvailability,
    calendarMap, setCalendarMap, loadingAvail, setLoadingAvail, availError, setAvailError,
    quickDateStartOffset, setQuickDateStartOffset, calendarOpen, setCalendarOpen, quickStripRef, selectedFixedIds,
    setSelectedFixedIds, flexStartOffset, setFlexStartOffset, flexEndOffset, setFlexEndOffset, flexBreakdown,
    setFlexBreakdown, activeSheetStart, setActiveSheetStart, expandedFlexPeriods, setExpandedFlexPeriods, mobileSummaryExpanded,
    setMobileSummaryExpanded, mascotSignal, setMascotSignal, mascotReaction, setMascotReaction, customerName,
    setCustomerName, customerPhone, setCustomerPhone, customerEmail, setCustomerEmail, teamName,
    setTeamName, bookingNotes, setBookingNotes, termsAccepted, setTermsAccepted, couponInput,
    setCouponInput, appliedCoupon, setAppliedCoupon, couponMsg, setCouponMsg, paymentMethod,
    setPaymentMethod, formError, setFormError, confirmedRef, setConfirmedRef, checkoutDraft,
    setCheckoutDraft, fetchDayAvailability, fetchCalendarRange, sportsList, activeSportObj, cms,
    t, todayIso, firstBookableDate, lastBookableDate, tonightOperatingDate, allWindowDates,
    visibleQuickDates, handleSelectDate, selectedFixedSlots, bookingMode, selectionSummary, discountInr,
    gstMode, gstPct, discountedSubtotalInr, exclusiveGstInr, grandTotalInr, handleChooseSport,
    handleToggleFixedSlot, handleFlexibleTimelineChange, handleConfirmEndSheet, handleApplyCoupon, handleProceedToCheckout, groupedFixedSlots,
    groupedFlexStarts, stages, stageIdx, startingPriceDisplay,
  };
}

export type BookingFlow = ReturnType<typeof useBookingFlow>;
