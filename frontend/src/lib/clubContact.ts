export const CLUB_WHATSAPP_URL = "https://wa.me/916381406998";

export const CLUB_MAP_URL = "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Porunai Sports & Recreation Club, Tirunelveli, Tamil Nadu");

export function clubWhatsAppHref(message: string): string {
  return `${CLUB_WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
}
