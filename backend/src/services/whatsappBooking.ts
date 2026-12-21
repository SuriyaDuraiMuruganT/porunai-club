import { buildInvoicePdf, buildQrPng, club, loadInvoiceData } from "./invoice";

const GRAPH = "https://graph.facebook.com/v19.0";

/** Reminder text sent with the QR image. */
export function qrCaption(d: { customerName: string; bookingRef: string; service: string; date: string; slots: { label: string; resource: string }[] }): string {
  const c = club();
  const when = d.slots.map((s) => `${s.resource ? s.resource + " " : ""}${s.label}`).join(", ");
  return [
    `✅ *Booking confirmed*${c.name ? ` — ${c.name}` : ""}`,
    ``,
    `Hi ${d.customerName}, your ${d.service} booking is confirmed.`,
    `*Ref:* ${d.bookingRef}`,
    `*Date:* ${d.date}`,
    `*Time:* ${when}`,
    ``,
    `*Please remember*`,
    `• Arrive 10 minutes early.`,
    `• Show this QR at the gate. It works once, only for this slot.`,
    `• Carry a photo ID.`,
    `• Your invoice is attached in the next message.`,
    c.phone ? `\nNeed help? Call ${c.phone}.` : ``,
  ].join("\n");
}

async function upload(token: string, phoneId: string, file: Buffer, mime: string, name: string): Promise<string> {
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", mime);
  form.append("file", new Blob([new Uint8Array(file)], { type: mime }), name);
  const res = await fetch(`${GRAPH}/${phoneId}/media`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
  const json = (await res.json().catch(() => ({}))) as { id?: string };
  if (!res.ok || !json.id) throw new Error(`media upload failed (${res.status})`);
  return json.id;
}

async function send(token: string, phoneId: string, payload: object): Promise<void> {
  const res = await fetch(`${GRAPH}/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
  });
  if (!res.ok) throw new Error(`message failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
}

/**
 * Sends the QR image (with the reminder caption) and the invoice PDF to the customer.
 * Free-form messages only reach customers who wrote to the club in the last 24 hours; set
 * WHATSAPP_TEMPLATE_QR / WHATSAPP_TEMPLATE_INVOICE to approved template names to reach everyone.
 * Throws on any failure so the caller can fall back to plain text.
 */
export async function sendBookingDocuments(token: string, phoneId: string, to: string, bookingRef: string): Promise<void> {
  const d = await loadInvoiceData(bookingRef);
  if (!d) throw new Error("booking not found");
  const [png, pdf] = await Promise.all([buildQrPng(d.qrToken), buildInvoicePdf(d)]);
  const [imageId, pdfId] = await Promise.all([
    upload(token, phoneId, png, "image/png", `QR-${d.bookingRef}.png`),
    upload(token, phoneId, pdf, "application/pdf", `Invoice-${d.bookingRef}.pdf`),
  ]);

  const lang = { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" };
  const qrTpl = process.env.WHATSAPP_TEMPLATE_QR;
  const invTpl = process.env.WHATSAPP_TEMPLATE_INVOICE;
  const when = d.slots.map((s) => `${s.resource ? s.resource + " " : ""}${s.label}`).join(", ");
  const txt = (t: string) => ({ type: "text", text: t });

  // Template body variables — QR: {{1}} name, {{2}} ref, {{3}} date, {{4}} time. Invoice: {{1}} name, {{2}} invoice no.
  await send(token, phoneId, qrTpl
    ? { to, type: "template", template: { name: qrTpl, language: lang, components: [
        { type: "header", parameters: [{ type: "image", image: { id: imageId } }] },
        { type: "body", parameters: [txt(d.customerName), txt(d.bookingRef), txt(d.date), txt(when)] },
      ] } }
    : { to, type: "image", image: { id: imageId, caption: qrCaption(d) } });

  await send(token, phoneId, invTpl
    ? { to, type: "template", template: { name: invTpl, language: lang, components: [
        { type: "header", parameters: [{ type: "document", document: { id: pdfId, filename: `Invoice-${d.bookingRef}.pdf` } }] },
        { type: "body", parameters: [txt(d.customerName), txt(d.invoiceNo)] },
      ] } }
    : { to, type: "document", document: { id: pdfId, filename: `Invoice-${d.bookingRef}.pdf`, caption: `Invoice ${d.invoiceNo}${club().name ? ` — ${club().name}` : ""}` } });
}
