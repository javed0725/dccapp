import { jsPDF } from "jspdf";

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
) {
  pdf.setDrawColor(220, 228, 238);
  pdf.setFillColor(248, 250, 252);
  pdf.roundedRect(x, y, width, 8.5, 1, 1, "FD");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(5.2);
  pdf.setTextColor(100, 116, 139);
  pdf.text(label.toUpperCase(), x + 2, y + 2.4);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.2);
  pdf.setTextColor(23, 32, 51);
  const lines = pdf.splitTextToSize(value || "—", width - 4).slice(0, 2);
  pdf.text(lines, x + 2, y + 5.4);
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
  },
) {
  const { x, y, width, title, note, image } = options;
  pdf.setDrawColor(220, 228, 238);
  pdf.setFillColor(250, 251, 253);
  pdf.roundedRect(x, y, width, 22, 1, 1, "FD");

  if (image) {
    pdf.addImage(image, "PNG", x + 2, y + 2, 18, 18);
  }

  const textX = x + 22;
  const textWidth = width - 24;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(6.2);
  pdf.setTextColor(36, 59, 99);
  pdf.text(pdf.splitTextToSize(title, textWidth).slice(0, 2), textX, y + 7);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(5.8);
  pdf.setTextColor(100, 116, 139);
  pdf.text(pdf.splitTextToSize(note, textWidth).slice(0, 2), textX, y + 15);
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
) {
  pdf.setDrawColor(36, 59, 99);
  pdf.setLineWidth(0.45);
  pdf.roundedRect(x, y, width, height, 1.5, 1.5, "S");
  pdf.setFillColor(36, 59, 99);
  pdf.rect(x + 1, y + 1, width - 2, 1.1, "F");

  const centerX = x + width / 2;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.setTextColor(24, 43, 75);
  pdf.text("Dynamic Coaching Center", centerX, y + 8.5, { align: "center" });

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(6.2);
  pdf.setTextColor(100, 116, 139);
  pdf.text("STUDENT ADMISSION RECEIPT", centerX, y + 12.2, { align: "center" });

  const badgeWidth = copyName === "Applicant Copy" ? 33 : 27;
  pdf.setDrawColor(36, 59, 99);
  pdf.setLineWidth(0.25);
  pdf.roundedRect(centerX - badgeWidth / 2, y + 14.1, badgeWidth, 5.2, 2.4, 2.4, "S");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7);
  pdf.setTextColor(36, 59, 99);
  pdf.text(copyName, centerX, y + 17.6, { align: "center" });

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
  const rowStart = y + 22;
  const rowGap = 9.2;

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
    );
  });

  if (copyName === "Applicant Copy") {
    const qrY = y + 62;
    const qrGap = 4;
    const qrWidth = (width - 8 - qrGap) / 2;
    drawQrCard(pdf, {
      x: innerX,
      y: qrY,
      width: qrWidth,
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
  pdf.line(x + 4, y + height - 5.5, x + width - 4, y + height - 5.5);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(5.6);
  pdf.setTextColor(100, 116, 139);
  pdf.text("Dynamic Coaching Center | Keep this copy for your records", centerX, y + height - 2.7, {
    align: "center",
  });
}

export function buildAdmissionReceiptPdf(
  data: AdmissionReceiptPdfData,
  qrImages: AdmissionReceiptQrImages,
) {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a5", compress: true });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const marginX = 6;
  const cardWidth = pageWidth - marginX * 2;
  const cardHeight = 95;
  const firstY = 5.5;
  const cutY = firstY + cardHeight + 2.5;
  const secondY = firstY + cardHeight + 5;

  drawReceiptCopy(pdf, data, qrImages, "Office Copy", firstY, marginX, cardWidth, cardHeight);

  pdf.setDrawColor(148, 163, 184);
  pdf.setLineWidth(0.25);
  for (let dashX = marginX; dashX < pageWidth - marginX; dashX += 2.6) {
    pdf.line(dashX, cutY, Math.min(dashX + 1.25, pageWidth - marginX), cutY);
  }
  pdf.setFillColor(255, 255, 255);
  pdf.roundedRect(pageWidth / 2 - 12, cutY - 2, 24, 4, 1, 1, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(5.3);
  pdf.setTextColor(100, 116, 139);
  pdf.text("CUT HERE", pageWidth / 2, cutY + 1.2, { align: "center" });

  drawReceiptCopy(pdf, data, qrImages, "Applicant Copy", secondY, marginX, cardWidth, cardHeight);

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
) {
  const pdf = buildAdmissionReceiptPdf(data, qrImages);
  const safeName = data.name
    .normalize("NFKD")
    .replace(/[^\w-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "student";
  pdf.save(`admission-receipt-${safeName}-${data.id}.pdf`);
}
