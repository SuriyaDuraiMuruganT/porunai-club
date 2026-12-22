"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  IndianRupee,
  Menu,
  Trophy,
  Users,
  Waves,
} from "lucide-react";
import AdminSidebar, { POOL_SUBTABS, TURF_SUBTABS } from "./AdminSidebar";
import CmsStudioPanel from "./CmsStudioPanel";
import FinanceGstPanel from "./FinanceGstPanel";
import StaffRbacPanel from "./StaffRbacPanel";
import TurfCmsStudio from "./TurfCmsStudio";
import TurfManagementStudio, { TurfAdminSection } from "./TurfManagementStudio";
import CoworkingCmsStudio from "./CoworkingCmsStudio";
import BanquetCmsStudio from "./BanquetCmsStudio";
import PoolCmsStudio from "./PoolCmsStudio";
import PoolSlotsAcademyPanel from "./PoolSlotsAcademyPanel";
import PoolFinancePricingPanel from "./PoolFinancePricingPanel";
import PoolCustomersWaQrPanel from "./PoolCustomersWaQrPanel";
import IntegrationsMembersPanel from "./IntegrationsMembersPanel";
import HomePageSettingsPanel from "./HomePageSettingsPanel";
import UnifiedDeskPanel from "./UnifiedDeskPanel";
import TvDisplayAdminPanel from "./TvDisplayAdminPanel";
import { useToast } from "@/components/ui/ToastContext";
import { API_BASE_URL, apiFetch } from "@/lib/api";
import {
  AdminModuleId,
  CmsSectionItem,
  INITIAL_CMS_SECTIONS,
  StaffUser,
} from "./AdminTypes";


const QUICK_ACTIONS: {
  id: AdminModuleId;
  title: string;
  desc: string;
  perm: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "desk", title: "Front desk", desc: "Walk-ins and gate check-in", perm: "overview", icon: CalendarClock },
  { id: "turf-manual", title: "New turf booking", desc: "Book a slot for a customer", perm: "turf", icon: Trophy },
  { id: "turf-bookings", title: "Turf bookings", desc: "See, change or cancel bookings", perm: "turf", icon: Trophy },
  { id: "pool-slots", title: "Swimming pool", desc: "Slots, lanes and swimmers", perm: "pool", icon: Waves },
  { id: "home-settings", title: "Edit the home page", desc: "Change what visitors see first", perm: "cms", icon: FileText },
  { id: "finance", title: "Money & GST", desc: "Ledger and tax reports", perm: "finance", icon: IndianRupee },
  { id: "staff", title: "Staff & access", desc: "Add staff, set what they can open", perm: "staff", icon: Users },
];

const FACILITY_NAMES: Record<string, string> = {
  turf: "Turf",
  pool: "Swimming pool",
  cowork: "Co-work",
  banquet: "Banquet",
  cafe: "Cafe",
  passes: "Club passes",
};

const PAGE_TITLES: Partial<Record<AdminModuleId, string>> = {
  overview: "Home",
  desk: "Front desk",
  activity: "Recent bookings",
  cms: "Site content",
  cowork: "Co-work",
  banquet: "Banquet & events",
  cafe: "Cafe",
  passes: "Club passes",
  finance: "Money & GST",
  "home-settings": "Home page",
  tv: "Lobby TV",
  integrations: "Members & OTP",
  staff: "Staff & access",
  "turf-slots": "Turf · Booking rules",
  "turf-finance": "Turf · Prices & offers",
};

function pageTitle(id: AdminModuleId): string {
  if (PAGE_TITLES[id]) return PAGE_TITLES[id]!;
  if (id === "turf" || id.startsWith("turf-")) {
    const sub = TURF_SUBTABS.find((t) => t.id === id)?.label ?? "Overview";
    return `Turf · ${sub}`;
  }
  if (id === "pool" || id.startsWith("pool-")) {
    const sub = POOL_SUBTABS.find((t) => t.id === id)?.label ?? "Slots";
    return `Swimming pool · ${sub}`;
  }
  return id;
}

