"use client";

import { usePathname } from "next/navigation";
import ClubFooter from "@/components/home/ClubFooter";

// Pages that are an account tool rather than a marketing page skip the footer.
const NO_FOOTER = ["/profile", "/my-bookings"];

export default function ConditionalFooter() {
  const pathname = usePathname() ?? "";
  return NO_FOOTER.includes(pathname) ? null : <ClubFooter />;
}
