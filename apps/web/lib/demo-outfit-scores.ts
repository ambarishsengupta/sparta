import { hexToRgb } from '@sparta/taxonomy';
import { outfitProblems, rankedPool, usablePlacements } from '@sparta/rules';
import type { Ctx, Item, ItemId, Slot } from '@sparta/rules';
import type { CatalogueItem } from './catalogue';

/**
 * DEMO OUTFIT SCORES (no-login demo only). A preview of a later feature whose scores will come from the training catalogue:
 * every number here is made up by the rules below, never measured, and every rule is deterministic (the same outfit and the same swaps give the same score).
 */
export const SLOT_ORDER: readonly Slot[] = ['top', 'bottom', 'layer', 'footwear', 'accessory'];
export type Pieces = Record<Slot, ItemId | null>;

/** Used for a top card when the engine gives no percent. */
export const FALLBACK_SCORES: readonly number[] = [92, 87, 81];
const TOP_GAP = 3; // the top three are at least this far apart
const TOP_MAX = 99;
const TOP_MIN = 60; // keeps room under card 3 for seven more outfits that never go below the floor
export const MORE_FLOOR = 50;
export const MORE_COUNT = 7;
const BUY_TARGET = 2; // of the seven, up to this many are built with H&M pieces the user does not own

/** FNV-1a: a small stable hash, so a "random" step is the same every time for the same text. */
export function hashOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** 2, 3 or 4 points, fixed by the text. */
export const dropFor = (text: string): number => 2 + (hashOf(`drop|${text}`) % 3);
/** 3, 4 or 5 points, fixed by the text. */
export const raiseFor = (text: string): number => 3 + (hashOf(`raise|${text}`) % 3);

export const itemSetKey = (items: Pieces): string => Object.values(items).filter((id): id is string => id !== null).sort().join('+');

/** Rule 1: the scores of the top cards. Each starts at the engine's percent (or 92, 87, 81 when it gives none), is kept between 60 and 99, then is forced at least 3 below the card above it. */
export function topScores(percents: readonly (number | null)[]): number[] {
  const out: number[] = [];
  percents.forEach((p, i) => {
    const start = Math.min(TOP_MAX, Math.max(TOP_MIN, p ?? FALLBACK_SCORES[i] ?? FALLBACK_SCORES[FALLBACK_SCORES.length - 1]!));
    out.push(i === 0 ? start : Math.min(start, out[i - 1]! - TOP_GAP));
  });
  return out;
}

/** What a swap took off a top card, per slot: each swap away from the original piece costs 2 to 4 points on top of what was already taken; going back to the original gives that slot's points back. */
export type Penalties = Partial<Record<Slot, number>>;
export const totalPenalty = (p: Penalties | undefined): number => Object.values(p ?? {}).reduce((a, b) => a + b, 0);
export function nextPenalties(prev: Penalties | undefined, key: string, slot: Slot, newId: ItemId, original: Pieces, now: Pieces): Penalties {
  if (SLOT_ORDER.every((s) => now[s] === original[s])) return {};
  const next: Penalties = { ...(prev ?? {}) };
  if (now[slot] === original[slot]) delete next[slot];
  else next[slot] = (prev?.[slot] ?? 0) + dropFor(`${key}|${slot}|${newId}`);
  return next;
}
export const topScoreNow = (base: number, p: Penalties | undefined): number => base - totalPenalty(p);

/** A signed change for the little note next to a score: a real minus sign, and nothing when nothing changed. */
export const deltaText = (d: number): string | null => (d === 0 ? null : d > 0 ? `+${d}` : `−${Math.abs(d)}`);

/* ------------------------------ ranks 4 to 10 ------------------------------ */

export interface MoreOutfit { id: string; items: Pieces; stored: number }

