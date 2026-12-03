import { hexToRgb } from '@sparta/taxonomy';
import { outfitProblems, rankedPool, reasonsFor, usablePlacements } from '@sparta/rules';
import type { Ctx, Item, ItemId, Slot } from '@sparta/rules';
import type { CatalogueItem } from './catalogue';
import type { Card } from './suggestions-view-model';
import { guideScore } from './demo-guide-score';
import type { GuideScore } from './demo-guide-score';

/**
 * DEMO OUTFIT SCORES (no-login demo only). Every score is worked out from the Sparta Outfit Guide by lib/demo-guide-score.ts: the closest guide look,
 * the mean of its three closest guide looks (graded sub-type shape, CIELAB distance for colour, slot weights), plus pairing rules and formality rules, score version 2 ( the colours of guide pieces are approximate, chosen by name). Deterministic: the same outfit gives the same score.
 * This file ranks all ten outfits of a view (rankAllTen: the top three and #4 to #10, best guide score first) and keeps the demo helpers for swaps.
 */
export const SLOT_ORDER: readonly Slot[] = ['top', 'bottom', 'layer', 'footwear', 'accessory'];
export type Pieces = Record<Slot, ItemId | null>;
export const MORE_COUNT = 7;
/**
 * Candidates per slot the demo's outfit search keeps (the engine's default is 8). The largest of Infinity, 16, 12, 10 whose slowest occasion builds in at most 400 ms.
 * Measured on this Mac, 60-item H&M wardrobe, 2026-12-03, north, full rankAllTen, one fresh process per value, slowest occasion (Casual, pool size):
 * 8: 106 ms (3712); 10: 195 ms (7320); 12: 300 ms (11616); 16: 464 ms (17402); Infinity: 485 ms (18568). So 12.
 */
export const DEMO_PER_SLOT = 12;
const BUY_TARGET = 2; // of the seven, up to this many are built with H&M pieces the user does not own

export const itemSetKey = (items: Pieces): string => Object.values(items).filter((id): id is string => id !== null).sort().join('+');

/** A signed change for the little note next to a score: a real minus sign, and nothing when nothing changed. */
export const deltaText = (d: number): string | null => (d === 0 ? null : d > 0 ? `+${d}` : `−${Math.abs(d)}`);

/* ------------------------------ ranks 4 to 10 ------------------------------ */

type Scored = Exclude<ReturnType<typeof rankedPool>, { missing: string[] }>['pool'][number];

/** `reasons`: the engine's reasons for an own-wardrobe outfit as it was built (none for an outfit with H&M pieces, which the engine never scored; the screen drops them after a swap). */
export interface MoreOutfit { id: string; items: Pieces; reasons?: string[] }

