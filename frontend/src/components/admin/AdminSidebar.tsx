"use client";

import React from "react";
import {
  Building2,
  CalendarClock,
  ClipboardList,
  Coffee,
  Crown,
  FileText,
  Home,
  IndianRupee,
  Laptop,
  Layers,
  LogOut,
  MessageSquare,
  Search,
  Trophy,
  Users,
  Waves,
  X,
  Monitor,
} from "lucide-react";
import { AdminModuleId } from "./AdminTypes";

type Icon = React.ComponentType<{ className?: string }>;

interface NavItem {
  id: AdminModuleId;
  label: string;
  hint: string;
  icon: Icon;
  group: string;
  permKey: string;
  /** Module ids (besides `id`) that should keep this item highlighted. */
  family?: string;
}

export const TURF_SUBTABS: { id: AdminModuleId; label: string }[] = [
  { id: "turf-dashboard", label: "Overview" },
  { id: "turf-bookings", label: "Bookings" },
  { id: "turf-manual", label: "New booking" },
  { id: "turf-calendar", label: "Calendar" },
  { id: "turf-recurring", label: "Repeat bookings" },
  { id: "turf-pricing", label: "Prices & offers" },
  { id: "turf-sports", label: "Sports" },
  { id: "turf-settings", label: "Booking rules" },
  { id: "turf-maintenance", label: "Closures & holidays" },
  { id: "turf-customers", label: "Customers" },
  { id: "turf-qr", label: "QR check-in" },
  { id: "turf-reports", label: "Reports" },
  { id: "turf-cms", label: "Page content" },
];

export const POOL_SUBTABS: { id: AdminModuleId; label: string }[] = [
  { id: "pool-slots", label: "Slots" },
  { id: "pool-customers", label: "Swimmers" },
  { id: "pool-finance", label: "Prices & GST" },
  { id: "pool-cms", label: "Page content" },
];

const NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "Home", hint: "Start here", icon: Home, group: "Daily", permKey: "overview" },
  { id: "desk", label: "Front desk", hint: "Walk-ins & gate check-in", icon: CalendarClock, group: "Daily", permKey: "overview" },
  { id: "activity", label: "Recent bookings", hint: "Latest across the club", icon: ClipboardList, group: "Daily", permKey: "activity" },

  { id: "turf-dashboard", label: "Turf", hint: "Courts & bookings", icon: Trophy, group: "Facilities", permKey: "turf", family: "turf" },
  { id: "pool-slots", label: "Swimming pool", hint: "Lanes & swimmers", icon: Waves, group: "Facilities", permKey: "pool", family: "pool" },
  { id: "cowork", label: "Co-work", hint: "Desks & pods", icon: Laptop, group: "Facilities", permKey: "cowork" },
  { id: "banquet", label: "Banquet & events", hint: "Enquiries & halls", icon: Building2, group: "Facilities", permKey: "banquet" },
  { id: "cafe", label: "Cafe", hint: "Cafe page", icon: Coffee, group: "Facilities", permKey: "cafe" },
  { id: "passes", label: "Club passes", hint: "Plans and passes", icon: Crown, group: "Facilities", permKey: "passes" },

  { id: "home-settings", label: "Home page", hint: "What visitors see first", icon: FileText, group: "Website", permKey: "cms" },
  { id: "tv", label: "Lobby TV", hint: "Screen at the club", icon: Monitor, group: "Website", permKey: "cms" },
  { id: "cms", label: "Site content", hint: "Text & sections", icon: Layers, group: "Website", permKey: "cms" },

  { id: "finance", label: "Money & GST", hint: "Ledger & tax", icon: IndianRupee, group: "Admin", permKey: "finance" },
  { id: "integrations", label: "Members & OTP", hint: "Sign-ups & messages", icon: MessageSquare, group: "Admin", permKey: "staff" },
  { id: "staff", label: "Staff & access", hint: "Who can do what", icon: Users, group: "Admin", permKey: "staff" },
];

const GROUPS = ["Daily", "Facilities", "Website", "Admin"];

export function isActiveItem(item: Pick<NavItem, "id" | "family">, active: AdminModuleId) {
  if (item.family) return active === item.family || active.startsWith(`${item.family}-`);
  return active === item.id;
}

interface AdminSidebarProps {
  activeModule: AdminModuleId;
  onSelectModule: (id: AdminModuleId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  currentUserRole: string;
  currentUserName: string;
  permissions: Record<string, boolean>;
  onSignOut: () => void;
  /** Phone-size drawer state; on large screens the sidebar is always shown. */
  open: boolean;
  onClose: () => void;
}

export default function AdminSidebar({
  activeModule,
  onSelectModule,
  searchQuery,
  onSearchChange,
  currentUserRole,
  currentUserName,
  permissions,
  onSignOut,
  open,
  onClose,
}: AdminSidebarProps) {
  const q = searchQuery.trim().toLowerCase();
  const visible = NAV_ITEMS.filter((item) => {
    const allowed = currentUserRole === "Super Admin" || permissions[item.permKey] !== false;
    const matches = !q || `${item.label} ${item.hint}`.toLowerCase().includes(q);
    return allowed && matches;
  });

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/10 bg-[#0c1a14] transition-transform lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 pt-5">
          <img src="/images/porunai-logo-en.png" alt="Porunai" className="h-11 w-auto object-contain" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-2 text-[#B5C7BF] hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative px-4 pt-4">
          <Search className="pointer-events-none absolute left-7 top-[1.65rem] h-4 w-4 text-[#B5C7BF]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Find a page…"
            aria-label="Find a page"
            className="w-full rounded-xl border border-white/10 bg-black/25 py-2.5 pl-9 pr-3 text-sm text-[#F4F6F5] placeholder:text-[#B5C7BF]/60 focus:border-[#F5C724]/60 focus:outline-none"
          />
        </div>

        <nav className="mt-3 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {GROUPS.map((group) => {
            const items = visible.filter((i) => i.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group}>
                <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#B5C7BF]/70">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = isActiveItem(item, activeModule);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectModule(item.id);
                          onClose();
                        }}
                        aria-current={active ? "page" : undefined}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                          active
                            ? "bg-[#F5C724] text-[#081116]"
                            : "text-[#DCE6E1] hover:bg-white/[0.07]"
                        }`}
                      >
                        <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? "" : "text-[#F5C724]"}`} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold leading-tight">{item.label}</span>
                          <span className={`block truncate text-[11px] ${active ? "text-[#081116]/70" : "text-[#B5C7BF]/80"}`}>
                            {item.hint}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {visible.length === 0 && (
            <p className="px-3 text-sm text-[#B5C7BF]">Nothing matches “{searchQuery}”.</p>
          )}
        </nav>

        <div className="flex items-center gap-3 border-t border-white/10 p-4">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F5C724]/20 text-sm font-bold text-[#F5C724]">
            {currentUserName.trim().charAt(0).toUpperCase() || "A"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-[#F4F6F5]">{currentUserName}</div>
            <div className="truncate text-[11px] text-[#B5C7BF]">{currentUserRole}</div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="rounded-lg p-2 text-[#B5C7BF] hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>
    </>
  );
}
