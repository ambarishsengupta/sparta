import { rgbToLab } from '@sparta/taxonomy';
import { seasonFor } from '@sparta/rules';
import type { Ctx, Item, Slot } from '@sparta/rules';
import type { Occasion } from '@sparta/taxonomy';
import { GUIDE_LOOKS, GUIDE_PIECES } from './demo-guide-looks';
import type { GuideLook, GuidePiece, GuideSeason } from './demo-guide-looks';

/**
 * Outfit scores from the Sparta Outfit Guide: "match the look, slot by slot" (no-login demo only; pure functions, no React).
 *
 *  1. A reference look from the guide is worth 100.
 *  2. For each slot of that look, take the outfit's piece in the same slot.
 *  3. closeness = 0.6 x shape + 0.4 x colour.
 *     shape  = 1 when the guide piece and the outfit piece have the same sub-type, otherwise 0.4.
 *     colour = max(0, 1 - dE / 100), dE = CIE76 distance in CIELAB between the guide piece's colour and the outfit piece's colour (Item.rgb).
 *  4. score = round(100 x the average closeness over the look's slots); the outfit's score is its best over the candidate looks.
 *
 * Shape uses sub-type only. The slide's "look embedding from garment model v2 refines shape" is OFF in this demo: that model is trained on
 * H&M data and is not built (models.manifest.json: status "not-built"; H&M written approval is pending), so nothing here loads or calls it.
 * The colours of the guide's pieces are approximate sRGB values chosen by colour name (see demo-guide-looks.ts), not measured from photographs.
 */
export const SHAPE_SAME = 1;
export const SHAPE_DIFFERENT = 0.4;
export const SHAPE_WEIGHT = 0.6;
export const COLOUR_WEIGHT = 0.4;
export const GARMENT_MODEL_NOTE = 'Shape uses sub-type only; the garment-model refinement is off in this demo.';
export const NO_PIECE = 'No piece in this slot';

const SLOT_ORDER: readonly Slot[] = ['top', 'bottom', 'layer', 'footwear', 'accessory'];
export type Pieces = Record<Slot, Item | null>;

export interface SlotMatch {
  slot: Slot;
  /** The outfit's piece in this slot; null when the outfit leaves it empty (the slot then scores 0). */
  ownName: string | null;
  /** The guide piece used for this slot (when the look lists two pieces in a slot, the closer one). */
  guideName: string;
  guideCode: string;
  shape: number;
  sameSubType: boolean;
  /** CIE76, one decimal; null for an empty slot. */
  deltaE: number | null;
  colour: number;
  /** Two decimals. */
  closeness: number;
  /** The unrounded closeness the score is worked from. */
  exact: number;
  note: string | null;
}
export interface LookMatch { look: GuideLook; score: number; slots: SlotMatch[] }
export interface GuideScore extends LookMatch { rule: string; candidates: number; seasonUsed: GuideSeason | null }

const SETTINGS: Record<Occasion, readonly string[]> = {
  Work: ['WORK'], Formal: ['FORMAL'], Sport: ['SPORT'], Casual: ['CASUAL'], Date: ['DATE'], Travel: ['TRAVEL'], Party: ['SMART CASUAL', 'DATE'],
};
/** The guide's page 2, in short words. */
const RULES: Partial<Record<Occasion, string>> = {
  Work: 'Setting rule (guide): shirts or polos with chinos or trousers and closed shoes.',
  Formal: 'Setting rule (guide): tailored trousers, formal footwear and a blazer.',
  Sport: 'Setting rule (guide): performance clothing and activity-appropriate sneakers.',
};
export const ruleFor = (occasion: Occasion): string => RULES[occasion] ?? 'No extra rule in the guide for this setting.';

/** The app's Spring has no looks of its own in the guide: it uses the guide's FALL looks (the guide's FALL is the app's Autumn). */
export const guideSeasonOf = (ctx: Ctx): GuideSeason => {
  const s = seasonFor(ctx.date, ctx.hemisphere);
  return s === 'Spring' ? 'Autumn' : s;
};

/** Looks whose setting matches the occasion, preferring the current season's; every look of the setting when none is in season. */
export function lookCandidates(ctx: Ctx): { looks: GuideLook[]; season: GuideSeason | null } {
  const settings = SETTINGS[ctx.occasion];
  const all = GUIDE_LOOKS.filter((l) => settings.includes(l.setting));
  const season = guideSeasonOf(ctx);
  const inSeason = all.filter((l) => l.seasons.includes(season));
  return inSeason.length > 0 ? { looks: inSeason, season } : { looks: all, season: null };
}

