import { colourFamily, isCategory, isPattern, isSubType, rgbToHex } from '@sparta/taxonomy';
import type { Category, ColourFamily, Occasion, Pattern, Season, SubType } from '@sparta/taxonomy';
import type { Item } from '@sparta/rules';
import { HM_DEMO_SOURCE } from './catalogue';
import type { CatalogueItem } from './catalogue';
import { hmDemoArticles } from './pilot-config';

/**
 * H&M ARTICLES FOR THE NO-LOGIN DEMO (WO-0122, local only). The start script puts a generated, git-ignored list of about 200 articles into the build environment
 * (`start-demo.sh --no-login --hm`); with no list, everything here is empty and the demo is the synthetic one. Nothing H&M is stored in the repository.
 * The loader gives each article a finer sub-type (Jeans, Chinos, Joggers, Hoodie, Formal shoes), a pattern, and adds men's sport pieces. The 60-item wardrobe is built from a RECIPE of
 * sub-types and colour families (a hand-made mix, no sku or name in it); the 12-item thin wardrobe keeps the accounts-mode picker (demo-data.sh --hm) and shows what a thin wardrobe gets.
 */
export interface HmArticle { sku: string; name: string; category: Category; subType: SubType; rgb: [number, number, number] | null; pattern: Pattern }
const GREY: [number, number, number] = [110, 120, 130];
const byte = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 255;

/** The owner's demo rule of 2026-11-30, narrowed by the owner on 2026-12-03 (sneakers stay Sneakers): a Footwear article that is Boots and Black or Brown is shown as Formal shoes. Applied once, at parsing, so every screen sees the same sub-type. */
function formalIfDark(category: Category, subType: SubType, rgb: [number, number, number]): SubType {
  if (category !== 'Footwear' || subType !== 'Boots') return subType;
  const family = colourFamily(...rgb);
  return family === 'Black' || family === 'Brown' ? 'Formal shoes' : subType;
}

/** `[[sku, name, category, subType, r, g, b, pattern], ...]`; the pattern may be missing (7 values, an old file: Solid), else it must be a taxonomy Pattern. A row that is not exactly that (10-digit sku, known category and sub-type) is dropped, and bad JSON gives an empty list. */
export function parseHmArticles(raw: string | null): HmArticle[] {
  let rows: unknown;
  try { rows = raw === null ? [] : JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r: unknown): HmArticle[] => {
    if (!Array.isArray(r) || (r.length !== 7 && r.length !== 8)) return [];
    const [sku, name, category, subType, ...rest] = r as unknown[];
    const rgb = rest.slice(0, 3);
    const pattern = r.length === 8 ? rest[3] : 'Solid';
    if (!isPattern(pattern)) return [];
    if (typeof sku !== 'string' || !/^\d{10}$/.test(sku) || typeof name !== 'string' || name.trim() === '' || !isCategory(category) || !isSubType(category, subType)) return [];
    if (rgb.every((c) => c === null)) return [{ sku, name: name.slice(0, 120), category, subType, rgb: null, pattern }];
    if (!(byte(rgb[0]) && byte(rgb[1]) && byte(rgb[2]))) return [];
    return [{ sku, name: name.slice(0, 120), category, subType: formalIfDark(category, subType, [rgb[0], rgb[1], rgb[2]]), rgb: [rgb[0], rgb[1], rgb[2]], pattern }];
  });
}

