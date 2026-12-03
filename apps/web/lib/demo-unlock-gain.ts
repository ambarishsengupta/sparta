import { categoryOfSubType, hexToRgb, referenceSwatch } from '@sparta/taxonomy';
import { rankedPool } from '@sparta/rules';
import type { Ctx, Item, UnlockSuggestion } from '@sparta/rules';
import type { CatalogueItem } from './catalogue';
import { guideScore } from './demo-guide-score';
import { DEMO_PER_SLOT } from './demo-outfit-scores';

/**
 * DEMO WARDROBE UNLOCK BY SCORE GAIN (no-login demo only; pure, no React).
 * The engine's unlock list says which pieces create the most NEW OUTFITS. Here each of its suggestions is tried as one invented item added to the active wardrobe,
 * the pool is built again with `rankedPool` (same `perSlot` as the outfit screen, and the same anchor when the view has one) and the best guide score of that pool is taken.
 * gain = that best score - today's best score (card 1 of the view). Computed once when a view starts, never on a render or a swap.
 *
 * The probe's id carries its sub-type and colour family ("unlock-probe:Belt:Brown") instead of the plain "unlock-probe": the guide score is memoised by piece ids, so one shared id
 * would give the second suggestion the first one's scores. The same suggestion always has the same id, so a repeat of the same view reuses the memo correctly.
 *
 * Cost: the engine's unlock list is at most three suggestions (MAX_SUGGESTIONS, no option raises it), so at most three pools are built per view.
 */
/**
 * Most suggestions tried per view. The engine returns at most 3 (MAX_SUGGESTIONS; no option raises it), so this cap of 10 never bites.
 * Timing, 59-item H&M wardrobe, 2026-12-03, north, after rankAllTen of the same view (the guide-score memo is warm, as in the app), one run, all three suggestions per occasion:
 * Casual 198 ms, Date 88, Party 72, Work 52, Travel 108, Formal 9, Sport 4. The slowest is under 500 ms, so the candidates are not cut to 5.
 */
export const UNLOCK_CANDIDATES = 10;
/** The most lines shown. */
export const UNLOCK_SHOWN = 3;

export interface UnlockGain { suggestion: UnlockSuggestion; /** best guide score of the pool with the invented item */ best: number; /** best - today's best */ gain: number }
export interface UnlockGains { occasion: Ctx['occasion']; today: number; rows: UnlockGain[] }

/** Occasions and seasons the demo gives a sub-type (demo-hm.ts: from the catalogue row of that sub-type, the same colour family first); null when the catalogue has no article of the sub-type. */
function tagsFor(subType: string, family: string, catalogue: readonly CatalogueItem[]): Pick<Item, 'occasions' | 'seasons'> | null {
  const same = catalogue.filter((c) => c.subType === subType);
  const exact = same.find((c) => c.colourFamily === family);
  const row = exact ?? same[0];
  if (!row) return null;
  const occasions = !exact && subType === 'Sneakers' && !['White', 'Black', 'Navy', 'Grey'].includes(family) ? row.occasions.filter((o) => o !== 'Work') : row.occasions; // demo-hm.ts: Sneakers get Work only in a neutral colour family
  return { occasions: [...occasions], seasons: [...row.seasons] };
}

/** The invented item for one suggestion: that sub-type, the first reference swatch of the colour family, Solid, active, no condition, not a favourite. Null when the family has no swatch or the catalogue has no such sub-type. */
export function probeItem(e: UnlockSuggestion, catalogue: readonly CatalogueItem[]): Item | null {
  const swatch = referenceSwatch(e.colourFamily);
  const tags = tagsFor(e.subType, e.colourFamily, catalogue);
  const category = categoryOfSubType(e.subType);
  if (!swatch || !tags || !category) return null;
  return { id: `unlock-probe:${e.subType}:${e.colourFamily}`, name: `${e.colourFamily} ${e.subType}`, category, subType: e.subType, rgb: hexToRgb(swatch.hex), colourFamily: e.colourFamily, pattern: 'Solid', ...tags, condition: null, favourite: false, status: 'active' };
}

const bestOf = (items: readonly Item[], ctx: Ctx, anchor: string | undefined): number | null => {
  const ranked = rankedPool(items, ctx, { perSlot: DEMO_PER_SLOT, ...(anchor ? { anchor } : {}) });
  if ('missing' in ranked) return null;
  let best = -Infinity;
  for (const s of ranked.pool) best = Math.max(best, guideScore(s.outfit, ctx).score);
  return best === -Infinity ? null : best;
};

/** Every suggestion (at most UNLOCK_CANDIDATES) with the best score its invented item would give and the gain over `today` (card 1's score). A suggestion that cannot be tried has gain 0. */
export function unlockGains(own: readonly Item[], ctx: Ctx, suggestions: readonly UnlockSuggestion[], catalogue: readonly CatalogueItem[], today: number, anchor?: string): UnlockGains {
  const active = own.filter((i) => i.status === 'active');
  const rows = suggestions.slice(0, UNLOCK_CANDIDATES).map((suggestion): UnlockGain => {
    const probe = probeItem(suggestion, catalogue);
    const best = probe ? bestOf([...active, probe], ctx, anchor) : null;
    return { suggestion, best: best ?? today, gain: best === null ? 0 : best - today };
  });
  return { occasion: ctx.occasion, today, rows };
}

/** The lines to show: the largest gains above 0, at most three, ties in the engine's order (a stable sort). */
export const shownGains = (g: UnlockGains): UnlockGain[] => g.rows.map((r, i) => ({ r, i })).filter(({ r }) => r.gain > 0).sort((a, b) => b.r.gain - a.r.gain || a.i - b.i).slice(0, UNLOCK_SHOWN).map(({ r }) => r);

/** "Add a brown belt" (no article for a plural sub-type: "Add brown chinos"). */
export function gainLabel(e: UnlockSuggestion): string {
  const family = e.colourFamily.toLowerCase();
  const sub = e.subType.toLowerCase();
  const plural = sub.endsWith('s') && !sub.endsWith('ss');
  return plural ? `Add ${family} ${sub}` : `Add ${/^[aeiou]/.test(family) ? 'an' : 'a'} ${family} ${sub}`;
}
/** "Add a brown belt: best Work score 80 → 92 (+12)" */
export const gainText = (g: UnlockGains, r: UnlockGain): string => `${gainLabel(r.suggestion)}: best ${g.occasion} score ${g.today} → ${r.best} (+${r.gain})`;
export const NO_GAIN_TEXT = (occasion: string): string => `Nothing on the list raises your best ${occasion} score; your wardrobe already covers the guide's looks for this occasion.`;
