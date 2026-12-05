export const ADMISSION_RECEIPT_CONTACT_NUMBERS = [
  { digits: "01814362956", display: "01814362956" },
  { digits: "8801869240029", display: "+880 1869-240029" },
  { digits: "8801642778554", display: "+880 1642-778554" },
] as const;

export function getAdmissionReceiptContactNumbers(numbers?: string[]): string[] {
  const availableDigits = new Set(
    (numbers ?? []).map((number) => number.replace(/\D/g, "")).filter(Boolean),
  );
  return ADMISSION_RECEIPT_CONTACT_NUMBERS
    .filter((contact) => availableDigits.has(contact.digits))
    .map((contact) => contact.display);
}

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
