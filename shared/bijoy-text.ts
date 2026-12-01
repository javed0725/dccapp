import { detectEncoding, toUnicode } from "@kovapdf/bijoy-unicode";

export function isLegacyBijoyText(value: string): boolean {
  if (!value.trim()) return false;
  const guess = detectEncoding(value);
  return guess.kind === "bijoy" && guess.confidence >= 0.45;
}

export function convertLegacyBijoyText(value: string): string {
  return toUnicode(value, { keepEnglish: true });
}
