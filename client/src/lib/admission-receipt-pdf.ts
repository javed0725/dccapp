import { jsPDF } from "jspdf";
import { getAdmissionReceiptContactNumbers } from "@/lib/admission-receipt";

export type AdmissionReceiptPdfData = {
  name: string;
  studentCustomId: string | null;
  id: number;
  batchName: string;
  academicGroup: string | null;
  school: string | null;
  shift: string | null;
  admissionDate: string | null;
  admittingTeacher: string;
  whatsappGroupUrl: string | null;
  facebookPageUrl: string | null;
  contactNumbers?: string[];
  coachingAddress?: string | null;
};

export type AdmissionReceiptQrImages = {
  whatsapp: string | null;
  facebook: string | null;
};

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short" });
}

function drawField(
  pdf: jsPDF,
  label: string,
  value: string,
  x: number,
  y: number,
  width: number,
  height: number,
  compact = false,
) {
  pdf.setDrawColor(220, 228, 238);
  pdf.setFillColor(248, 250, 252);
  pdf.roundedRect(x, y, width, height, 1, 1, "FD");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(compact ? 5.2 : 6.2);
  pdf.setTextColor(100, 116, 139);
  pdf.text(label.toUpperCase(), x + 2, y + (compact ? 2.1 : 2.6));

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(compact ? 7 : 8.4);
  pdf.setTextColor(23, 32, 51);
  const lines = pdf.splitTextToSize(value || "—", width - 4).slice(0, compact ? 1 : 2);
  pdf.text(lines, x + 2, y + (compact ? 5.4 : 5.8));
}

function drawQrCard(
  pdf: jsPDF,
  options: {
    x: number;
    y: number;
    width: number;
    title: string;
    note: string;
    image: string | null;
    height: number;
  },
) {
  const { x, y, width, title, note, image, height } = options;
  pdf.setDrawColor(220, 228, 238);
  pdf.setFillColor(250, 251, 253);
  pdf.roundedRect(x, y, width, height, 1, 1, "FD");

  if (image) {
    const imageSize = height - 4;
    pdf.addImage(image, "PNG", x + 2, y + 2, imageSize, imageSize);
  }

  const textX = x + height;
  const textWidth = width - height - 2;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.2);
  pdf.setTextColor(36, 59, 99);
  pdf.text(pdf.splitTextToSize(title, textWidth).slice(0, 2), textX, y + height * 0.38);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(6.6);
  pdf.setTextColor(100, 116, 139);
  pdf.text(pdf.splitTextToSize(note, textWidth).slice(0, 2), textX, y + height * 0.7);
}

function drawReceiptCopy(
  pdf: jsPDF,
  data: AdmissionReceiptPdfData,
  qrImages: AdmissionReceiptQrImages,
  copyName: "Office Copy" | "Applicant Copy",
  y: number,
  x: number,
  width: number,
  height: number,
  logoDataUrl?: string,
) {
  pdf.setFillColor(255, 255, 255);
  pdf.roundedRect(x, y, width, height, 1.5, 1.5, "F");
  pdf.setDrawColor(36, 59, 99);
  pdf.setLineWidth(0.45);
  pdf.roundedRect(x, y, width, height, 1.5, 1.5, "S");
  pdf.setFillColor(36, 59, 99);
  pdf.rect(x + 1, y + 1, width - 2, 1.1, "F");

  const centerX = x + width / 2;
  pdf.setFont("helvetica", "bold");
  const compact = copyName === "Office Copy";
  const brandFontSize = compact ? 12 : 16;
  const logoSize = compact ? 8 : 10;
  pdf.setFontSize(brandFontSize);
  pdf.setTextColor(24, 43, 75);
  const brandName = "Dynamic Coaching Center";
  const brandWidth = pdf.getTextWidth(brandName);
  const brandX = centerX - (logoSize + 2 + brandWidth) / 2;

  if (!compact && logoDataUrl) {
    pdf.setGState(pdf.GState({ opacity: 0.055 }));
    pdf.addImage(logoDataUrl, "JPEG", centerX - 31, y + 39, 62, 62);
    pdf.setGState(pdf.GState({ opacity: 1 }));
  }

  if (logoDataUrl) {
    pdf.addImage(logoDataUrl, "JPEG", brandX, y + (compact ? 2 : 3), logoSize, logoSize);
  }
  pdf.text(brandName, brandX + logoSize + 2, y + (compact ? 7.8 : 9.8));

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7);
  pdf.setTextColor(100, 116, 139);
  pdf.text("STUDENT ADMISSION RECEIPT", centerX, y + (compact ? 10.3 : 12.2), { align: "center" });

  const badgeWidth = copyName === "Applicant Copy" ? 33 : 27;
  pdf.setDrawColor(36, 59, 99);
  pdf.setLineWidth(0.25);
  const badgeY = y + (compact ? 11.7 : 14.1);
  pdf.roundedRect(centerX - badgeWidth / 2, badgeY, badgeWidth, compact ? 4.2 : 5.2, 2.4, 2.4, "S");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7);
  pdf.setTextColor(36, 59, 99);
  pdf.text(copyName, centerX, badgeY + (compact ? 2.9 : 3.5), { align: "center" });

  const innerX = x + 4;
  const gap = 4;
  const fieldWidth = (width - 8 - gap) / 2;
  const fields: Array<[string, string]> = [
    ["Student Name", data.name],
    ["Registration / ID", data.studentCustomId || String(data.id)],
    ["Class", data.batchName],
    ["Group", data.academicGroup || "Not specified"],
    ["School", data.school || "Not specified"],
    ["Shift / Batch", [data.shift, data.batchName].filter(Boolean).join(" · ")],
    ["Admission Date & Time", formatDateTime(data.admissionDate)],
    ["Admitting Teacher", data.admittingTeacher || "Not recorded"],
  ];
  const fieldHeight = compact ? 7.6 : 10.5;
  const rowStart = y + (compact ? 17.3 : 22);
  const rowGap = compact ? 9.1 : 11;

  fields.forEach(([label, value], index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    drawField(
      pdf,
      label,
      value,
      innerX + column * (fieldWidth + gap),
      rowStart + row * rowGap,
      fieldWidth,
      fieldHeight,
      compact,
    );
  });

  if (copyName === "Applicant Copy") {
    const qrY = y + 73;
    const qrGap = 4;
    const qrWidth = (width - 8 - qrGap) / 2;
    const qrHeight = 31;
    drawQrCard(pdf, {
      x: innerX,
      y: qrY,
      width: qrWidth,
      height: qrHeight,
      title: "Join Class WhatsApp Group",
      note: !data.whatsappGroupUrl
        ? "No WhatsApp group link is set for this class."
        : qrImages.whatsapp
          ? "Scan to join your class group"
          : "QR unavailable. Ask the office for the invite.",
      image: qrImages.whatsapp,
    });
    drawQrCard(pdf, {
      x: innerX + qrWidth + qrGap,
      y: qrY,
      width: qrWidth,
      height: qrHeight,
      title: "Official Facebook Page",
      note: !data.facebookPageUrl
        ? "Facebook page link is not configured."
        : qrImages.facebook
          ? "Scan to visit our official page"
          : "QR unavailable. Ask the office for the page link.",
      image: qrImages.facebook,
    });
  }

  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(0.2);
  if (copyName === "Applicant Copy") {
    const footerY = y + height - 21;
    pdf.line(x + 4, footerY, x + width - 4, footerY);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(23, 32, 51);
    const contactNumbers = getAdmissionReceiptContactNumbers(data.contactNumbers);
    const contactLine = contactNumbers.length
      ? `Contact: ${contactNumbers.join(" · ")}`
      : "Contact: Please contact the coaching center office.";
    pdf.text(pdf.splitTextToSize(contactLine, width - 8).slice(0, 1), x + 4, footerY + 3.8);
    const addressLine = data.coachingAddress?.trim()
      ? `Address: ${data.coachingAddress.trim().replace(/\s*\n\s*/g, ", ")}`
      : "Address: Khotija Bhavan, Opposite to Bhumi Office (Lane beside Shahid Computer), Jaldi, Banshkhali, Chattogram";
    pdf.setFontSize(8);
    pdf.text(pdf.splitTextToSize(addressLine, width - 8).slice(0, 2), x + 4, footerY + 8.2);
    pdf.setFontSize(6.2);
    pdf.setTextColor(51, 65, 85);
    pdf.text(`Dynamic Coaching Center · Receipt ${data.id}`, centerX, y + height - 2.3, { align: "center" });
  } else {
    pdf.line(x + 4, y + height - 5.5, x + width - 4, y + height - 5.5);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(5.2);
    pdf.setTextColor(100, 116, 139);
    pdf.text("Dynamic Coaching Center | Office record", centerX, y + height - 2.7, { align: "center" });
  }
}

