/** No consent banner (user order 2026-12-13): analytics and ad slots load
 * directly for every visitor. These exports are kept so existing imports
 * (components/adsterra.tsx) keep working unchanged.
 */
export const CONSENT_STORAGE_KEY = "fgt-cookie-consent";
export const CONSENT_CHANGE_EVENT = "fgt-consent-change";

export function consentRequired(): boolean {
  return false;
}

export function getConsent(): "accepted" | "declined" | null {
  return "accepted";
}

export function adsAllowed(): boolean {
  return true;
}
