import { z } from "zod";

export const classCodeSchema = z.string().trim().regex(/^\d{4}$/, "Class code must be exactly 4 digits");
export const batchDetailsSchema = z.object({
  name: z.string().trim().min(1, "Batch name is required").max(100),
  classCode: z.preprocess((value) => value === "" ? null : value, classCodeSchema.nullable().optional()),
});
export const admissionFeeSchema = z.number().int("Use whole BDT amounts").min(0, "Admission fee cannot be negative").max(1000000, "Admission fee is too large");
export const ADMISSION_FEE_MONTH = "Admission Fee";

export class AdmissionInputError extends Error {}

// Include IDs from other batches and login names: both must remain globally unique.
export function nextAdmissionId(classCode: string | null | undefined, usedIds: Array<string | null | undefined>): string | null {
  if (!classCode) return null;
  classCodeSchema.parse(classCode);
  const pattern = new RegExp(`^${classCode}\\d{2}$`);
  const highest = usedIds.reduce((max, id) => id && pattern.test(id)
    ? Math.max(max, Number(id.slice(4))) : max, 0);
  return highest >= 99 ? null : `${classCode}${String(highest + 1).padStart(2, "0")}`;
}