/** The catalogue item as the engine reads an item; null when its colour is unknown. */
export function catalogueAsItem(c: CatalogueItem): Item | null {
  if (!c.colourFamily || !/^#[0-9A-Fa-f]{6}$/.test(c.hex)) return null;
  return { id: c.id, name: c.name, category: c.category, subType: c.subType, rgb: hexToRgb(c.hex), colourFamily: c.colourFamily, pattern: c.pattern, seasons: c.seasons, occasions: c.occasions, condition: null, favourite: false, status: 'active' };
}

const idsOf = (o: Record<Slot, Item | null>): Pieces => Object.fromEntries(SLOT_ORDER.map((s) => [s, o[s]?.id ?? null])) as Pieces;
/** The slot a catalogue item fills on its own (a Suit fills two and is left out here). */
const soloSlot = (item: Item, slot: Slot, occasion: Ctx['occasion']): boolean => usablePlacements(item, occasion).some((p) => p.length === 1 && p[0] === slot);

export interface BuiltMore { outfits: MoreOutfit[]; catalogue: ReadonlyMap<string, CatalogueItem> }

/**
 * Rule 2: seven more outfits for the occasion.
 *  - own: the best other combinations of the user's own wardrobe (the engine's own list of valid outfits, not the top three, each next pick the best one that reuses the fewest pieces);
 *  - buy: up to 2 outfits where one or two pieces of one of those are swapped for an H&M demo catalogue item the user does not own (same slot, matching sub-type first, the occasion tag must match, and the whole outfit must pass the hard rules);
 *  - if the catalogue gives fewer than 2, own combinations fill the rest, and if the wardrobe gives fewer than 7 in all, fewer are shown.
 * Scores: card 3's start score minus 2 to 4 for the first, then 2 to 4 less for each next one (the step is fixed by the outfit), never below 50 and always strictly falling.
 */
export function buildMoreOutfits(own: readonly Item[], ctx: Ctx, topKeys: readonly string[], card3Score: number, catalogue: readonly CatalogueItem[]): BuiltMore {
  const ranked = rankedPool(own.filter((i) => i.status === 'active'), ctx);
  const none: BuiltMore = { outfits: [], catalogue: new Map() };
  if ('missing' in ranked) return none;
  const taken = new Set(topKeys);
  const pool = [...ranked.pool].sort((a, b) => b.evaluation.score - a.evaluation.score || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)).filter((s) => !taken.has(itemSetKey(idsOf(s.outfit))));

  // own combinations, spread out: a piece already used by the top three or by an earlier pick costs 0.04
  const used = new Map<string, number>();
  for (const k of topKeys) for (const id of k.split('+')) used.set(id, (used.get(id) ?? 0) + 1);
  const chosen: { outfit: Record<Slot, Item | null>; base: number; key: string }[] = [];
  const left = [...pool];
  while (chosen.length < MORE_COUNT && left.length > 0) {
    let best = 0;
    let bestValue = -Infinity;
    left.forEach((s, i) => {
      const value = s.evaluation.score - 0.04 * s.ids.filter((id) => used.has(id)).length;
      if (value > bestValue) { best = i; bestValue = value; }
    });
    const [pick] = left.splice(best, 1);
    chosen.push({ outfit: pick!.outfit, base: pick!.evaluation.score, key: itemSetKey(idsOf(pick!.outfit)) });
    for (const id of pick!.ids) used.set(id, (used.get(id) ?? 0) + 1);
  }

  // outfits with H&M pieces: built on the best own picks, one piece changed (the first) and two pieces changed (the second)
  const ownSkus = new Set(own.map((i) => (i as { photoId?: string }).photoId).filter(Boolean));
  const shop = catalogue.flatMap((c) => { const item = catalogueAsItem(c); return item && !(c.sku && ownSkus.has(c.sku)) ? [{ c, item }] : []; }).sort((a, b) => (a.c.id < b.c.id ? -1 : 1));
  const byCatalogueId = new Map(catalogue.map((c) => [c.id, c]));
  const boughtFrom = new Set<string>();
  const buys: { outfit: Record<Slot, Item | null>; base: number; key: string }[] = [];
  const seen = new Set([...topKeys, ...chosen.map((c) => c.key)]);
  const lone = (o: Record<Slot, Item | null>, slot: Slot): boolean => o[slot] !== null && SLOT_ORDER.filter((s) => o[s]?.id === o[slot]!.id).length === 1;
  const replacements = (o: Record<Slot, Item | null>, slot: Slot) => {
    const now = o[slot]!;
    return shop.filter((s) => !boughtFrom.has(s.c.id) && s.c.occasions.includes(ctx.occasion) && soloSlot(s.item, slot, ctx.occasion))
      .sort((a, b) => Number(b.item.subType === now.subType) - Number(a.item.subType === now.subType) || (a.c.id < b.c.id ? -1 : 1)).slice(0, 12);
  };
  const SWAPPABLE: readonly Slot[] = ['top', 'bottom', 'footwear', 'layer', 'accessory'];
  for (const wanted of [1, 2]) {
    if (buys.length >= BUY_TARGET || shop.length === 0) break;
    search: for (const base of pool.slice(0, 40)) {
      const o = base.outfit;
      const slots = SWAPPABLE.filter((s) => lone(o, s));
      const tries: Slot[][] = wanted === 1 ? slots.map((s) => [s]) : slots.flatMap((a, i) => slots.slice(i + 1).map((b) => [a, b]));
      for (const set of tries) {
        const [a, b] = set as [Slot, Slot?];
        for (const first of replacements(o, a)) {
          for (const second of b ? replacements(o, b) : [null]) {
            const next = { ...o, [a]: first.item, ...(b && second ? { [b]: second.item } : {}) } as Record<Slot, Item | null>;
            const key = itemSetKey(idsOf(next));
            if (seen.has(key) || outfitProblems(next, ctx).length > 0) continue;
            seen.add(key);
            buys.push({ outfit: next, base: base.evaluation.score - 0.02 * wanted, key });
            boughtFrom.add(first.c.id);
            if (second) boughtFrom.add(second.c.id);
            break search;
          }
        }
      }
    }
  }
  const keep = Math.min(chosen.length, MORE_COUNT - buys.length);
  const merged = [...chosen.slice(0, keep), ...buys].sort((a, b) => b.base - a.base || (a.key < b.key ? -1 : 1));

  // demo scores: strictly falling, 2 to 4 apart, never below 50 and always below card 3
  const out: MoreOutfit[] = [];
  let prev = card3Score;
  merged.forEach((m, i) => {
    const step = dropFor(`more|${m.key}`);
    const stored = Math.max(MORE_FLOOR + (merged.length - 1 - i), prev - step);
    out.push({ id: `more-${i + 1}`, items: idsOf(m.outfit), stored });
    prev = stored;
  });
  const used2 = new Map<string, CatalogueItem>();
  for (const m of out) for (const id of Object.values(m.items)) { const c = id ? byCatalogueId.get(id) : undefined; if (c) used2.set(c.id, c); }
  return { outfits: out, catalogue: used2 };
}

