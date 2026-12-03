import { colourFamily, hexToRgb, isCategory, isSubType } from '@sparta/taxonomy';
import { THIRD_PARTY_DEMO_SOURCE } from './catalogue';
import type { CatalogueItem } from './catalogue';
import { SIZES, occasionsOf, seasonsOf } from './demo-hm';
import { thirdPartyDemoItems } from './pilot-config';

/**
 * THIRD-PARTY BRAND ITEMS FOR THE LOCAL DEMO (2026-12-03). The start script (`start-demo.sh --3p`) reads the local `3Pimages/catalogue.json` and puts a compact,
 * git-ignored list into the build environment; with no list everything here is empty. The photos are served by /3p-image/<slug> from the same local folder.
 * Nothing third-party is stored in the repository. Prices are what each shop showed when the photos were collected, in the shop's own currency.
 */
const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;
const HEX = /^#[0-9a-f]{6}$/i;
const CURRENCY = /^[A-Z]{3}$/;
const text = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim().slice(0, max) : null);

/** `[[slug, brand, name, colour, category, subType, hex, price, currency, productUrl], ...]`. A row that is not exactly that (a slug of lower-case letters, digits and hyphens, a known category and
 * sub-type, a #RRGGBB colour) is dropped; a bad price gives no price, a link that is not https gives no link, and bad JSON gives an empty list. */
export function parseThirdPartyItems(raw: string | null): CatalogueItem[] {
  let rows: unknown;
  try { rows = raw === null ? [] : JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(rows)) return [];
  const seen = new Set<string>();
  return rows.flatMap((r: unknown): CatalogueItem[] => {
    if (!Array.isArray(r) || r.length !== 10) return [];
    const [slug, brandRaw, nameRaw, colourRaw, category, subType, hexRaw, price, currency, url] = r as unknown[];
    const brand = text(brandRaw, 60); const name = text(nameRaw, 120); const colour = text(colourRaw, 60);
    if (typeof slug !== 'string' || !SLUG.test(slug) || seen.has(slug) || brand === null || name === null || !isCategory(category) || !isSubType(category, subType)) return [];
    if (typeof hexRaw !== 'string' || !HEX.test(hexRaw)) return [];
    seen.add(slug);
    const hex = hexRaw.toUpperCase();
    const family = colourFamily(...hexToRgb(hex));
    const priced = typeof price === 'number' && Number.isFinite(price) && price > 0 && typeof currency === 'string' && CURRENCY.test(currency);
    const shown = colour !== null && !name.toLowerCase().includes(colour.toLowerCase()) ? `${name} - ${colour}` : name;
    return [{
      id: `3p-${slug}`, name: shown.slice(0, 120), brand, category, subType, hex, colourFamily: family, fit: null, pattern: null, material: null,
      seasons: seasonsOf(category, subType), occasions: occasionsOf(subType, family), sizes: SIZES[category] ?? [],
      price: priced ? price : null, currency: priced ? currency : null, productUrl: typeof url === 'string' && url.startsWith('https://') ? url : '', sku: slug, source: THIRD_PARTY_DEMO_SOURCE,
    }];
  });
}

export const THIRD_PARTY_ITEMS: readonly CatalogueItem[] = parseThirdPartyItems(thirdPartyDemoItems());
