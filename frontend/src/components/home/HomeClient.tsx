"use client";

import React, { useEffect, useState } from "react";
import HeroSection from "@/components/home/HeroSection";
import ServicesSection from "@/components/home/ServicesSection";
import ReelsGridSection from "@/components/home/ReelsGridSection";
import MembershipSection from "@/components/home/MembershipSection";
import FounderSection from "@/components/home/FounderSection";
import TestimonialsSection from "@/components/home/TestimonialsSection";
import { GlobalHomeCmsBundle } from "@/types/homeCms";
import { API_BASE_URL as API_BASE } from "@/lib/api";

/**
 * Fallback used only when the server could not load the home content (for example while the
 * API was unreachable during a build). It loads the same content in the browser, so the page
 * can never stay stuck on the loading skeleton.
 */
export default function HomeClient() {
  const [bundle, setBundle] = useState<GlobalHomeCmsBundle>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/cms/global`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.sections) setBundle(data.sections as GlobalHomeCmsBundle);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <HeroSection data={bundle.hero} loading={loading} />
      <ServicesSection data={bundle.services} loading={loading} />
      <ReelsGridSection data={bundle.reels_grid} loading={loading} />
      <MembershipSection data={bundle.membership_section} loading={loading} />
      <FounderSection data={bundle.founder_section} loading={loading} />
      <TestimonialsSection />
    </>
  );
}