export const SIZES: Partial<Record<Category, string[]>> = { Tops: ['S', 'M', 'L'], Outerwear: ['M', 'L'], Bottoms: ['30', '32', '34'], Footwear: ['8', '9', '10'] };
const PRICE: Partial<Record<Category, number>> = { Tops: 799, Bottoms: 1499, Footwear: 2999, Outerwear: 3999, Accessories: 899 };
const NEUTRAL_FAMILIES = ['White', 'Black', 'Navy', 'Grey'];
/** Soft occasion tags by sub-type (the engine's hard rules are separate). Sneakers get Work only in a neutral colour family (White, Black, Navy or Grey). */
export function occasionsOf(s: SubType, family: ColourFamily | null): Occasion[] {
  if (['Shirt', 'Polo', 'Chinos', 'Watch', 'Belt'].includes(s)) return ['Casual', 'Work', 'Date'];
  if (s === 'Trousers') return ['Work', 'Formal', 'Date'];
  if (['Formal shoes', 'Blazer', 'Tie'].includes(s)) return ['Work', 'Formal', 'Date', 'Party'];
  if (s === 'Jeans') return ['Casual', 'Date', 'Travel', 'Party'];
  if (s === 'Joggers' || s === 'Hoodie') return ['Casual', 'Travel'];
  if (['Sports T-shirt', 'Track pants', 'Sports shorts', 'Track jacket'].includes(s)) return ['Sport'];
  if (s === 'Sneakers') return family !== null && NEUTRAL_FAMILIES.includes(family) ? ['Casual', 'Work', 'Travel', 'Sport'] : ['Casual', 'Travel', 'Sport'];
  return ['Casual', 'Travel'];
}
/** The seasons rule of demo-data.sh: Activewear all year, Outerwear Autumn and Winter, Shorts, Sandals and T-shirts Spring and Summer, the rest all year. */
export const seasonsOf = (c: Category, s: SubType): Season[] => (c === 'Activewear' ? ['All year'] : c === 'Outerwear' ? ['Autumn', 'Winter'] : ['Shorts', 'Sandals', 'T-shirt'].includes(s) ? ['Spring', 'Summer'] : ['All year']);
const familyOf = (a: HmArticle): ColourFamily | null => colourFamily(...(a.rgb ?? GREY));
const hexOf = (a: HmArticle): string => rgbToHex(...(a.rgb ?? GREY));

/** The picker's rows: `sku` and `source` make a tile show the photograph (the same rule as the signed-in catalogue). No product link (an empty address gives no "View at source"). */
export const hmCatalogue = (articles: readonly HmArticle[]): CatalogueItem[] => articles.map((a): CatalogueItem => ({
  id: `hm-${a.sku}`, name: a.name, brand: 'H&M', category: a.category, subType: a.subType, hex: hexOf(a), colourFamily: familyOf(a), fit: null, pattern: a.pattern, material: null,
  seasons: seasonsOf(a.category, a.subType), occasions: occasionsOf(a.subType, familyOf(a)), sizes: SIZES[a.category] ?? [], price: PRICE[a.category] ?? null, currency: PRICE[a.category] ? 'INR' : null,
  productUrl: '', sku: a.sku, source: HM_DEMO_SOURCE,
}));

export type HmItem = Item & { photoId: string; catalogueId: string };
// slot pattern of demo-data.sh: 1 Tops, 2 Bottoms, 3 Footwear, 4 Outerwear, 5 Accessories
const THIN = [1, 2, 3, 1, 2, 1, 3, 2, 1, 3, 2, 1];
const SLOTS: readonly Category[] = ['Tops', 'Bottoms', 'Footwear', 'Outerwear', 'Accessories'];

const sortedBySku = (xs: readonly HmArticle[]): HmArticle[] => [...xs].sort((a, b) => (a.sku < b.sku ? -1 : 1));

function itemOf(prefix: string, i: number, slot: number, a: HmArticle): HmItem {
  const rgb = a.rgb ?? GREY;
  return {
    id: `${prefix}-${String(i + 1).padStart(2, '0')}`, name: a.name, category: a.category, subType: a.subType, rgb, colourFamily: colourFamily(...rgb)!, pattern: a.pattern, seasons: seasonsOf(a.category, a.subType),
    occasions: occasionsOf(a.subType, familyOf(a)), condition: (i * 37 + slot * 11) % 85, favourite: i % 9 === 0, status: 'active', photoId: a.sku, catalogueId: `hm-${a.sku}`,
  };
}

/** The thin wardrobe's picker (the accounts-mode rule): by slot pattern, every 7th article of the category by sku. */
function wardrobe(prefix: string, pattern: number[], n: number, articles: readonly HmArticle[]): HmItem[] {
  const pool = (c: Category) => sortedBySku(articles.filter((a) => a.category === c));
  const used = new Map<Category, number>();
  return Array.from({ length: n }, (_, i) => {
    const category = SLOTS[pattern[i % pattern.length]! - 1]!;
    const from = pool(category);
    const j = used.get(category) ?? 0;
    used.set(category, j + 1);
    const a = from[(j * 7) % Math.max(from.length, 1)];
    return a ? [itemOf(prefix, i, pattern[i % pattern.length]!, a)] : [];
  }).flat();
}