export function buildAdmissionReceiptPdf(
  data: AdmissionReceiptPdfData,
  qrImages: AdmissionReceiptQrImages,
  logoDataUrl?: string,
) {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a5", compress: true });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const marginX = 6;
  const cardWidth = pageWidth - marginX * 2;
  const topY = 4;
  const copyGap = 4;
  const printableHeight = 202;
  const copyHeight = printableHeight - copyGap;
  const officeHeight = copyHeight / 3;
  const applicantHeight = copyHeight * 2 / 3;
  const firstY = topY;
  const cutY = firstY + officeHeight + copyGap / 2;
  const secondY = firstY + officeHeight + copyGap;

  drawReceiptCopy(pdf, data, qrImages, "Office Copy", firstY, marginX, cardWidth, officeHeight, logoDataUrl);

  drawReceiptCopy(pdf, data, qrImages, "Applicant Copy", secondY, marginX, cardWidth, applicantHeight, logoDataUrl);

  pdf.setDrawColor(148, 163, 184);
  pdf.setLineWidth(0.25);
  for (let dashX = marginX; dashX < pageWidth - marginX; dashX += 2.6) {
    if (Math.abs(dashX + 0.6 - pageWidth / 2) < 6) continue;
    pdf.line(dashX, cutY, Math.min(dashX + 1.25, pageWidth - marginX), cutY);
  }
  pdf.setDrawColor(71, 85, 105);
  pdf.setLineWidth(0.35);
  pdf.circle(pageWidth / 2 - 2, cutY - 0.8, 1, "S");
  pdf.circle(pageWidth / 2 - 2, cutY + 0.8, 1, "S");
  pdf.line(pageWidth / 2 - 1.2, cutY - 0.2, pageWidth / 2 + 3.2, cutY + 1.8);
  pdf.line(pageWidth / 2 - 1.2, cutY + 0.2, pageWidth / 2 + 3.2, cutY - 1.8);

  pdf.setProperties({
    title: `Admission receipt - ${data.name}`,
    subject: "Dynamic Coaching Center student admission receipt",
    creator: "Dynamic Coaching Center",
  });
  return pdf;
}

export function downloadAdmissionReceiptPdf(
  data: AdmissionReceiptPdfData,
  qrImages: AdmissionReceiptQrImages,
  logoDataUrl?: string,
) {
  const pdf = buildAdmissionReceiptPdf(data, qrImages, logoDataUrl);
  const safeName = data.name
    .normalize("NFKD")
    .replace(/[^\w-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "student";
  pdf.save(`admission-receipt-${safeName}-${data.id}.pdf`);
}
