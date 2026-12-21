import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { buildInvoicePdf, buildQrPng } from "../src/services/invoice";
import { qrCaption } from "../src/services/whatsappBooking";

const data = {
  invoiceNo: "PSRC/2026-27/00001", issuedOn: "21 Dec 2026", bookingRef: "POR-TUR-1001",
  qrToken: "POR-QR-POR-TUR-1001-ABCDEF123456", customerName: "Test Guest", customerPhone: "+919876543210",
  service: "TURF", date: "2026-12-22", slots: [{ label: "06:00 PM - 07:00 PM", resource: "Turf A" }],
  guests: 10, base: 1000, discount: 100, coupon: "NEW10", gst: 162, total: 1062, paid: 1062, balance: 0,
  paymentStatus: "PAID", paymentId: "pay_Test123",
};

test("invoice PDF and QR PNG are valid files", async () => {
  const pdf = await buildInvoicePdf(data);
  assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
  const png = await buildQrPng(data.qrToken);
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  if (process.env.WRITE_SAMPLES) { writeFileSync(`${process.env.WRITE_SAMPLES}/invoice.pdf`, pdf); writeFileSync(`${process.env.WRITE_SAMPLES}/qr.png`, png); }
});

test("caption carries the reminders", () => {
  const t = qrCaption(data);
  assert.match(t, /Arrive 10 minutes early/);
  assert.match(t, /POR-TUR-1001/);
});