/** One row of the recipe: take the first unused article (by sku) of the sub-type, in the colour family when given (any family when none is left), and, with `prefer`, one whose name has one of those words first. */
export interface RecipeRow { subType: SubType; family?: string; prefer?: string[] }
const rows = (subType: SubType, n: number, families: string[] = [], prefer?: string[]): RecipeRow[] => Array.from({ length: n }, (_, i): RecipeRow => ({ subType, family: families[i], prefer }));
/** The 60-item wardrobe: 20 tops, 5 sport pieces, 12 bottoms, 7 outerwear, 8 footwear, 8 accessories. A hand-made mix of sub-types and colour families; nothing H&M is named here. */
export const RICH_RECIPE: readonly RecipeRow[] = [
  ...rows('Shirt', 9), ...rows('T-shirt', 5), ...rows('Sweater', 3), ...rows('Hoodie', 2), ...rows('Cardigan', 1),
  ...rows('Sports T-shirt', 2), ...rows('Track pants', 1), ...rows('Sports shorts', 1), ...rows('Track jacket', 1),
  ...rows('Trousers', 4, ['Navy', 'Black', 'Grey', 'Beige']), ...rows('Chinos', 2), ...rows('Jeans', 4), ...rows('Joggers', 1), ...rows('Shorts', 1),
  ...rows('Blazer', 3, ['Navy', 'Black', 'Grey']), ...rows('Coat', 1), ...rows('Jacket', 3),
  ...rows('Formal shoes', 3, ['Brown', 'Brown', 'Black'], ['loafer', 'chelsea', 'boot', 'oxford', 'derby']), ...rows('Boots', 1), ...rows('Sneakers', 3, ['White', 'White', 'Navy']), ...rows('Sneakers', 1, [], ['runner']),
  ...rows('Belt', 5, ['Black', 'Black', 'Brown', 'Brown', 'Navy']), ...rows('Tie', 1), ...rows('Scarf', 1), ...rows('Cap', 1),
];

/** Builds a wardrobe from a recipe: no article twice, a row with no article left is skipped (its position still counts for the id). `skipped` says how many rows had none. */
export function recipeWardrobe(prefix: string, recipe: readonly RecipeRow[], articles: readonly HmArticle[]): { items: HmItem[]; skipped: number } {
  const left = sortedBySku(articles);
  const items: HmItem[] = [];
  recipe.forEach((row, i) => {
    const same = left.filter((a) => a.subType === row.subType);
    const inFamily = row.family ? same.filter((a) => familyOf(a) === row.family) : same;
    const pool = inFamily.length > 0 ? inFamily : same;
    const words = row.prefer ?? [];
    const a = pool.find((x) => words.some((w) => x.name.toLowerCase().includes(w))) ?? pool[0];
    if (!a) return;
    left.splice(left.indexOf(a), 1);
    items.push(itemOf(prefix, i, SLOTS.indexOf(a.category) + 1, a));
  });
  return { items, skipped: recipe.length - items.length };
}

export const hmWardrobes = (articles: readonly HmArticle[]): Record<string, HmItem[]> => (articles.length === 0 ? {} : {
  'H&M men\'s wardrobe (60 items)': recipeWardrobe('hm-rich', RICH_RECIPE, articles).items, 'H&M thin wardrobe (12 items)': wardrobe('hm-thin', THIN, 12, articles),
});

export const HM_ARTICLES: readonly HmArticle[] = parseHmArticles(hmDemoArticles());

/** A representative H&M photograph for an unlock suggestion (a sub-type and a colour family, no item): the same sub-type and colour when there is one, else the same sub-type; null with no H&M list. */
export function unlockPhotoId(subType: string, family: string | null | undefined, articles: readonly HmArticle[] = HM_ARTICLES): string | null {
  const same = articles.filter((a) => a.subType === subType);
  const exact = same.find((a) => a.rgb !== null && colourFamily(...a.rgb) === family);
  return (exact ?? same[0])?.sku ?? null;
}
