import assert from "node:assert/strict";
import test from "node:test";
import QRCode from "qrcode";
import {
  ADMISSION_FACEBOOK_PAGE_KEY,
  ADMISSION_WHATSAPP_LINKS_KEY,
  getAdmissionReceiptLinks,
  isValidHttpsUrl,
  parseAdmissionWhatsappLinks,
} from "../client/src/lib/admission-links.js";
import { buildAdmissionReceiptPdf } from "../client/src/lib/admission-receipt-pdf.js";
import type { AdmissionReceiptData } from "../client/src/lib/admission-receipt.js";

test("uses the WhatsApp invite for the admitted batch and one global Facebook page", () => {
  const links = getAdmissionReceiptLinks({
    [ADMISSION_WHATSAPP_LINKS_KEY]: JSON.stringify({
      "9": "https://chat.whatsapp.com/class-nine",
      "10": "https://chat.whatsapp.com/class-ten",
    }),
    [ADMISSION_FACEBOOK_PAGE_KEY]: "https://www.facebook.com/dcoachingcenter",
  }, 9);

  assert.deepEqual(links, {
    whatsappGroupUrl: "https://chat.whatsapp.com/class-nine",
    facebookPageUrl: "https://www.facebook.com/dcoachingcenter",
  });
});

test("invalid saved links do not produce QR destinations", () => {
  assert.deepEqual(parseAdmissionWhatsappLinks("{invalid json"), {});
  assert.equal(isValidHttpsUrl("javascript:alert(1)"), false);
  assert.deepEqual(getAdmissionReceiptLinks({
    [ADMISSION_WHATSAPP_LINKS_KEY]: JSON.stringify({ "9": "http://chat.whatsapp.com/class-nine" }),
    [ADMISSION_FACEBOOK_PAGE_KEY]: "javascript:alert(1)",
  }, 9), {
    whatsappGroupUrl: null,
    facebookPageUrl: null,
  });
});

test("builds one A5 PDF with both receipt copies and QR images", async () => {
  const data: AdmissionReceiptData = {
    receiptId: "student-212-1700000000000",
    id: 212,
    batchId: 9,
    studentCustomId: "REG-212",
    name: "Arpita Acharjee",
    batchName: "Class 9",
    school: "Banshkhali Govt. Girls' High School",
    academicGroup: "Science",
    shift: "Morning",
    admissionDate: "2026-11-29T16:00:00.000Z",
    admittingTeacher: "Md Javed Iqbal",
    whatsappGroupUrl: "https://chat.whatsapp.com/class-nine",
    facebookPageUrl: "https://www.facebook.com/dcoachingcenter",
  };
  const qrImages = {
    whatsapp: await QRCode.toDataURL(data.whatsappGroupUrl!, { width: 128, margin: 1 }),
    facebook: await QRCode.toDataURL(data.facebookPageUrl!, { width: 128, margin: 1 }),
  };

  const pdf = buildAdmissionReceiptPdf(data, qrImages);
  assert.equal(pdf.getNumberOfPages(), 1);
  assert.ok(Math.abs(pdf.internal.pageSize.getWidth() - 148) < 0.2);
  assert.ok(Math.abs(pdf.internal.pageSize.getHeight() - 210) < 0.2);
  const output = new Uint8Array(pdf.output("arraybuffer") as ArrayBuffer);
  assert.equal(new TextDecoder().decode(output.slice(0, 5)), "%PDF-");
  assert.ok(output.length > 5000);
});
