import { detectEncoding, toUnicode } from "@kovapdf/bijoy-unicode";

const SCIENTIFIC_UNITS = new Set([
  "m", "cm", "mm", "km", "nm", "um", "μm", "µm",
  "s", "sec", "ms", "min", "h", "hr",
  "g", "kg", "mg", "hz", "khz", "mhz", "ghz",
  "v", "mv", "kv", "a", "ma", "j", "kj", "w", "kw",
  "n", "pa", "kpa", "bar", "atm", "k", "°c", "°f",
  "mol", "l", "ml", "t", "c", "f", "ω", "ohm", "ev",
  "rpm", "rad", "m/s", "km/h", "m/s2", "m/s²",
  "cm2", "cm²", "m2", "m²", "km2", "km²",
]);

const NUMBER_TOKEN = /^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const EQUATION = /(?:^|[^A-Za-z0-9])((?:[A-Za-z][A-Za-z0-9_]*|\d+(?:\.\d+)?)(?:\s*[=+\-*/^<>≤≥×÷]\s*(?:[A-Za-z][A-Za-z0-9_]*|\d+(?:\.\d+)?)(?:°[CF])?(?:[⁰¹²³⁴⁵⁶⁷⁸⁹])?)+)(?![A-Za-z0-9])/g;

export function isLegacyBijoyText(value: string): boolean {
  if (!value.trim()) return false;
  const guess = detectEncoding(value);
  return guess.kind === "bijoy" && guess.confidence >= 0.45;
}

function stripEdgePunctuation(token: string): string {
  return token
    .replace(/^[([{'"`]+/, "")
    .replace(/[)\]},;:!?'"`]+$/, "")
    .replace(/\.(?=$)/, "");
}

function isNumericToken(token: string): boolean {
  return NUMBER_TOKEN.test(stripEdgePunctuation(token));
}

function isKnownUnit(token: string): boolean {
  const unit = stripEdgePunctuation(token).toLowerCase();
  return SCIENTIFIC_UNITS.has(unit);
}

function isNumberWithUnit(token: string): boolean {
  const value = stripEdgePunctuation(token);
  const match = value.match(/^([+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?)(.+)$/);
  return !!match && SCIENTIFIC_UNITS.has(match[2].toLowerCase());
}

function convertTextRun(text: string): string {
  let previousTokenWasNumber = false;
  return text.split(/(\s+)/).map((token) => {
    if (!token || /^\s+$/.test(token)) return token;

    const numeric = isNumericToken(token);
    const unitAfterNumber = previousTokenWasNumber && isKnownUnit(token);
    previousTokenWasNumber = numeric;

    if (numeric || unitAfterNumber || isNumberWithUnit(token)) return token;

    const guess = detectEncoding(token);
    if (guess.kind !== "bijoy" || guess.confidence < 0.45) return token;
    return toUnicode(token, { keepEnglish: true });
  }).join("");
}

export function convertLegacyBijoyText(value: string): string {
  let result = "";
  let cursor = 0;
  EQUATION.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = EQUATION.exec(value)) !== null) {
    const equation = match[1];
    const index = match.index + match[0].length - equation.length;
    result += convertTextRun(value.slice(cursor, index));
    result += equation;
    cursor = index + equation.length;
  }

  return result + convertTextRun(value.slice(cursor));
}
