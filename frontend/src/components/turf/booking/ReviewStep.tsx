"use client";

import {
  CheckCircle2,
  Tag,
} from "lucide-react";
import type { BookingFlow } from "./useBookingFlow";

export default function ReviewStep({ c }: { c: BookingFlow }) {
  const {
    availability,
    flexBreakdown,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    customerEmail,
    setCustomerEmail,
    teamName,
    setTeamName,
    bookingNotes,
    setBookingNotes,
    termsAccepted,
    setTermsAccepted,
    couponInput,
    setCouponInput,
    appliedCoupon,
    couponMsg,
    paymentMethod,
    setPaymentMethod,
    formError,
    confirmedRef,
    t,
    bookingMode,
    grandTotalInr,
    handleApplyCoupon,
    handleProceedToCheckout,
  } = c;
  return (
    <form onSubmit={handleProceedToCheckout} className="space-y-5">
      <div>
        <h3 className="text-xl sm:text-2xl font-black text-white">
          {t("reviewStageTitleEn", "reviewStageTitleTa", "Review & Player Details", "சரிபார்ப்பு & கட்டணம்")}
        </h3>
        <p className="mt-1 text-xs text-[#ADC6BC]">
          {t(
            "instructionsEn",
            "instructionsTa",
            "Arrive 10 minutes before kick-off. Non-marking turf shoes or studs recommended.",
            "ஆட்டத்திற்கு 10 நிமிடங்கள் முன்பாக வரவும்."
          )}
        </p>
      </div>

      {/* Full Breakdown Card (especially helpful for Flexible mixed Day/Night) */}
      {bookingMode === "FLEXIBLE" && flexBreakdown && (
        <div className="rounded-2xl border border-[#FED93C]/25 bg-[#0B1F19]/85 p-4 space-y-2 text-xs">
          <div className="font-bold uppercase tracking-wider text-[#FED93C]">
            Session Pricing Breakdown
          </div>
          <div className="flex justify-between text-white">
            <span>
              Base Session ({flexBreakdown.baseDurationMins} mins ·{" "}
              {flexBreakdown.baseRateType === "NIGHT" ? "Night" : "Day"})
            </span>
            <span className="font-bold tabular-nums">
              ₹{flexBreakdown.baseInr.toLocaleString("en-IN")}
            </span>
          </div>
          {flexBreakdown.dayExtensionCount > 0 && (
            <div className="flex justify-between text-[#ADC6BC]">
              <span>
                Daytime Extensions ({flexBreakdown.dayExtensionCount} ×{" "}
                {availability?.rules?.flexExtensionIntervalMins || 15} mins)
              </span>
              <span className="font-semibold text-white tabular-nums">
                ₹{Math.round(flexBreakdown.dayExtensionPaise / 100).toLocaleString("en-IN")}
              </span>
            </div>
          )}
          {flexBreakdown.nightExtensionCount > 0 && (
            <div className="flex justify-between text-[#ADC6BC]">
              <span>
                Nighttime Extensions ({flexBreakdown.nightExtensionCount} ×{" "}
                {availability?.rules?.flexExtensionIntervalMins || 15} mins)
              </span>
              <span className="font-semibold text-[#FED93C] tabular-nums">
                ₹{Math.round(flexBreakdown.nightExtensionPaise / 100).toLocaleString("en-IN")}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
        <div>
          <label htmlFor="turf-cust-name" className="block font-bold text-[#ADC6BC] mb-1">
            Full Name *
          </label>
          <input
            id="turf-cust-name"
            required
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g. Arjun Krishnan"
            className="w-full rounded-xl border border-white/15 bg-[#0B1F19] px-3.5 py-2.5 text-sm text-white focus:border-[#FED93C] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="turf-cust-phone" className="block font-bold text-[#ADC6BC] mb-1">
            Mobile Number *
          </label>
          <input
            id="turf-cust-phone"
            required
            type="tel"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full rounded-xl border border-white/15 bg-[#0B1F19] px-3.5 py-2.5 text-sm text-white focus:border-[#FED93C] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="turf-cust-email" className="block font-bold text-[#ADC6BC] mb-1">
            Email Address
          </label>
          <input
            id="turf-cust-email"
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="captain@porunaiclub.in"
            className="w-full rounded-xl border border-white/15 bg-[#0B1F19] px-3.5 py-2.5 text-sm text-white focus:border-[#FED93C] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="turf-team-name" className="block font-bold text-[#ADC6BC] mb-1">
            Team / Squad Name (Optional)
          </label>
          <input
            id="turf-team-name"
            type="text"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            placeholder="e.g. Nellai Strikers"
            className="w-full rounded-xl border border-white/15 bg-[#0B1F19] px-3.5 py-2.5 text-sm text-white focus:border-[#FED93C] focus:outline-none"
          />
        </div>
      </div>

      <div className="text-xs">
        <label htmlFor="turf-booking-notes" className="block font-bold text-[#ADC6BC] mb-1">
          Booking Notes (Optional)
        </label>
        <input
          id="turf-booking-notes"
          type="text"
          value={bookingNotes}
          onChange={(e) => setBookingNotes(e.target.value)}
          placeholder="Match ball request, bib colors, or warm-up notes"
          className="w-full rounded-xl border border-white/15 bg-[#0B1F19] px-3.5 py-2.5 text-sm text-white focus:border-[#FED93C] focus:outline-none"
        />
      </div>

      {/* Coupon + Payment Method */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
        {availability?.config?.coupons_enabled !== false && (
          <div className="space-y-1.5">
            <label htmlFor="turf-coupon-input" className="block font-bold text-[#ADC6BC]">
              Promo / Coupon Code
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="h-3.5 w-3.5 text-[#FED93C] absolute left-3 top-3" />
                <input
                  id="turf-coupon-input"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="PORUNAI10"
                  className="w-full rounded-xl border border-white/15 bg-[#0B1F19] pl-8 pr-3 py-2 text-xs text-white focus:border-[#FED93C] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleApplyCoupon()}
                className="rounded-xl border border-[#FED93C]/45 bg-[#0B1F19] px-3.5 py-2 font-bold text-[#FED93C] hover:bg-[#1a3a31] cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponMsg && (
              <p className={appliedCoupon ? "text-emerald-300" : "text-amber-300"}>
                {couponMsg}
              </p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <span className="block font-bold text-[#ADC6BC]">Payment Method</span>
          <div className="flex gap-2">
            {availability?.config?.online_payment_enabled !== false && (
              <button
                type="button"
                onClick={() => setPaymentMethod("RAZORPAY")}
                className={`flex-1 rounded-xl border py-2.5 px-3 font-bold cursor-pointer transition ${
                  paymentMethod === "RAZORPAY"
                    ? "border-[#FED93C] bg-[#FED93C]/15 text-[#FED93C]"
                    : "border-white/15 bg-[#0B1F19] text-[#ADC6BC]"
                }`}
              >
                Online (UPI / Card)
              </button>
            )}
            {availability?.config?.pay_at_venue_enabled && (
              <button
                type="button"
                onClick={() => setPaymentMethod("PAY_AT_VENUE")}
                className={`flex-1 rounded-xl border py-2.5 px-3 font-bold cursor-pointer transition ${
                  paymentMethod === "PAY_AT_VENUE"
                    ? "border-[#FED93C] bg-[#FED93C]/15 text-[#FED93C]"
                    : "border-white/15 bg-[#0B1F19] text-[#ADC6BC]"
                }`}
              >
                Pay at Venue
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Terms */}
      <label className="flex items-start gap-2.5 text-xs text-[#ADC6BC] cursor-pointer">
        <input
          type="checkbox"
          checked={termsAccepted}
          onChange={(e) => setTermsAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#FED93C] rounded cursor-pointer"
        />
        <span>
          {t(
            "termsEn",
            "termsTa",
            "I accept the Porunai Club turf rules & cancellation policy.",
            "பொருநை டர்ஃப் விதிமுறைகள் மற்றும் ரத்து கொள்கையை ஏற்கிறேன்."
          )}
        </span>
      </label>

      {formError && (
        <p role="alert" className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs font-semibold text-rose-200">
          {formError}
        </p>
      )}

      {confirmedRef && (
        <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
          <span>
            Confirmed! Reference <strong className="font-mono text-white">{confirmedRef}</strong>. View your QR pass anytime in My Bookings.
          </span>
        </div>
      )}

      <button
        type="submit"
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#FED93C] px-7 py-3.5 text-xs sm:text-sm font-black uppercase tracking-wider text-[#142D27] shadow-[0_14px_28px_-8px_rgba(254,217,60,0.45)] hover:brightness-105 active:scale-[0.98] transition cursor-pointer"
      >
        <CheckCircle2 className="h-4 w-4" />
        <span>
          {t("confirmBtnEn", "confirmBtnTa", "Confirm & Pay", "உறுதி செய்து பணம் செலுத்தவும்")} · ₹
          {grandTotalInr.toLocaleString("en-IN")}
        </span>
      </button>
    </form>
  );
}
