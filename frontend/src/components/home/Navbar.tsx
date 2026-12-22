"use client";

import styles from "./Navbar.module.css";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import ProfilePanel from "@/components/auth/ProfilePanel";
import BookNowMenu from "./BookNowMenu";
import { API_BASE_URL as API_BASE } from "@/lib/api";
import type { NavbarCmsData } from "@/types/homeCms";

/** Menu links come from the admin: allow only site paths and http(s) addresses (never javascript:). */
const safeHref = (h: string) => (/^\/(?!\/)/.test(h) || /^https?:\/\//i.test(h) ? h : "/");

export const DEFAULT_NAVBAR: NavbarCmsData = {
  logoUrl: "/images/porunai-logo-en.png",
  loginLabel: "Login",
  bookNowLabel: "Book Now",
  facilitiesLabel: "Facilities",
  facilities: [
    { label: "Turf", desc: "7s Football, Box Cricket & Volleyball", href: "/turf" },
    { label: "Swimming Pool", desc: "25m Saltwater 6-Lane Pool & Academy", href: "/pool" },
    { label: "Co-Work", desc: "1 Gbps Desks & 4K Meeting Pods", href: "/coworking" },
    { label: "Banquet", desc: "Grand Reception & Corporate Events", href: "/banquet" },
    { label: "Cafe", desc: "Artisan Coffee, Bowls & Match Platters", href: "/cafe" },
  ],
  links: [
    { label: "Home", href: "/" },
    { label: "Membership", href: "/passes" },
    { label: "Events", href: "/events" },
    { label: "About Us", href: "/about" },
  ],
};

type NavKey = "home" | "facilities" | "membership" | "events" | "about" | "visit";

function getInitials(name?: string | null): string {
  if (!name) return "PC";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface NavbarProps {
  onOpenBooking?: () => void;
}

export default function Navbar({ onOpenBooking }: NavbarProps) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const navRef = useRef<HTMLDivElement>(null);
  const facilitiesRef = useRef<HTMLDivElement>(null);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileFacilitiesOpen, setMobileFacilitiesOpen] = useState(true);
  const [facilitiesOpen, setFacilitiesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<NavKey | null>(null);
  const [scrolled, setScrolled] = useState(false);

  const { user, loading, openAuthModal, logout } = useAuth();

  // Menu text and links are editable from the admin Home page; the defaults show until it loads.
  const [nav, setNav] = useState<NavbarCmsData>(DEFAULT_NAVBAR);
  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/cms/global`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const n = data?.sections?.navbar;
        if (!active || !n) return;
        const merged: NavbarCmsData = { ...DEFAULT_NAVBAR, ...n };
        setNav({
          ...merged,
          facilities: merged.facilities.map((f) => ({ ...f, href: safeHref(f.href) })),
          links: merged.links.map((link) => ({
            ...link,
            href: link.label.trim().toLowerCase() === "events" && link.href === "/banquet"
              ? "/events"
              : safeHref(link.href),
          })),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const FACILITY_ITEMS = nav.facilities;
  const FACILITY_PATHS = new Set(FACILITY_ITEMS.map((f) => f.href));
  const L = (i: number) => nav.links[i] ?? DEFAULT_NAVBAR.links[i];

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (facilitiesRef.current && !facilitiesRef.current.contains(e.target as Node)) {
        setFacilitiesOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = navRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const xPercent = Math.max(
      10,
      Math.min(90, ((e.clientX - rect.left) / rect.width) * 100)
    );
    el.style.setProperty("--lx", `${xPercent.toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    navRef.current?.style.setProperty("--lx", "50%");
  };

  const handleConfirmLogout = async () => {
    await logout();
    setLogoutConfirmOpen(false);
    if (pathname === "/my-bookings" || pathname === "/profile") {
      router.push("/");
    }
  };

  const isBanquet = pathname === "/banquet";
  const isMergedHeroTop = pathname === "/" && !scrolled;

  const activeNavKey: NavKey =
    pathname === "/"
      ? "home"
      : FACILITY_PATHS.has(pathname)
      ? "facilities"
      : pathname === "/passes"
      ? "membership"
      : pathname === "/events"
      ? "events"
      : pathname === "/visit"
      ? "visit"
      : pathname === "/about"
      ? "about"
      : "home";

  const pillTarget = hoveredNav ?? activeNavKey;

  return (
    <>
      <header
        className={`transition-all duration-300 ${
          isMergedHeroTop ? "pt-2 sm:pt-3 px-3 sm:px-8" : "pt-3 sm:pt-4 px-3 sm:px-6"
        }`}
      >
        <div className="relative mx-auto max-w-7xl">
          <div
            ref={navRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className={`${styles.bar} h-[72px] sm:h-[84px] flex items-center justify-between gap-3 sm:gap-5 transition-all duration-300 ${
              isMergedHeroTop
                ? "rounded-full px-3 sm:px-5 bg-transparent border border-transparent"
                : "porunai-liquid-nav rounded-full px-4 sm:px-7"
            }`}
          >
            {/* Big Porunai Logo on Left */}
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="relative z-10 flex items-center shrink-0 group py-1"
            >
              <img
                data-home-logo
                src={nav.logoUrl || DEFAULT_NAVBAR.logoUrl}
                alt="Porunai Sports & Recreation Club"
                className="h-14 sm:h-16 md:h-[68px] w-auto max-w-[185px] sm:max-w-[225px] object-contain transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </Link>

            {/* Center Navigation with Gliding Pill */}
            <nav
              aria-label="Main Navigation"
              onMouseLeave={() => setHoveredNav(null)}
              className={`relative z-10 hidden lg:flex items-center gap-1 rounded-full p-1.5 text-xs font-medium transition-colors duration-300 ${
                isMergedHeroTop
                  ? "bg-[#081116]/85 border border-white/15"
                  : "bg-[#122B21]/65 border border-[#F5C724]/25"
              }`}
            >
              {(
                [
                  { key: "home", label: L(0).label, href: L(0).href },
                  { key: "facilities", label: nav.facilitiesLabel, isDropdown: true },
                  { key: "membership", label: L(1).label, href: L(1).href },
                  { key: "events", label: L(2).label, href: L(2).href },
                  { key: "about", label: L(3).label, href: L(3).href },
                  { key: "visit", label: "Visit", href: "/visit" },
                ] as Array<{ key: NavKey; label: string; href?: string; isDropdown?: boolean }>
              ).map((item) => {
                const isPillActive = pillTarget === item.key;

                if (item.isDropdown) {
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onMouseEnter={() => setHoveredNav(item.key)}
                      onClick={() => setFacilitiesOpen((v) => !v)}
                      aria-expanded={facilitiesOpen}
                      aria-haspopup="menu"
                      className={`relative inline-flex items-center gap-1.5 px-4 py-2 rounded-full transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        isPillActive ? "text-[#081116] font-bold" : "text-[#F4F6F5]/90 hover:text-[#F5C724]"
                      }`}
                    >
                      {isPillActive && (
                        <motion.span
                          layoutId="porunai-nav-glide"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full porunai-liquid-pill"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                      <ChevronDown
                        className={`relative z-10 h-3.5 w-3.5 transition-transform duration-200 ${
                          facilitiesOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.key}
                    href={item.href || "/"}
                    onMouseEnter={() => setHoveredNav(item.key)}
                    className={`relative px-4 py-2 rounded-full transition-colors duration-150 whitespace-nowrap ${
                      isPillActive ? "text-[#081116] font-bold" : "text-[#F4F6F5]/90 hover:text-[#F5C724]"
                    }`}
                  >
                    {isPillActive && (
                      <motion.span
                        layoutId="porunai-nav-glide"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full porunai-liquid-pill"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Right Actions: Login (no icon) & Book Now (no icon) */}
            <div className={`${styles.actions} relative z-10 flex items-center gap-2.5 shrink-0`}>
              {!loading && user ? (
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  aria-label="Open my profile"
                  aria-haspopup="dialog"
                  aria-expanded={profileOpen}
                  className="inline-flex items-center gap-2 rounded-full border border-[#F5C724]/45 bg-[#081116]/85 hover:bg-[#0b1b14] pl-1.5 pr-3.5 py-1.5 text-xs font-semibold text-[#F4F6F5] shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition cursor-pointer"
                >
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#F5C724] to-[#d9a811] text-[11px] font-extrabold text-[#081116] shadow-inner">
                    {getInitials(user.full_name)}
                  </span>
                  <span className="hidden sm:inline max-w-[120px] truncate">
                    {user.full_name}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal({ ctaLabel: "Continue" })}
                  className="inline-flex items-center justify-center rounded-full border border-[#F5C724]/60 bg-[#081116]/65 hover:bg-[#122B21] hover:border-[#F5C724] px-4 sm:px-5 py-2.5 text-xs font-bold text-[#F5C724] transition cursor-pointer"
                >
                  {nav.loginLabel}
                </button>
              )}

              {onOpenBooking ? (
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="hidden sm:inline-flex items-center justify-center rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] shadow-[0_6px_20px_rgba(245,199,36,0.28)] transition cursor-pointer"
                >
                  {nav.bookNowLabel}
                </button>
              ) : (
                <BookNowMenu label={nav.bookNowLabel} />
              )}

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="lg:hidden inline-flex items-center justify-center rounded-full border border-[#F5C724]/30 bg-[#122B21]/80 p-2.5 text-[#F4F6F5] hover:text-[#F5C724] cursor-pointer"
                aria-label="Toggle Menu"
                aria-expanded={mobileOpen}
                aria-controls="phone-navigation"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Facilities Dropdown (5 Services) */}
          <AnimatePresence>
            {facilitiesOpen && (
              <motion.div
                ref={facilitiesRef}
                role="menu"
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                style={{ transformOrigin: "top center" }}
                className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-[calc(100%+10px)] z-50 w-[340px] rounded-3xl border border-[#F5C724]/35 bg-[#081116]/95 p-2.5 shadow-[0_24px_70px_rgba(0,0,0,0.8)]"
              >
                <div className="space-y-1">
                  {FACILITY_ITEMS.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setFacilitiesOpen(false)}
                        className={`block rounded-2xl px-4 py-2.5 transition ${
                          active
                            ? "bg-[#122B21] border border-[#F5C724]/40 text-[#F5C724]"
                            : "text-[#F4F6F5] hover:bg-[#122B21]/80 hover:text-[#F5C724]"
                        }`}
                      >
                        <div className="text-xs font-bold">{item.label}</div>
                        <div className="text-[11px] text-[#B5C7BF]">{item.desc}</div>
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav id="phone-navigation" aria-label="Mobile navigation" className={`${styles.drawer} lg:hidden rounded-3xl border border-[#F5C724]/30 bg-[#081116]/95 p-4 shadow-2xl space-y-2.5`}>
            <Link
              href={L(0).href}
              onClick={() => setMobileOpen(false)}
              className={`block rounded-2xl px-4 py-2.5 text-xs font-semibold transition ${
                pathname === L(0).href
                  ? "bg-[#F5C724] text-[#081116]"
                  : "bg-[#0f1e26] text-[#F4F6F5] hover:text-[#F5C724]"
              }`}
            >
              {L(0).label}
            </Link>

            <div className="rounded-2xl bg-[#0f1e26] overflow-hidden">
              <button
                type="button"
                onClick={() => setMobileFacilitiesOpen((v) => !v)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-[#F4F6F5] cursor-pointer"
              >
                <span>{nav.facilitiesLabel}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#F5C724] transition-transform ${
                    mobileFacilitiesOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {mobileFacilitiesOpen && (
                <div className="grid grid-cols-2 gap-1.5 px-3 pb-3">
                  {FACILITY_ITEMS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        pathname === item.href
                          ? "bg-[#F5C724] text-[#081116]"
                          : "bg-[#122B21]/70 text-[#F4F6F5] hover:text-[#F5C724]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href={L(1).href}
                onClick={() => setMobileOpen(false)}
                className="rounded-2xl bg-[#0f1e26] px-3 py-2.5 text-center text-xs font-semibold text-[#F4F6F5] hover:text-[#F5C724]"
              >
                {L(1).label}
              </Link>
              <Link
                href={L(2).href}
                onClick={() => setMobileOpen(false)}
                className="rounded-2xl bg-[#0f1e26] px-3 py-2.5 text-center text-xs font-semibold text-[#F4F6F5] hover:text-[#F5C724]"
              >
                {L(2).label}
              </Link>
              <Link
                href={L(3).href}
                onClick={() => setMobileOpen(false)}
                className="rounded-2xl bg-[#0f1e26] px-3 py-2.5 text-center text-xs font-semibold text-[#F4F6F5] hover:text-[#F5C724]"
              >
                {L(3).label}
              </Link>
              <Link
                href="/visit"
                onClick={() => setMobileOpen(false)}
                className="rounded-2xl bg-[#0f1e26] px-3 py-2.5 text-center text-xs font-semibold text-[#F4F6F5] hover:text-[#F5C724]"
              >
                Plan your visit
              </Link>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              {user ? (
                <>
                  <Link
                    href="/my-bookings"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-full bg-[#122B21] border border-[#F5C724]/30 px-4 py-2 text-xs font-semibold text-[#F5C724]"
                  >
                    My Bookings
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      setLogoutConfirmOpen(true);
                    }}
                    className="rounded-full border border-rose-400/35 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 cursor-pointer"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <BookNowMenu inline label={nav.bookNowLabel} onPick={() => setMobileOpen(false)} />
              )}
            </div>
          </nav>
        )}
      </header>

      {profileOpen && user && (
        <ProfilePanel
          onClose={() => setProfileOpen(false)}
          onLogout={() => {
            setProfileOpen(false);
            setLogoutConfirmOpen(true);
          }}
        />
      )}

      {/* Centered Crystal-Glass Logout Confirmation Modal */}
      <AnimatePresence>
        {logoutConfirmOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Logout"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLogoutConfirmOpen(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="w-full max-w-sm rounded-[24px] border border-[#F5C724]/35 bg-gradient-to-b from-[#122B21]/95 to-[#081116]/98 p-6 text-center shadow-[0_24px_70px_rgba(0,0,0,0.8)] space-y-5"
            >
              <div className="mx-auto h-12 w-12 rounded-full border border-[#F5C724]/35 bg-[#F5C724]/10 flex items-center justify-center text-[#F5C724]">
                <LogOut className="h-5 w-5" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-white">Would you like to logout?</h3>
                <p className="text-xs text-[#B5C7BF]">
                  You can sign back in anytime with your mobile OTP.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-semibold text-[#F4F6F5] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmLogout()}
                  className="rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-4 py-2.5 text-xs font-bold text-[#081116] shadow-lg transition cursor-pointer"
                >
                  Logout
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
