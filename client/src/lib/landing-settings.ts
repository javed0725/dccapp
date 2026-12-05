export const LANDING_ADDRESS_KEY = "landing_contact_address";

export const DEFAULT_LANDING_ADDRESS =
  "Khotija Bhavan, Opposite to Bhumi Office (Lane beside Shahid Computer), Jaldi, Banshkhali, Chattogram";

const PREVIOUS_DEFAULT_LANDING_ADDRESSES = [
  "Khotija Bhavan, Opposite of Land Office (Lane beside Shahid Computer) Jaldi, Banhskhali, Chattogram",
  "Khotija Bhavan, Opposite of Bhumi Office (Lane beside Shahid Computer), Jaldi, Banshkhali, Chattogram",
];

function normalizeAddress(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLocaleLowerCase();
}

export function getLandingAddress(value?: string | null): string {
  const address = value?.trim();
  if (!address) return DEFAULT_LANDING_ADDRESS;

  const normalizedAddress = normalizeAddress(address);
  return PREVIOUS_DEFAULT_LANDING_ADDRESSES.some(
    (previousAddress) => normalizeAddress(previousAddress) === normalizedAddress,
  )
    ? DEFAULT_LANDING_ADDRESS
    : address;
}
