export type AdmissionReceiptData = {
  receiptId: string;
  id: number;
  batchId: number;
  studentCustomId: string | null;
  name: string;
  batchName: string;
  school: string | null;
  academicGroup: string | null;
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

export function formatAdmissionDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