/** What each #4 to #10 outfit shows: sorted by stored score (ties keep their order), every one at least 1 under the one above, the first under `ceiling` (card 3's score), none under 50. */
export function shownScores(list: readonly MoreOutfit[], ceiling: number): { outfit: MoreOutfit; shown: number }[] {
  const sorted = list.map((o, i) => ({ o, i })).sort((a, b) => b.o.stored - a.o.stored || a.i - b.i);
  let prev = ceiling;
  return sorted.map(({ o }) => { const shown = Math.max(MORE_FLOOR, Math.min(o.stored, prev - 1)); prev = shown; return { outfit: o, shown }; });
}

/** Put `newId` in `slot` of a #4 to #10 outfit and check the whole outfit with the engine's own check; null when it would break a rule. A piece that fills two slots leaves both first. */
export function swapMore(items: Pieces, slot: Slot, newId: ItemId, ctx: Ctx, itemOf: (id: ItemId) => Item | undefined): Pieces | null {
  const candidate = itemOf(newId);
  if (!candidate) return null;
  const base = Object.fromEntries(SLOT_ORDER.map((s) => [s, itemOf(items[s] ?? '') ?? null])) as Record<Slot, Item | null>;
  const replaced = base[slot];
  for (const placement of usablePlacements(candidate, ctx.occasion).filter((p) => p.includes(slot))) {
    const next = { ...base };
    for (const s of SLOT_ORDER) if (replaced && next[s]?.id === replaced.id) next[s] = null;
    for (const s of placement) next[s] = candidate;
    if (outfitProblems(next, ctx).length === 0) return idsOf(next);
  }
  return null;
}

/** The score change a swap in a #4 to #10 outfit makes: up 3 to 5 for a piece from the top three, down 2 to 4 for any other. */
export const moreChange = (outfitId: string, slot: Slot, newId: ItemId, fromTop: boolean): number =>
  (fromTop ? raiseFor : (t: string) => -dropFor(t))(`${outfitId}|${slot}|${newId}`);
