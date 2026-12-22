"use client";

import { useState } from "react";
import { Check, MessageCircle, Sparkles } from "lucide-react";
import { clubWhatsAppHref } from "@/lib/clubContact";

export interface PassesHeroData {
  eyebrow: string;
  tamilTag: string;
  title: string;
  subtitle: string;
}

interface PassPrice {
  id: string;
  name: string;
  monthly: number;
  desc: string;
}

export interface PassesPricing {
  tiers: (PassPrice & { badge: string; highlight?: boolean; features: string[] })[];
  servicePasses: PassPrice[];
  bundleFacilities: { id: string; label: string; price: number }[];
  annualDiscount: number;
  bundleDiscountTwo: number;
  bundleDiscountThree: number;
  defaultBundle: string[];
}

export default function PassesExperience({ hero, pricing }: { hero: PassesHeroData; pricing: PassesPricing }) {
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");
  const [tab, setTab] = useState<"tiers" | "service" | "bundle">("tiers");
  const [selectedBundle, setSelectedBundle] = useState(pricing.defaultBundle);
  const calcPrice = (monthly: number) => {
    if (billing === "monthly") return monthly;
    return Math.round(monthly * (100 - pricing.annualDiscount) / 100);
  };

  const bundleItems = pricing.bundleFacilities.filter((item) => selectedBundle.includes(item.id));
  const bundleSubtotal = bundleItems.reduce((sum, item) => sum + calcPrice(item.price), 0);
  const bundleDiscountRate = bundleItems.length >= 3 ? pricing.bundleDiscountThree : bundleItems.length === 2 ? pricing.bundleDiscountTwo : 0;
  const bundleDiscount = Math.round(bundleSubtotal * bundleDiscountRate / 100);

  const toggleBundleItem = (id: string) => {
    setSelectedBundle((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const enquireAbout = (pass: string) =>
    clubWhatsAppHref(`Hi Porunai Club, I’d like to enquire about the ${pass} with ${billing} billing. Could you confirm availability and the current price?`);

  const bundleEnquiryHref = clubWhatsAppHref(
    `Hi Porunai Club, I’d like to enquire about a custom pass with ${billing} billing for ${bundleItems.map((item) => item.label).join(", ")}. Could you confirm availability and the current price?`
  );

  return (
    <div className="porunai-bg-shine">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#F5C724]/15 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center space-y-5">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F4F6F5] max-w-4xl mx-auto leading-[1.1]">
            {hero.title}
          </h1>
          <p className="text-base sm:text-lg text-[#B5C7BF] max-w-2xl mx-auto">
            {hero.subtitle}
          </p>

          {/* Monthly vs Annual Switcher */}
          <div className="pt-2 flex justify-center">
            <div className="inline-flex items-center rounded-full border border-[#F5C724]/30 bg-[#081116] p-1">
              <button
                type="button"
                onClick={() => setBilling("monthly")}
                className={`rounded-full px-5 py-2 text-xs font-bold transition cursor-pointer ${
                  billing === "monthly"
                    ? "bg-[#F5C724] text-[#081116]"
                    : "text-[#B5C7BF] hover:text-white"
                }`}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                onClick={() => setBilling("annual")}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition cursor-pointer ${
                  billing === "annual"
                    ? "bg-[#F5C724] text-[#081116]"
                    : "text-[#B5C7BF] hover:text-white"
                }`}
              >
                <span>Annual Billing</span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
                  Save {pricing.annualDiscount}%
                </span>
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="pt-2 flex flex-wrap justify-center gap-2">
            {[
              { id: "tiers", label: "All-Inclusive Club Tiers" },
              { id: "service", label: "Service-Specific Passes" },
              { id: "bundle", label: "Build Custom Bundle" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`rounded-full border px-5 py-2 text-xs font-semibold transition cursor-pointer ${
                  tab === t.id
                    ? "border-[#F5C724] bg-[#17362A] text-[#F5C724]"
                    : "border-white/15 bg-[#0f1e26]/70 text-[#B5C7BF] hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Tab Content */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {tab === "tiers" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {pricing.tiers.map((tier) => (
                <div
                  key={tier.id}
                  className={`porunai-card-shine rounded-3xl p-6 flex flex-col justify-between ${
                    tier.highlight ? "ring-2 ring-[#F5C724]" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#F5C724]">
                        {tier.badge}
                      </span>
                    </div>
                    <h3 className="mt-2 text-xl font-bold text-[#F4F6F5]">
                      {tier.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#B5C7BF]">{tier.desc}</p>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-[#F5C724]">
                        ₹{calcPrice(tier.monthly).toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-[#B5C7BF]">/ month</span>
                    </div>

                    <ul className="mt-5 space-y-2.5 text-xs text-[#F4F6F5]/90">
                      {tier.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={enquireAbout(tier.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Enquire about ${tier.name} on WhatsApp`}
                    className={`mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-3 py-2.5 text-center text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C724] ${
                      tier.highlight
                        ? "bg-[#F5C724] hover:bg-[#ffd644] text-[#081116]"
                        : "border border-[#F5C724]/40 bg-[#081116] hover:bg-[#17362A] text-[#F5C724]"
                    }`}
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enquire on WhatsApp
                  </a>
                </div>
              ))}
            </div>
          )}

          {tab === "service" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {pricing.servicePasses.map((sp) => (
                <div
                  key={sp.id}
                  className="porunai-card-shine rounded-3xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      Service Pass
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-[#F4F6F5]">
                      {sp.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#B5C7BF] leading-relaxed">
                      {sp.desc}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-white/10 space-y-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-extrabold text-[#F5C724]">
                        ₹{calcPrice(sp.monthly).toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-[#B5C7BF]">/ month</span>
                    </div>
                    <a
                      href={enquireAbout(sp.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Enquire about ${sp.name} on WhatsApp`}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#F5C724] px-3 py-2.5 text-center text-xs font-bold text-[#081116] transition-colors hover:bg-[#ffd644] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C724]"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enquire on WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "bundle" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-3 rounded-3xl border border-[#F5C724]/25 bg-[#081116]/85 p-6">
                <h3 className="text-lg font-bold text-[#F4F6F5]">
                  Select Facilities for Your Custom Bundle
                </h3>
                <p className="text-xs text-[#B5C7BF] pb-2">
                  Pick 2 facilities for {pricing.bundleDiscountTwo}% off, or 3+ facilities for {pricing.bundleDiscountThree}% bundle
                  savings.
                </p>
                {pricing.bundleFacilities.map((item) => {
                  const checked = selectedBundle.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleBundleItem(item.id)}
                      className={`w-full flex items-center justify-between rounded-2xl border p-4 text-left transition cursor-pointer ${
                        checked
                          ? "border-[#F5C724] bg-[#17362A]/80"
                          : "border-white/10 bg-[#0f1e26]/70 hover:border-[#F5C724]/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                            checked
                              ? "border-[#F5C724] bg-[#F5C724] text-[#081116]"
                              : "border-white/30"
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </div>
                        <span className="text-sm font-semibold text-[#F4F6F5]">
                          {item.label}
                        </span>
                      </div>
                      <span className="text-sm font-bold text-[#F5C724]">
                        ₹{calcPrice(item.price).toLocaleString("en-IN")}/mo
                      </span>
                    </button>
                  );
                })}
              </div>

              <aside className="lg:col-span-5 rounded-3xl border border-[#F5C724]/30 bg-gradient-to-b from-[#17362A]/90 to-[#081116]/95 p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-[#F5C724]">
                      Bespoke Pass Quote
                    </span>
                    <h3 className="text-lg font-bold text-[#F4F6F5]">
                      {selectedBundle.length} Facilities Selected
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                    <Sparkles className="h-3 w-3" />
                    ₹0.00 Fee
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-[#B5C7BF]">
                    <span>Subtotal</span>
                    <span>₹{bundleSubtotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>Bundle Discount ({bundleDiscountRate}%)</span>
                    <span>-₹{bundleDiscount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>Direct Convenience Fee</span>
                    <span>₹0.00</span>
                  </div>
                  <div className="border-t border-white/10 pt-3 flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-[#F4F6F5]">
                      Monthly Quote
                    </span>
                    <span className="text-2xl font-extrabold text-[#F5C724]">
                      ₹{(bundleSubtotal - bundleDiscount).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                {bundleItems.length ? (
                  <a
                    href={bundleEnquiryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#F5C724] px-4 py-3 text-center text-sm font-bold text-[#081116] transition-colors hover:bg-[#ffd644] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C724]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enquire about this bundle
                  </a>
                ) : (
                  <p className="text-sm text-[#B5C7BF]">Select a facility to enquire about a bundle.</p>
                )}
              </aside>
            </div>
          )}
        </div>
      </section>

      {/* Comparison Matrix */}
      <section className="border-t border-white/10 py-12 sm:py-16 bg-[#081116]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-[#F4F6F5] mb-6">
            Tier Comparison Matrix
          </h2>
          <div className="overflow-x-auto rounded-3xl border border-white/10 bg-[#0f1e26]/70">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[#F5C724] uppercase tracking-wider">
                <tr>
                  <th className="p-4">Privilege</th>
                  <th className="p-4">Silver</th>
                  <th className="p-4">Gold</th>
                  <th className="p-4">Platinum</th>
                  <th className="p-4">Quad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-[#F4F6F5]/90">
                <tr>
                  <td className="p-4 font-semibold">Saltwater Pool</td>
                  <td className="p-4">12 / mo</td>
                  <td className="p-4 text-emerald-300 font-semibold">Unlimited</td>
                  <td className="p-4 text-emerald-300 font-semibold">Unlimited + Coach</td>
                  <td className="p-4 text-emerald-300 font-semibold">Unlimited (4x)</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold">Co-Work Lounge</td>
                  <td className="p-4">6 days / mo</td>
                  <td className="p-4 text-emerald-300 font-semibold">Unlimited</td>
                  <td className="p-4 text-emerald-300 font-semibold">Dedicated Desk</td>
                  <td className="p-4 text-emerald-300 font-semibold">Unlimited (4x)</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold">Club Cafe & Banquet</td>
                  <td className="p-4">5% Off</td>
                  <td className="p-4">15% Off</td>
                  <td className="p-4">25% Off + Priority</td>
                  <td className="p-4">20% Off</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="digital-pass" className="border-t border-white/10 px-5 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-5">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-[#F4F6F5]">Questions about memberships?</h2>
            <p className="mt-2 text-sm text-[#D5E1DA]">Ask the club about availability, what’s included and how to join.</p>
          </div>
          <a
            href={clubWhatsAppHref("Hi Porunai Club, I’d like to learn more about club memberships.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#F5C724]/55 px-5 py-2.5 text-sm font-bold text-[#F5C724] hover:bg-[#17362A] focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" /> Ask about memberships
          </a>
        </div>
      </section>
    </div>
  );
}
