import type { FounderCmsData } from "@/types/homeCms";

export function clubPolicies(founder?: FounderCmsData | null) {
  return [
    {
      id: "safety",
      title: founder?.safetyTitle || "Club Etiquette & Safety",
      description: founder?.safetyDesc ||
        "Certified lifeguards on deck during all pool hours, non-marking turf footwear, and live digital water quality monitoring.",
    },
    {
      id: "refunds",
      title: founder?.refundTitle || "Cancellation & Refund",
      description: founder?.refundDesc ||
        "Reschedule or cancel eligible turf and pool slots up to 4 hours prior to kickoff from your My Bookings passbook.",
    },
    {
      id: "privacy",
      title: founder?.privacyTitle || "Privacy Policy",
      description: founder?.privacyDesc ||
        "Mobile OTP authentication and One-Time QR passes are encrypted and used strictly for club check-ins and booking notifications.",
    },
  ];
}
