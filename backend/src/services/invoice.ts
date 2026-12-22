import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { query } from "../db";
import { formatTime12h, toDateIso } from "./bookingHelpers";
import { LOGO_PNG } from "./logoData";

// Club details printed on the invoice. Set in backend/.env; the defaults are placeholders.
let warned = false;
export const club = () => {
  if (!warned && !process.env.CLUB_ADDRESS) {
    warned = true;
    console.warn("[invoice] CLUB_ADDRESS / CLUB_GSTIN not set: invoices print placeholder club details.");
  }
  return {
  name: process.env.CLUB_NAME || "", // optional: the logo already carries the name
  address: process.env.CLUB_ADDRESS || "Club address - set CLUB_ADDRESS",
  gstin: process.env.CLUB_GSTIN || "",
  phone: process.env.CLUB_PHONE || "",
  email: process.env.CLUB_EMAIL || "",
  };
};

export interface InvoiceData {
  invoiceNo: string;
  issuedOn: string;
  bookingRef: string;
  qrToken: string;
  customerName: string;
  customerPhone: string;
  service: string;
  date: string;
  slots: { label: string; resource: string }[];
  guests: number;
  base: number;
  discount: number;
  coupon: string;
  gst: number;
  total: number;
  paid: number;
  balance: number;
  paymentStatus: string;
  paymentId: string;
}

/** Rupee amount for the PDF. Helvetica has no rupee glyph, so print "Rs.". */
const rs = (n: number) => `Rs. ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function financialYear(d: Date): string {
  const y = d.getFullYear() - (d.getMonth() < 3 ? 1 : 0);
  return `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
}

/** Loads a confirmed booking and (once) assigns its invoice number. Returns null if not found. */
export async function loadInvoiceData(bookingRef: string): Promise<InvoiceData | null> {
  const { rows } = await query(
    `SELECT sb.*, r.name AS resource_name, q.qr_token
     FROM service_bookings sb
     LEFT JOIN service_resources r ON r.id = sb.resource_id
     LEFT JOIN booking_qr_passes q ON q.booking_id = sb.id
     WHERE sb.booking_reference = $1 LIMIT 1`,
    [bookingRef]
  );
  const b = rows[0];
  if (!b) return null;

  const created = new Date(b.created_at);
  const { rows: inv } = await query(
    `UPDATE service_bookings
     SET invoice_no = COALESCE(invoice_no, 'PSRC/' || $2 || '/' || lpad(nextval('invoice_no_seq')::text, 5, '0'))
     WHERE id = $1 RETURNING invoice_no`,
    [b.id, financialYear(created)]
  );
  const { rows: slotRows } = await query(
    `SELECT bs.start_time, bs.end_time, sr.name AS resource_name
     FROM booking_slots bs JOIN service_resources sr ON sr.id = bs.resource_id
     WHERE bs.booking_id = $1 ORDER BY bs.start_time`,
    [b.id]
  );
  const slots = slotRows.length
    ? slotRows.map((s) => ({ label: `${formatTime12h(s.start_time)} - ${formatTime12h(s.end_time)}`, resource: s.resource_name }))
    : [{ label: `${formatTime12h(b.start_time)} - ${formatTime12h(b.end_time)}`, resource: b.resource_name || "" }];

  const total = Number(b.total_amount);
  const paid = b.amount_paid_paise != null ? Number(b.amount_paid_paise) / 100 : b.payment_status === "PAID" ? total : 0;
  return {
    invoiceNo: inv[0].invoice_no,
    issuedOn: created.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }),
    bookingRef: b.booking_reference,
    qrToken: b.qr_token || "",
    customerName: b.customer_name,
    customerPhone: b.customer_phone,
    service: String(b.service_slug || "").toUpperCase(),
    date: toDateIso(b.booking_date),
    slots,
    guests: Number(b.guest_count) || 1,
    base: Number(b.base_amount),
    discount: Number(b.discount_amount) || 0,
    coupon: b.coupon_code || "",
    gst: Number(b.gst_amount) || 0,
    total,
    paid,
    balance: b.balance_amount_paise != null ? Number(b.balance_amount_paise) / 100 : Math.max(0, total - paid),
    paymentStatus: b.payment_status,
    paymentId: b.razorpay_payment_id || "",
  };
}

