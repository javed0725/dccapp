export const ADMISSION_WHATSAPP_LINKS_KEY = "admission_whatsapp_group_links";
export const ADMISSION_FACEBOOK_PAGE_KEY = "admission_facebook_page_url";

export function parseAdmissionWhatsappLinks(value?: string): Record<string, string> {
  if (!value) return {};

  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed).flatMap(([batchId, link]) =>
        typeof link === "string" && link.trim() ? [[batchId, link.trim()]] : [],
      ),
    );
  } catch {
    return {};
  }
}

export function isValidHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function getAdmissionReceiptLinks(settings: Record<string, string>, batchId: number) {
  const whatsappLinks = parseAdmissionWhatsappLinks(settings[ADMISSION_WHATSAPP_LINKS_KEY]);
  const whatsappCandidate = whatsappLinks[String(batchId)] ?? "";
  const facebookCandidate = settings[ADMISSION_FACEBOOK_PAGE_KEY]?.trim() ?? "";

  return {
    whatsappGroupUrl: isValidHttpsUrl(whatsappCandidate) ? whatsappCandidate : null,
    facebookPageUrl: isValidHttpsUrl(facebookCandidate) ? facebookCandidate : null,
  };
}