/** The catalogue item as the engine reads an item; null when its colour is unknown. */
export function catalogueAsItem(c: CatalogueItem): Item | null {
  if (!c.colourFamily || !/^#[0-9a-f]{6}$/i.test(c.hex)) return null;
  return { id: c.id, name: c.name, category: c.category, subType: c.subType, rgb: hexToRgb(c.hex), colourFamily: c.colourFamily, pattern: c.pattern, seasons: c.seasons, occasions: c.occasions, condition: null, favourite: false, status: 'active' };
}

const idsOf = (o: Record<Slot, Item | null>): Pieces => Object.fromEntries(SLOT_ORDER.map((s) => [s, o[s]?.id ?? null])) as Pieces;
/** The slot a catalogue item fills on its own (a Suit fills two and is left out here). */
const soloSlot = (item: Item, slot: Slot, occasion: Ctx['occasion']): boolean => usablePlacements(item, occasion).some((p) => p.length === 1 && p[0] === slot);

export interface BuiltMore { outfits: MoreOutfit[]; catalogue: ReadonlyMap<string, CatalogueItem> }
/** The ten ranked outfits at the start of a view: `top` are the three cards (Card, built like the engine's), `more` is #4 to #10. */
export interface RankedTen extends BuiltMore { top: Card[]; poolSize: number; scored: number }

/* Every outfit of the pool is scored, no cut-off: DEMO_PER_SLOT is what keeps the slowest occasion of the 60-item H&M wardrobe under 400 ms. */
const byKey = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const sharedPieces = (a: readonly string[], b: readonly string[]): number => a.filter((id) => b.includes(id)).length;

/**
 * Rank all ten (no-login demo). With `anchor` (Complete the look) the pool holds only outfits that contain that item, and a buy outfit never replaces the anchor's slot or slots.
 *  1. Pool: the engine's valid outfits from the user's own wardrobe (`rankedPool`, with the anchor when there is one). Every one is scored with `guideScore`
 * *  2. Top three: the best three by guide score (ties: higher engine score, then the key). A candidate that shares more than 2 piece ids with a card already chosen is skipped;
 *     if that leaves fewer than three the limit is relaxed to 3 shared pieces, then removed. The three are built like the engine's cards (key, items, engine score, `reasonsFor`).
 *  3. #4 to #10: up to seven outfits, every one with a guide score no higher than card 3's, none of the top three: own combinations (a reused piece costs 0.04, as before) and up to 2 "buy" outfits
 *     (H&M catalogue pieces swapped in, built as before) that are kept only when they score no higher than card 3. Sorted by guide score, best first (ties keep the engine's order).
 *  Invariant: the ten guide scores, outfit 1 to #10, never go up. It is true by construction; a broken one throws (in every build, see the check at the end), it is never re-sorted away.
 * After this nothing re-sorts: a swap changes one outfit's score in place.
 */
export function rankAllTen(own: readonly Item[], ctx: Ctx, catalogue: readonly CatalogueItem[], perSlot: number = DEMO_PER_SLOT, anchor?: string): RankedTen | null {
  const ranked = rankedPool(own.filter((i) => i.status === 'active'), ctx, { perSlot, ...(anchor ? { anchor } : {}) });
  if ('missing' in ranked) return null;
  const anchorItem = ranked.anchor;
  const engineOrder = (a: Scored, b: Scored): number => b.evaluation.score - a.evaluation.score || byKey(a.key, b.key);
  const pool = [...ranked.pool].sort(engineOrder);
  const scoredPool = pool.map((s) => ({ s, guide: guideScore(s.outfit, ctx).score, key: itemSetKey(idsOf(s.outfit)) }));
  const byGuide = [...scoredPool].sort((a, b) => b.guide - a.guide || engineOrder(a.s, b.s));

  // top three, with the variety rule
  const top: typeof byGuide = [];
  for (const limit of [2, 3, Infinity]) {
    for (const c of byGuide) {
      if (top.length >= 3) break;
      if (top.includes(c) || top.some((t) => sharedPieces(t.s.ids, c.s.ids) > limit)) continue;
      top.push(c);
    }
  }
  top.sort((a, b) => b.guide - a.guide || engineOrder(a.s, b.s));
  const cap = top.length > 0 ? top[top.length - 1]!.guide : 100;
  const topKeys = top.map((t) => t.key);
  const cards: Card[] = top.map((t) => {
    const { reasons, ruleIds } = reasonsFor(t.s.evaluation, ctx);
    // with an anchor the engine puts its own reason first ("Built around your <name>", rule id ANCHOR); the text is the same as packages/rules/src/anchor.ts, which does not export it
    return { key: t.key, items: idsOf(t.s.outfit), score: t.s.evaluation.score, reasons: anchorItem ? [`Built around your ${anchorItem.name}`, ...reasons] : reasons, ruleIds: anchorItem ? ['ANCHOR', ...ruleIds] : ruleIds, saved: false, swaps: 0 };
  });

  // own combinations for #4 to #10, spread out: a piece already used by the top three or by an earlier pick costs 0.04
  const used = new Map<string, number>();
  for (const k of topKeys) for (const id of k.split('+')) used.set(id, (used.get(id) ?? 0) + 1);
  const chosen: { outfit: Record<Slot, Item | null>; base: number; key: string; reasons?: string[] }[] = [];
  const left = scoredPool.filter((c) => !topKeys.includes(c.key) && c.guide <= cap).map((c) => c.s);
  while (chosen.length < MORE_COUNT && left.length > 0) {
    let best = 0;
    let bestValue = -Infinity;
    left.forEach((s, i) => {
      const value = s.evaluation.score - 0.04 * s.ids.filter((id) => used.has(id)).length;
      if (value > bestValue) { best = i; bestValue = value; }
    });
    const [pick] = left.splice(best, 1);
    const { reasons } = reasonsFor(pick!.evaluation, ctx);
    chosen.push({ outfit: pick!.outfit, base: pick!.evaluation.score, key: itemSetKey(idsOf(pick!.outfit)), reasons: anchorItem ? [`Built around your ${anchorItem.name}`, ...reasons] : reasons });
    for (const id of pick!.ids) used.set(id, (used.get(id) ?? 0) + 1);
  }

  // outfits with H&M pieces: built on the best own picks, one piece changed (the first) and two pieces changed (the second); kept only when they score no higher than card 3
  const ownSkus = new Set(own.map((i) => (i as { photoId?: string }).photoId).filter(Boolean));
  const shop = catalogue.flatMap((c) => { const item = catalogueAsItem(c); return item && !(c.sku && ownSkus.has(c.sku)) ? [{ c, item }] : []; }).sort((a, b) => (a.c.id < b.c.id ? -1 : 1));
  const byCatalogueId = new Map(catalogue.map((c) => [c.id, c]));
  const boughtFrom = new Set<string>();
  const buys: { outfit: Record<Slot, Item | null>; base: number; key: string; reasons?: string[] }[] = [];
  const seen = new Set([...topKeys, ...chosen.map((c) => c.key)]);
  const lone = (o: Record<Slot, Item | null>, slot: Slot): boolean => o[slot] !== null && o[slot]!.id !== anchorItem?.id && SLOT_ORDER.filter((s) => o[s]?.id === o[slot]!.id).length === 1;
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
            if (guideScore(next, ctx).score > cap) continue; // a buy outfit that would outscore card 3 is not shown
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
  const merged = [...chosen.slice(0, keep), ...buys].sort((a, b) => b.base - a.base || byKey(a.key, b.key));

  // sorted by the real guide score, best first (a stable sort: ties keep the engine's order)
  const sorted = merged.map((m, i) => ({ m, i, score: guideScore(m.outfit, ctx).score })).sort((a, b) => b.score - a.score || a.i - b.i);
  const out: MoreOutfit[] = sorted.map(({ m }, i) => ({ id: `more-${i + 1}`, items: idsOf(m.outfit), ...(m.reasons ? { reasons: m.reasons } : {}) }));
  const used2 = new Map<string, CatalogueItem>();
  for (const m of out) for (const id of Object.values(m.items)) { const c = id ? byCatalogueId.get(id) : undefined; if (c) used2.set(c.id, c); }

  { // the invariant: the ten scores never go up (it throws in every build: eslint allows no NODE_ENV read here, and it holds by construction)
    const ten = [...top.map((t) => t.guide), ...sorted.map((x) => x.score)];
    ten.forEach((v, i) => { if (i > 0 && v > ten[i - 1]!) throw new Error(`Outfit ranking broke: score ${v} at position ${i + 1} is above ${ten[i - 1]} at position ${i} (${ten.join(', ')})`); });
  }
  return { top: cards, outfits: out, catalogue: used2, poolSize: pool.length, scored: scoredPool.length };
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