export function buildQrPng(token: string): Promise<Buffer> {
  return QRCode.toBuffer(token, { width: 640, margin: 2, errorCorrectionLevel: "M" });
}

const GOLD = "#B8860B";
const INK = "#1b2a2f";
const MUTED = "#6b7a80";

export function buildInvoicePdf(d: InvoiceData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const c = club();
    const doc = new PDFDocument({ size: "A4", margin: 48, info: { Title: `Invoice ${d.invoiceNo}`, Author: c.name || "Porunai Sports" } });
    const chunks: Buffer[] = [];
    doc.on("data", (x: Buffer) => chunks.push(x));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const L = 48;
    const R = doc.page.width - 48;
    const W = R - L;

    // ---- Page 1: boxed, grid-style invoice ----
    const X0 = 36, X1 = doc.page.width - 36, BW = X1 - X0;
    const LINE = INK;
    const SOFT = "#eef1f1";
    const GOLDSOFT = "#f6e7b0";
    const hline = (yy: number, x0 = X0, x1 = X1) => doc.moveTo(x0, yy).lineTo(x1, yy).lineWidth(1).strokeColor(LINE).stroke();
    const vline = (xx: number, y0: number, y1: number) => doc.moveTo(xx, y0).lineTo(xx, y1).lineWidth(1).strokeColor(LINE).stroke();
    const kv = (k: string, v: string, x: number, yy: number, bold = true, kw = 90) => {
      doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(k, x, yy, { width: kw });
      doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(9).fillColor(INK).text(v, x + kw, yy, { width: 150 });
    };
    const top = 36;
    let y = top;

    // Header: dark so the yellow logo is legible
    const HEAD = 92;
    doc.rect(X0, y, BW, HEAD).fill(INK);
    doc.image(LOGO_PNG, X0 + 12, y + 10, { height: 72 });
    if (c.name) doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(12).text(c.name, X0 + 150, y + 18, { width: 190 });
    doc.font("Helvetica").fontSize(8).fillColor("#b5c7bf").text(c.address, X0 + 150, c.name ? doc.y + 2 : y + 22, { width: 190 });
    const contact = [c.gstin && `GSTIN: ${c.gstin}`, c.phone && `Ph: ${c.phone}`, c.email].filter(Boolean).join("  ");
    if (contact) doc.text(contact, X0 + 150, doc.y + 2, { width: 190 });
    doc.font("Helvetica").fontSize(30).fillColor("#F5C724").text("INVOICE", X0 + 330, y + 28, { width: BW - 342, align: "right" });
    y += HEAD;

    // Invoice meta | payment
    const MID = X0 + BW / 2 + 14;
    const metaH = 84;
    hline(y);
    vline(MID, y, y + metaH);
    kv("Invoice#", d.invoiceNo, X0 + 14, y + 12);
    kv("Invoice Date", d.issuedOn, X0 + 14, y + 30);
    kv("Booking Ref", d.bookingRef, X0 + 14, y + 48);
    kv("Terms", "Booking confirmed", X0 + 14, y + 66, false);
    kv("Payment Status", d.paymentStatus, MID + 14, y + 12);
    if (d.paymentId) kv("Txn ID", d.paymentId, MID + 14, y + 30, false);
    kv("Amount Paid", rs(d.paid), MID + 14, y + 48, false);
    kv("Balance", rs(d.balance), MID + 14, y + 66, false);
    y += metaH;

    // Bill to | booking details
    hline(y);
    doc.rect(X0, y, BW, 24).fill(SOFT);
    hline(y); hline(y + 24);
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Bill To", X0 + 14, y + 7).text("Booking Details", MID + 14, y + 7);
    y += 24;
    const billH = 72;
    vline(MID, y - 24, y + billH);
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text(d.customerName, X0 + 14, y + 12, { width: MID - X0 - 28 });
    doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(`Mobile: ${d.customerPhone}`, X0 + 14, y + 30).text(`Members: ${d.guests}`, X0 + 14, y + 46);
    kv("Facility", d.service, MID + 14, y + 12, true, 60);
    kv("Date", d.date, MID + 14, y + 30, true, 60);
    kv("Time", d.slots.map((x) => x.label).join(", "), MID + 14, y + 46, true, 60);
    y += billH;

    // Items table: No | Sport - Arena | Timing | Sub Total | Discount | CGST | SGST | Total, then a Total Amount row
    const cols = [30, 105, 100, 62, 56, 52, 52, 66];
    const xs: number[] = [X0];
    cols.forEach((w) => xs.push(xs[xs.length - 1] + w));
    const cell = (i: number, text: string, yy: number, opts: { right?: boolean; bold?: boolean; size?: number; color?: string } = {}) => {
      doc.font(opts.bold ? "Helvetica-Bold" : "Helvetica").fontSize(opts.size ?? 9).fillColor(opts.color ?? INK)
        .text(text, xs[i] + 6, yy, { width: cols[i] - 12, align: opts.right ? "right" : i === 0 ? "center" : "left" });
    };
    const tableTop = y;
    doc.rect(X0, y, BW, 26).fill(INK);
    ["No.", "Sport - Arena", "Timing", "Sub Total", "Discount", "CGST", "SGST", "Total"].forEach((h, i) =>
      cell(i, h, y + 9, { right: i >= 3, color: "#ffffff", size: 8 })
    );
    y += 26;
    const rowH = 18 + 14 * Math.max(1, d.slots.length);
    cell(0, "1", y + 9, { bold: true });
    cell(1, `${d.service} - ${d.slots[0]?.resource ?? ""}`, y + 9, { bold: true });
    d.slots.forEach((sl, i) => cell(2, sl.label, y + 9 + i * 14));
    cell(3, rs(d.base), y + 9, { right: true, size: 8 });
    cell(4, d.discount > 0 ? `- ${rs(d.discount)}` : rs(0), y + 9, { right: true, size: 8 });
    cell(5, rs(d.gst / 2), y + 9, { right: true, size: 8 });
    cell(6, rs(d.gst / 2), y + 9, { right: true, size: 8 });
    cell(7, rs(d.total), y + 9, { right: true, bold: true, size: 8 });
    y += rowH;
    hline(y);

    // Last row: grand total
    const totalH = 30;
    const totalAmountX = xs[6];
    const totalAmount = rs(d.total);
    doc.rect(X0, y, BW, totalH).fill(GOLDSOFT);
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK);
    doc.text("Total Amount", xs[1] + 6, y + 10, { width: totalAmountX - xs[1] - 12, align: "right" });
    doc.text(totalAmount, X1 - 6 - doc.widthOfString(totalAmount), y + 10, { lineBreak: false });
    y += totalH;
    hline(y);
    xs.slice(1, 8).forEach((xx) => vline(xx, tableTop + 26, xx === xs[1] || xx === totalAmountX ? y : y - totalH));

    // Entry pass (QR), centred
    y += 14;
    if (d.qrToken) {
      QRCode.toBuffer(d.qrToken, { width: 400, margin: 1 })
        .then((png) => {
          const size = 130;
          doc.font("Helvetica-Bold").fontSize(10.5).fillColor(INK).text("Your entry pass", X0, y, { width: BW, align: "center" });
          doc.image(png, (doc.page.width - size) / 2, y + 16, { width: size });
          finish(y + 16 + size + 8);
        })
        .catch(reject);
    } else finish(y);

    function top0() { return 36; }

    function border() {
      doc.lineWidth(1.5).roundedRect(16, 16, doc.page.width - 32, doc.page.height - 32, 8).strokeColor(GOLD).stroke();
    }

    function finish(top: number) {
      if (d.qrToken) {
        doc.font("Helvetica").fontSize(8).fillColor(MUTED).text(
          "Disclaimer: Show this QR at the venue entry. It is valid only for the booking, date and time above, works once per slot, and must not be shared or copied. Please arrive 10 minutes early and carry a photo ID.",
          X0 + 60, top, { width: BW - 120, align: "center" }
        );
      }
      // Authorised signatory, below the disclaimer
      const sy = top + 52;
      doc.moveTo(X1 - 160, sy).lineTo(X1 - 14, sy).lineWidth(0.8).strokeColor(INK).stroke();
      doc.font("Helvetica").fontSize(8).fillColor(MUTED).text("Authorised Signatory", X1 - 160, sy + 4, { width: 146, align: "center" });
      doc.font("Helvetica").fontSize(7.5).fillColor(MUTED).text("This is a computer-generated invoice.", X0, sy + 4, { width: 250, align: "center" });
      doc.rect(X0, top0(), BW, sy + 22 - top0()).lineWidth(1.2).strokeColor(INK).stroke();

      // Page 2: terms and conditions
      doc.addPage();
      doc.rect(0, 0, doc.page.width, 8).fill(GOLD);
      doc.font("Helvetica-Bold").fontSize(16).fillColor(INK).text("Terms & Conditions", L, 48);
      doc.moveTo(L, 74).lineTo(R, 74).strokeColor(GOLD).stroke();
      const sections: [string, string[]][] = [
        ["Booking & Entry", [
          "This booking is valid only for the facility, date, time and number of players/guests printed on this invoice. It is non-transferable.",
          "Please arrive 10 minutes early and carry a valid photo ID. Time lost due to late arrival is not extended or refunded.",
          "The entry QR pass is one-time use for this booking only. It must not be shared, copied or resold; a duplicated or reused pass will be refused.",
          "Entry is subject to club rules and staff discretion. Appropriate sports attire and footwear are required; the club may refuse entry to anyone under the influence of alcohol or drugs.",
        ]],
        ["Payment, Cancellation & Refunds", [
          "Prices include GST as shown. Any balance shown on this invoice must be paid at the venue before play or entry begins.",
          "Cancellations and refunds follow the club cancellation policy shown at the time of booking. Refunds, where due, go back to the original payment method.",
          "The club may reschedule or cancel a booking for safety, weather, maintenance or events beyond its control, and will then reschedule or refund the amount paid.",
        ]],
        ["Conduct, Safety & Liability", [
          "Guests use the facilities at their own risk and must follow staff and lifeguard instructions. Children must be supervised by an adult at all times.",
          "Swimming pool: a shower before entry and proper swimwear are compulsory. Turf: only non-marking sports shoes are allowed; no metal studs.",
          "Smoking, alcohol, outside food and any unlawful activity are not allowed on the premises.",
          "The club is not responsible for loss of or damage to personal belongings or vehicles. Damage to club property caused by a guest may be charged to the booking holder.",
          "The club may use CCTV for safety. Photos or videos taken at the venue may be used for the club's promotion unless you tell staff otherwise.",
        ]],
        ["Privacy & General", [
          "Your name and phone number are used only to manage this booking and to send booking updates. They are not sold to third parties.",
          "The club may update these terms from time to time. Disputes are subject to the jurisdiction of the courts in Tirunelveli, Tamil Nadu.",
        ]],
      ];
      let ty = 90;
      let n = 1;
      sections.forEach(([title, items]) => {
        doc.font("Helvetica-Bold").fontSize(10).fillColor(GOLD).text(title.toUpperCase(), L, ty);
        ty = doc.y + 5;
        items.forEach((t) => {
          doc.font("Helvetica").fontSize(8.8).fillColor(INK).text(`${n++}.  ${t}`, L, ty, { width: W, lineGap: 1.5 });
          ty = doc.y + 5;
        });
        ty += 8;
      });
      doc.font("Helvetica-Bold").fontSize(8.5).fillColor(INK).text("By using this booking pass you agree to the terms above.", L, ty, { width: W });
      doc.fontSize(7.5).fillColor(MUTED).text(`Invoice ${d.invoiceNo}  |  Booking ${d.bookingRef}`, L, doc.page.height - 60, { width: W, align: "center" });
      doc.rect(0, doc.page.height - 8, doc.page.width, 8).fill(GOLD);
      border();
      doc.end();
    }
  });
}
