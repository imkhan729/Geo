/** Consent gating for advertising.
 *
 * EEA/UK visitors (detected by timezone — deliberately over-inclusive, the safe
 * direction) only get ad slots after pressing Accept on the cookie banner.
 * Everywhere else ads load without waiting for the banner. Declining means no
 * ad slots render at all in consent regions.
 */
export const CONSENT_STORAGE_KEY = "fgt-cookie-consent";
export const CONSENT_CHANGE_EVENT = "fgt-consent-change";

const CONSENT_TZ = /^(Europe\/|Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe))/;

export function consentRequired(): boolean {
  try {
    return CONSENT_TZ.test(Intl.DateTimeFormat().resolvedOptions().timeZone || "");
  } catch {
    return true; // unknown timezone: gate, the safe direction
  }
}

export function getConsent(): "accepted" | "declined" | null {
  try {
    const v = localStorage.getItem(CONSENT_STORAGE_KEY);
    return v === "accepted" || v === "declined" ? v : null;
  } catch {
    return null;
  }
}

export function adsAllowed(): boolean {
  if (!consentRequired()) return true;
  return getConsent() === "accepted";
}