export default function AdminCommandStudio({
  sessionUser,
  onSignOut,
}: {
  sessionUser: StaffUser;
  onSignOut: () => void;
}) {
  const { showToast } = useToast();
  const [activeModule, setActiveModule] = useState<AdminModuleId>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [cmsSections, setCmsSections] =
    useState<CmsSectionItem[]>(INITIAL_CMS_SECTIONS);
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const currentUser = sessionUser;

  const loadStaff = useCallback(async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/api/staff`);
      if (!res.ok) return;
      const data = (await res.json()) as { staff?: StaffUser[] };
      setStaffList(data.staff ?? []);
    } catch {
      /* the staff panel shows an empty list if the backend is unreachable */
    }
  }, []);

  useEffect(() => {
    if (currentUser.role === "Super Admin") void loadStaff();
  }, [currentUser.role, loadStaff]);

  const [facilityVisibility, setFacilityVisibility] = useState<
    Record<string, boolean>
  >({
    turf: true,
    pool: true,
    cowork: true,
    banquet: true,
    cafe: true,
    passes: true,
  });

  const toggleFacilityVis = (key: string) => {
    setFacilityVisibility((prev) => {
      const next = !prev[key];
      showToast(`${key.toUpperCase()} visibility set to ${next ? "Visible" : "Hidden"}.`, "info");
      return { ...prev, [key]: next };
    });
  };

  return (
    <div className="min-h-screen w-full bg-[#081116] text-[#F4F6F5] lg:flex">
      <AdminSidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        currentUserRole={currentUser.role}
        currentUserName={currentUser.full_name}
        permissions={currentUser.permissions_json}
        onSignOut={onSignOut}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/10 bg-[#081116]/95 px-4 py-3 backdrop-blur sm:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="rounded-lg border border-white/15 p-2 text-[#F4F6F5] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-lg font-semibold sm:text-xl">{pageTitle(activeModule)}</h1>
          <Link
            href="/"
            target="_blank"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-sm font-medium text-[#F4F6F5] hover:border-[#F5C724]"
          >
            <span className="hidden sm:inline">View website</span>
            <ExternalLink className="h-4 w-4" />
          </Link>
        </header>

        <div className="mx-auto max-w-[1400px] p-4 sm:p-8">
          {(activeModule.startsWith("turf") || activeModule.startsWith("pool")) && (
            <nav
              aria-label="Sections"
              className="-mx-1 mb-6 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {(activeModule.startsWith("turf") ? TURF_SUBTABS : POOL_SUBTABS).map((t) => {
                const on =
                  activeModule === t.id ||
                  (t.id === "turf-dashboard" && activeModule === "turf") ||
                  (t.id === "pool-slots" && activeModule === "pool");
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveModule(t.id)}
                    aria-current={on ? "page" : undefined}
                    className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                      on
                        ? "bg-[#F5C724] text-[#081116]"
                        : "bg-white/[0.06] text-[#DCE6E1] hover:bg-white/[0.12]"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </nav>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {activeModule === "overview" && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-lg font-semibold text-[#F4F6F5]">What would you like to do?</h2>
                    <p className="mt-1 text-sm text-[#B5C7BF]">Pick a task. Everything else is in the menu on the left.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {QUICK_ACTIONS.filter((a) => currentUser.role === "Super Admin" || currentUser.permissions_json[a.perm] !== false).map((a) => {
                      const Icon = a.icon;
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setActiveModule(a.id)}
                          className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left transition hover:border-[#F5C724]/50 hover:bg-white/[0.08]"
                        >
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F5C724]/15 text-[#F5C724]">
                            <Icon className="h-5 w-5" />
                          </span>
                          <span>
                            <span className="block font-semibold text-[#F4F6F5]">{a.title}</span>
                            <span className="mt-0.5 block text-sm text-[#B5C7BF]">{a.desc}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                    <h3 className="font-semibold text-[#F4F6F5]">Show or hide on the website</h3>
                    <p className="mt-1 text-sm text-[#B5C7BF]">Tap a facility to switch it on or off for visitors.</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {Object.entries(facilityVisibility).map(([key, vis]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => toggleFacilityVis(key)}
                          aria-pressed={vis}
                          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                            vis
                              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                              : "border-white/15 bg-transparent text-[#B5C7BF]"
                          }`}
                        >
                          {vis ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          <span className="capitalize">{FACILITY_NAMES[key] ?? key}</span>
                          <span className="text-xs opacity-80">{vis ? "Shown" : "Hidden"}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeModule === "desk" && (
                <UnifiedDeskPanel staffName={currentUser.full_name} />
              )}

              {activeModule === "activity" && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold">Live Activity &amp; Bookings</h2>
                  <div className="space-y-2.5">
                    {[
                      { ref: "POR-TUR-884120", fac: "Turf · 7s Football", who: "Tirunelveli Strikers", time: "07:00 PM – 08:00 PM", amt: "₹3,540" },
                      { ref: "POR-POO-441209", fac: "Pool · Lanes 3–4", who: "Arjun Krishnan", time: "06:00 AM – 07:00 AM", amt: "₹300" },
                      { ref: "POR-COW-992014", fac: "Co-Work · 4K Pod", who: "Zoho Alumni Team", time: "10:00 AM – 01:00 PM", amt: "₹2,700" },
                      { ref: "POR-BAN-310944", fac: "Banquet · Grand Reception", who: "Meenakshi Sundaram", time: "20 Dec · Evening", amt: "₹45,000 (Enquiry)" },
                    ].map((b) => (
                      <div
                        key={b.ref}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0f1e26]/70 p-4 text-xs"
                      >
                        <div>
                          <span className="font-mono text-[#F5C724] font-bold">
                            {b.ref}
                          </span>
                          <div className="font-bold text-sm text-[#F4F6F5]">
                            {b.fac}
                          </div>
                          <div className="text-[#B5C7BF]">
                            {b.who} • {b.time}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-extrabold text-[#F5C724]">
                            {b.amt}
                          </div>
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Synced
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeModule === "turf-cms" && <TurfCmsStudio />}
              {(activeModule === "turf" ||
                activeModule === "turf-dashboard" ||
                activeModule === "turf-sports" ||
                activeModule === "turf-settings" ||
                activeModule === "turf-slots" ||
                activeModule === "turf-calendar" ||
                activeModule === "turf-pricing" ||
                activeModule === "turf-finance" ||
                activeModule === "turf-bookings" ||
                activeModule === "turf-manual" ||
                activeModule === "turf-recurring" ||
                activeModule === "turf-maintenance" ||
                activeModule === "turf-customers" ||
                activeModule === "turf-qr" ||
                activeModule === "turf-reports") && (
                <TurfManagementStudio
                  activeSection={
                    activeModule === "turf" || activeModule === "turf-dashboard"
                      ? "dashboard"
                      : activeModule === "turf-slots"
                      ? "settings"
                      : activeModule === "turf-finance"
                      ? "pricing"
                      : (activeModule.replace("turf-", "") as TurfAdminSection)
                  }
                  onNavigateSection={(sec) => setActiveModule(`turf-${sec}` as AdminModuleId)}
                />
              )}
              {activeModule === "pool-cms" && <PoolCmsStudio />}
              {activeModule === "pool-slots" && <PoolSlotsAcademyPanel />}
              {activeModule === "pool-finance" && <PoolFinancePricingPanel />}
              {activeModule === "pool-customers" && <PoolCustomersWaQrPanel />}

              {activeModule === "cms" && (
                <CmsStudioPanel
                  sections={cmsSections}
                  onUpdateSections={setCmsSections}
                />
              )}

              {activeModule === "cafe" && (
                <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
                  <h2 className="text-lg font-semibold text-[#F4F6F5]">Cafe orders aren&apos;t connected yet</h2>
                  <p className="mt-2 text-sm text-[#B5C7BF]">
                    Orders from the cafe don&apos;t reach this admin yet, so there is nothing to manage here.
                    The old sample orders were removed so they can&apos;t be mistaken for real ones.
                  </p>
                  <Link
                    href="/cafe"
                    target="_blank"
                    className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#F5C724] px-5 py-2 text-sm font-bold text-[#081116] hover:bg-[#FED93C]"
                  >
                    View the cafe page <ExternalLink className="h-4 w-4" />
                  </Link>
                </div>
              )}

              {activeModule === "cowork" && <CoworkingCmsStudio />}
              {activeModule === "banquet" && <BanquetCmsStudio />}

              {activeModule === "passes" && (
                <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
                  <h2 className="text-lg font-semibold text-[#F4F6F5]">Club passes can&apos;t be managed here yet</h2>
                  <p className="mt-2 text-sm text-[#B5C7BF]">
                    The plans and prices on the Passes page are fixed in the website itself, and member passes aren&apos;t
                    tracked in this admin. You can change the membership card on the home page.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveModule("home-settings")}
                      className="inline-flex items-center rounded-full bg-[#F5C724] px-5 py-2 text-sm font-bold text-[#081116] hover:bg-[#FED93C]"
                    >
                      Edit home page membership
                    </button>
                    <Link
                      href="/passes"
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-5 py-2 text-sm font-medium text-[#F4F6F5] hover:bg-white/10"
                    >
                      View the passes page <ExternalLink className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              )}

              {activeModule === "finance" && <FinanceGstPanel />}

              {activeModule === "home-settings" && <HomePageSettingsPanel />}

              {activeModule === "tv" && <TvDisplayAdminPanel />}

              {activeModule === "integrations" && <IntegrationsMembersPanel />}

              {activeModule === "staff" && (
                <StaffRbacPanel staffList={staffList} onChanged={loadStaff} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
