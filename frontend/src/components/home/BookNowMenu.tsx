"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

const SERVICES = [
  { label: "Turf", href: "/turf#book-slots" },
  { label: "Pool", href: "/pool" },
  { label: "Coworking", href: "/coworking" },
  { label: "Banquet", href: "/banquet" },
  { label: "Cafe", href: "/cafe" },
];

/** "Book Now": a small list of what can be booked. `inline` lists them without a button (phone menu). */
export default function BookNowMenu({ inline = false, onPick }: { inline?: boolean; onPick?: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const links = SERVICES.map((s) => (
    <Link
      key={s.label}
      href={s.href}
      onClick={() => {
        setOpen(false);
        onPick?.();
      }}
      className={
        inline
          ? "rounded-full bg-[#122B21] border border-[#F5C724]/30 px-4 py-2 text-xs font-semibold text-[#F5C724]"
          : "block rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#F5C724]/15"
      }
    >
      {s.label}
    </Link>
  ));

  if (inline) return <div className="flex flex-wrap gap-2">{links}</div>;

  return (
    <div ref={box} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C724] hover:bg-[#ffd644] px-5 py-2.5 text-xs font-bold text-[#081116] shadow-[0_6px_20px_rgba(245,199,36,0.28)] transition cursor-pointer"
      >
        Book Now <ChevronDown className={`h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full mt-2 w-44 rounded-2xl border border-[#F5C724]/30 bg-[#0B1F19] p-1.5 shadow-xl">
          {links}
        </div>
      )}
    </div>
  );
}
