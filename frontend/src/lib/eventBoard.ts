import { API_BASE_URL } from "./api";

export const channels = [
  ["Football", "turf", "/images/announcements/football.webp"],
  ["Box cricket", "turf", "/images/announcements/cricket.webp"],
  ["Volleyball", "turf", "/images/announcements/volleyball.webp"],
  ["Swimming", "pool", "/images/weekend-surge.jpg"],
  ["Co-working", "coworking", "/coworking/7-meeting.png"],
  ["Banquet", "banquet", "/banquet/02-occasions/birthday-hall.png"],
  ["Café", "cafe", "/images/cafe.jpg"],
] as const;
export const statuses = ["Announced", "Registration open", "Registration closed", "Postponed", "Cancelled"];
export type Notice = { id:string; channel:string; title:string; date:string; time:string; status:string; details:string; image?:string; alt?:string; visible?:boolean; home?:boolean; booking?:boolean };
export const endpoint = API_BASE_URL + "/api/cms/events/announcements";

export type Board = { heading: string; items: Notice[] };
type Placement = "home" | "booking";

export function artwork(notice: Partial<Notice>) {
  const image = notice.image;
  if (image && /^(\/(?!\/)|https:\/\/)/.test(image)) return image;
  return channels.find(([name]) => name === notice.channel)?.[2] || channels[0][2];
}

async function loadBoard(request: typeof fetch, includeHidden: boolean, signal?: AbortSignal, placement?: Placement): Promise<Board> {
  const empty = { heading: "Club announcements", items: [] };
  const res = await request(endpoint, { cache: "no-store", signal });
  if (res.status === 404) {
    const body = await res.json();
    if (body.error === "CMS section not found") return empty;
  }
  if (!res.ok) throw Error("Cannot load events");
  const { data, is_visible } = await res.json();
  if (!includeHidden && (is_visible === false || data?.enabled === false || (placement && data?.[placement] === false))) return empty;
  if (!Array.isArray(data?.items) || !data.items.every((item:Notice) =>
    item && channels.some(([name])=>name===item.channel) && statuses.includes(item.status) &&
    ["id","title","date","time","details"].every(key=>typeof item[key as keyof Notice] === "string")
  )) throw Error("Invalid event board");
  const items: Notice[] = includeHidden ? data.items : data.items.filter((item: Notice) =>
    item.visible !== false && (!placement || item[placement] !== false));
  return { heading: typeof data.heading === "string" ? data.heading : empty.heading, items };
}
export async function readBoard(request: typeof fetch = fetch, includeHidden = false): Promise<Notice[]> {
  return (await loadBoard(request, includeHidden)).items;
}

export async function publicBoard(placement: Placement, signal?: AbortSignal): Promise<Board> {
  const board = await loadBoard(fetch, false, signal, placement);
  return {
    heading: board.heading,
    items: board.items.filter(item => !item.date || item.date >= todayIST())
      .sort((a, b) => ((a.date || "9999") + a.time).localeCompare((b.date || "9999") + b.time)),
  };
}

export function todayIST() {
  return new Date(Date.now()+330*60000).toISOString().slice(0,10);
}
export function schedule(n:Notice) {
  if (!n.date) return "Date to be announced";
  const day = new Date(n.date+"T00:00:00+05:30").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"});
  if (!n.time) return day;
  const [h,m]=n.time.split(":");
  return day+" · "+(+h%12||12)+":"+m+(+h>=12?" PM":" AM")+" IST";
}
