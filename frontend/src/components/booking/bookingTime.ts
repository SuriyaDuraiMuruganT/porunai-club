import { format12hFromOffset } from "@/components/turf/booking/bookingFormat";

export interface Range {
  s: number; // minutes from midnight of the booking date (can pass 1440)
  e: number;
}

/** "18:00" or "06:00 PM" to minutes from midnight; null when it is not a time. */
export function toMins(t?: string | null): number | null {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i.exec((t || "").trim());
  if (!m) return null;
  let h = Number(m[1]);
  if (m[3]) h = (h % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
  return h * 60 + Number(m[2]);
}

/** Joins back-to-back ranges (6-7 and 7-8 become 6-8). */
export function mergeRanges(ranges: Range[]): Range[] {
  const out: Range[] = [];
  for (const r of [...ranges].sort((a, b) => a.s - b.s)) {
    const last = out[out.length - 1];
    if (last && r.s <= last.e) last.e = Math.max(last.e, r.e);
    else out.push({ ...r });
  }
  return out;
}

export function rangesLabel(ranges: Range[]): string {
  return mergeRanges(ranges)
    .map((r) => `${format12hFromOffset(r.s)} – ${format12hFromOffset(r.e)}`)
    .join(", ");
}

export interface CalSlot {
  booking_date: string;
  start_time: string;
  end_time?: string;
  start_offset?: number;
  end_offset?: number;
}

const IST_MIN = 330;
const ics = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");

function windows(slots: CalSlot[]): { start: Date; end: Date }[] {
  const byDate = new Map<string, Range[]>();
  for (const s of slots) {
    const a = s.start_offset ?? toMins(s.start_time);
    if (a == null) continue;
    let b = s.end_offset ?? toMins(s.end_time) ?? a + 60;
    if (b <= a) b += 1440;
    byDate.set(s.booking_date, [...(byDate.get(s.booking_date) || []), { s: a, e: b }]);
  }
  const out: { start: Date; end: Date }[] = [];
  for (const [date, ranges] of byDate) {
    const [y, m, d] = date.split("-").map(Number);
    const midnightUtc = Date.UTC(y, m - 1, d) - IST_MIN * 60000; // the club runs on IST
    for (const r of mergeRanges(ranges)) out.push({ start: new Date(midnightUtc + r.s * 60000), end: new Date(midnightUtc + r.e * 60000) });
  }
  return out;
}

/** Downloads a calendar file (one event per merged time range). Returns false when the slots have no usable time. */
export function downloadCalendar(opts: { ref: string; title: string; details: string; slots: CalSlot[] }): boolean {
  const wins = windows(opts.slots);
  if (wins.length === 0) return false;
  const stamp = ics(new Date());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Porunai Club//Booking//EN", "CALSCALE:GREGORIAN"];
  wins.forEach((w, i) => {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${opts.ref}-${i}@porunai-club`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${ics(w.start)}`,
      `DTEND:${ics(w.end)}`,
      `SUMMARY:${esc(opts.title)}`,
      `DESCRIPTION:${esc(`${opts.details}\nBooking ref: ${opts.ref}`)}`,
      "LOCATION:Porunai Sports & Recreation Club\\, Tirunelveli",
      "BEGIN:VALARM",
      "TRIGGER:-PT60M",
      "ACTION:DISPLAY",
      "DESCRIPTION:Your Porunai Club booking starts in 1 hour",
      "END:VALARM",
      "END:VEVENT"
    );
  });
  lines.push("END:VCALENDAR");
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `Porunai-${opts.ref}.ics`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}