const labOf = (rgb: readonly [number, number, number]) => rgbToLab(rgb[0], rgb[1], rgb[2]);
/** CIE76: the straight distance between two CIELAB colours. */
export function deltaE76(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  const [l1, a1, b1] = labOf(a);
  const [l2, a2, b2] = labOf(b);
  return Math.sqrt((l1 - l2) ** 2 + (a1 - a2) ** 2 + (b1 - b2) ** 2);
}
const round = (v: number, places: number): number => Math.round(v * 10 ** places) / 10 ** places;

function pairCloseness(g: GuidePiece, own: Item): { shape: number; same: boolean; dE: number; colour: number; exact: number } {
  const same = g.subType !== null && g.subType === own.subType; // a guide piece with no sub-type (sunglasses) never matches on shape
  const shape = same ? SHAPE_SAME : SHAPE_DIFFERENT;
  const dE = deltaE76(g.rgb, own.rgb);
  const colour = Math.max(0, 1 - dE / 100);
  return { shape, same, dE, colour, exact: SHAPE_WEIGHT * shape + COLOUR_WEIGHT * colour };
}

/** One look against an outfit: per look slot the closeness, then the score. Slots the outfit fills but the look lacks are not counted. */
export function scoreAgainst(look: GuideLook, pieces: Pieces): LookMatch {
  const bySlot = new Map<Slot, GuidePiece[]>();
  for (const code of look.pieces) {
    const g = GUIDE_PIECES[code];
    if (g) bySlot.set(g.slot, [...(bySlot.get(g.slot) ?? []), g]);
  }
  const slots: SlotMatch[] = [];
  for (const slot of SLOT_ORDER) {
    const guide = bySlot.get(slot);
    if (!guide) continue;
    const own = pieces[slot];
    if (!own) {
      const g = guide[0]!;
      slots.push({ slot, ownName: null, guideName: g.name, guideCode: g.code, shape: 0, sameSubType: false, deltaE: null, colour: 0, closeness: 0, exact: 0, note: NO_PIECE });
      continue;
    }
    let best: { g: GuidePiece; r: ReturnType<typeof pairCloseness> } | null = null;
    for (const g of guide) {
      const r = pairCloseness(g, own);
      if (!best || r.exact > best.r.exact) best = { g, r };
    }
    const { g, r } = best!;
    slots.push({ slot, ownName: own.name, guideName: g.name, guideCode: g.code, shape: r.shape, sameSubType: r.same, deltaE: round(r.dE, 1), colour: round(r.colour, 2), closeness: round(r.exact, 2), exact: r.exact, note: null });
  }
  const mean = slots.length === 0 ? 0 : slots.reduce((a, s) => a + s.exact, 0) / slots.length;
  return { look, score: Math.round(100 * mean), slots };
}

const memo = new Map<string, GuideScore>();
const keyOf = (pieces: Pieces, ctx: Ctx, season: GuideSeason): string => `${SLOT_ORDER.map((s) => pieces[s]?.id ?? '-').join('|')}#${ctx.occasion}#${season}`;

/** The best look for these pieces: the highest score over the candidate looks, ties to the lowest look id; with the setting rule text. */
export function guideScore(pieces: Pieces, ctx: Ctx): GuideScore {
  const season = guideSeasonOf(ctx);
  const key = keyOf(pieces, ctx, season);
  const hit = memo.get(key);
  if (hit) return hit;
  const { looks, season: seasonUsed } = lookCandidates(ctx);
  let best: LookMatch | null = null;
  for (const look of looks) {
    const m = scoreAgainst(look, pieces);
    if (!best || m.score > best.score || (m.score === best.score && look.id < best.look.id)) best = m;
  }
  if (!best) throw new Error(`The guide has no looks for ${ctx.occasion}`); // loud, never a quiet zero
  const out: GuideScore = { ...best, rule: ruleFor(ctx.occasion), candidates: looks.length, seasonUsed };
  memo.set(key, out);
  return out;
}

/** The formula line for the explanation: "Score = 100 × average closeness = 100 × (0.94 + 0.72) / 2 = 83". */
export function formulaText(m: LookMatch): string {
  const parts = m.slots.map((s) => s.closeness.toFixed(2)).join(' + ');
  return `Score = 100 × average closeness = 100 × (${parts}) / ${m.slots.length} = ${m.score}`;
}
