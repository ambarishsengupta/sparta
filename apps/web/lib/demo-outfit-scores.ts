import { hexToRgb } from '@sparta/taxonomy';
import { outfitProblems, rankedPool, usablePlacements } from '@sparta/rules';
import type { Ctx, Item, ItemId, Slot } from '@sparta/rules';
import type { CatalogueItem } from './catalogue';
import { guideScore } from './demo-guide-score';
import type { GuideScore } from './demo-guide-score';

/**
 * DEMO OUTFIT SCORES (no-login demo only). Every score is worked out from the Sparta Outfit Guide by lib/demo-guide-score.ts: the closest guide look,
 * slot by slot (sub-type for shape, CIELAB distance for colour; the colours of guide pieces are approximate, chosen by name). Deterministic: the same outfit gives the same score.
 * This file builds the #4 to #10 list and keeps the demo helpers for swaps.
 */
export const SLOT_ORDER: readonly Slot[] = ['top', 'bottom', 'layer', 'footwear', 'accessory'];
export type Pieces = Record<Slot, ItemId | null>;
export const MORE_COUNT = 7;
const BUY_TARGET = 2; // of the seven, up to this many are built with H&M pieces the user does not own

export const itemSetKey = (items: Pieces): string => Object.values(items).filter((id): id is string => id !== null).sort().join('+');

/** A signed change for the little note next to a score: a real minus sign, and nothing when nothing changed. */
export const deltaText = (d: number): string | null => (d === 0 ? null : d > 0 ? `+${d}` : `−${Math.abs(d)}`);

/* ------------------------------ ranks 4 to 10 ------------------------------ */

export interface MoreOutfit { id: string; items: Pieces }

/** The catalogue item as the engine reads an item; null when its colour is unknown. */
export function catalogueAsItem(c: CatalogueItem): Item | null {
  if (!c.colourFamily || !/^#[0-9a-f]{6}$/i.test(c.hex)) return null;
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
 * Order: the seven are sorted by their guide score, best first, once, when the list is built (ties keep the engine's order). Nothing caps them under card 3: a #4 to #10 outfit may score above it.
 */
export function buildMoreOutfits(own: readonly Item[], ctx: Ctx, topKeys: readonly string[], catalogue: readonly CatalogueItem[]): BuiltMore {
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

  // sorted by the real guide score, best first (a stable sort: ties keep the engine's order)
  const out: MoreOutfit[] = merged.map((m, i) => ({ m, i, score: guideScore(m.outfit, ctx).score })).sort((a, b) => b.score - a.score || a.i - b.i)
    .map(({ m }, i) => ({ id: `more-${i + 1}`, items: idsOf(m.outfit) }));
  const used2 = new Map<string, CatalogueItem>();
  for (const m of out) for (const id of Object.values(m.items)) { const c = id ? byCatalogueId.get(id) : undefined; if (c) used2.set(c.id, c); }
  return { outfits: out, catalogue: used2 };
}

/** The guide score of an outfit held as piece ids; an id that cannot be found counts as an empty slot. */
export function guideScoreOfIds(items: Pieces, ctx: Ctx, itemOf: (id: ItemId) => Item | undefined): GuideScore {
  return guideScore(Object.fromEntries(SLOT_ORDER.map((s) => [s, itemOf(items[s] ?? '') ?? null])) as Record<Slot, Item | null>, ctx);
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
