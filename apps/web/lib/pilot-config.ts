/// <reference types="node" />
/** Values the team sets for the deployment (FR-67). Both are public, set at build time, and empty by default: the About page then says so. */
const EMAIL = /^[^\s@<>"'\\]+@[^\s@<>"'\\]+\.[^\s@<>"'\\]+$/;

/** The sentence shown where the privacy contact address would be when the build has none (the About page and the vendor Account page say the same). */
export const CONTACT_NOT_SET = 'The privacy contact address is not configured in this build, so it cannot be shown here. Ask the person who invited you.';

/** The privacy contact address (NEXT_PUBLIC_CONTACT_EMAIL), or null when it is empty or not an email address. */
export function contactEmail(): string | null {
  const value = (process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '').trim();
  return value.length <= 254 && EMAIL.test(value) ? value : null;
}

/** The hosting region (NEXT_PUBLIC_HOSTING_REGION) as plain text, or null when it is empty. */
export function hostingRegion(): string | null {
  const value = [...(process.env.NEXT_PUBLIC_HOSTING_REGION ?? '')].filter((c) => c.charCodeAt(0) >= 0x20 && c.charCodeAt(0) !== 0x7f).join('').trim();
  return value === '' ? null : value.slice(0, 100);
}

/** The third-party brand items of the local demo (NEXT_PUBLIC_THIRD_PARTY_DEMO_ITEMS, start-demo.sh --3p): compact JSON made by workflow/demo/3p/load_3p_demo_catalog.py; null when empty (the usual case). */
export function thirdPartyDemoItems(): string | null {
  const value = process.env.NEXT_PUBLIC_THIRD_PARTY_DEMO_ITEMS ?? '';
  return value === '' ? null : value;
}

/** The H&M demo articles of the no-login mode (NEXT_PUBLIC_HM_DEMO_ARTICLES, WO-0122): compact JSON made by `load_hm_demo_catalog.py --json`, local demo only; null when empty (the usual case). */
export function hmDemoArticles(): string | null {
  const value = process.env.NEXT_PUBLIC_HM_DEMO_ARTICLES ?? '';
  return value === '' ? null : value;
}
