import { colourFamily, rgbToLab } from '@sparta/taxonomy';
import { seasonFor } from '@sparta/rules';
import type { Ctx, Item, Slot } from '@sparta/rules';
import type { ColourFamily, Occasion } from '@sparta/taxonomy';
import { GUIDE_LOOKS, GUIDE_PIECES } from './demo-guide-looks';
import type { GuideLook, GuidePiece, GuideSeason } from './demo-guide-looks';

/**
 * Outfit scores from the Sparta Outfit Guide, version 2 (no-login demo only; pure functions, no React).
 *
 *  1. Per guide look and slot: closeness = 0.6 x shape + 0.4 x colour.
 *     shape  = SHAPE[a][b] (graded, symmetric, 1 for the same sub-type; pairs not listed 0.2; a guide piece with no sub-type 0.4).
 *     colour = max(0, 1 - dE / 100), dE = CIE76 distance in CIELAB between the guide piece's colour and the outfit piece's colour.
 *  2. Look match = sum(weight x closeness) / sum(weight) over the look's counted slots: top 0.25, bottom 0.25, layer 0.2, footwear 0.2, belt 0.1.
 *     The belt slot counts only when the look has a Belt. An empty look slot scores 0 (a missing belt scores 0.5).
 *  3. The outfit's look match is the mean of its three best look matches (unrounded).
 *  4. Score = clamp(0, 100, round(100 x look match) + P1 + P2 + P3 - F1 - F2): pairing rules counted from the guide itself (belt and shoes, contrast,
 *     accent colours) and a formality fit. Every part is a field of the result so the explanation can show it.
 *
 * INVARIANT: score equals the clamped sum of the shown parts (lookPoints + the points of every entry of `parts`); `partsTotal` is that sum and the demo's check script verifies it for every scored outfit.
 *
 * Shape uses sub-type only. The slide's "look embedding from garment model v2 refines shape" is OFF in this demo: that model is trained on
 * H&M data and is not built (models.manifest.json: status "not-built"; H&M written approval is pending), so nothing here loads or calls it.
 * The colours of the guide's pieces are approximate sRGB values chosen by colour name (see demo-guide-looks.ts), not measured from photographs.
 * Every count taken from the guide below (colour families, lightness, formality) therefore rests on those approximate colours.
 */
export const SHAPE_SAME = 1;
export const SHAPE_DIFFERENT = 0.4; // a guide piece with no sub-type (sunglasses and the like)
export const SHAPE_UNLISTED = 0.2; // two different sub-types that SHAPE does not list
export const SHAPE_CLOSE_FROM = 0.5; // the explanation says "close sub-type" from this shape up
export const SHAPE_WEIGHT = 0.6;
export const COLOUR_WEIGHT = 0.4;
export const BELT_MISSING_CLOSENESS = 0.5; // the look has a belt and the outfit has none
export const LOOKS_AVERAGED = 3;
export const GARMENT_MODEL_NOTE = 'Shape uses sub-type only; the garment-model refinement is off in this demo.';
export const NO_PIECE = 'No piece in this slot';
export const NO_BELT = "No belt (none of yours matches these shoes' colour)";

/** Slot weights of the look match. */
export const SLOT_WEIGHT: Readonly<Record<Slot, number>> = { top: 0.25, bottom: 0.25, layer: 0.2, footwear: 0.2, accessory: 0.1 };

/** Graded shape: how alike two sub-types are (symmetric; the same sub-type is 1; a pair not listed is SHAPE_UNLISTED). */
const SHAPE_PAIRS: readonly (readonly [string, string, number])[] = [
  // bottoms
  ['Trousers', 'Chinos', 0.85], ['Chinos', 'Jeans', 0.6], ['Trousers', 'Jeans', 0.5], ['Jeans', 'Joggers', 0.4], ['Chinos', 'Joggers', 0.35], ['Trousers', 'Joggers', 0.3],
  ['Joggers', 'Track pants', 0.85], ['Shorts', 'Sports shorts', 0.85], ['Track pants', 'Trousers', 0.2],
  // tops
  ['Shirt', 'Polo', 0.7], ['Polo', 'T-shirt', 0.6], ['Shirt', 'T-shirt', 0.4], ['T-shirt', 'Sports T-shirt', 0.8], ['Polo', 'Sports T-shirt', 0.4],
  ['Sweater', 'Cardigan', 0.75], ['Sweater', 'Hoodie', 0.5], ['Cardigan', 'Hoodie', 0.45], ['Sweater', 'T-shirt', 0.3], ['Shirt', 'Sweater', 0.3],
  // layers
  ['Coat', 'Jacket', 0.7], ['Blazer', 'Nehru jacket', 0.7], ['Blazer', 'Waistcoat', 0.6], ['Jacket', 'Track jacket', 0.6], ['Hoodie', 'Track jacket', 0.6],
  ['Blazer', 'Coat', 0.5], ['Blazer', 'Jacket', 0.45], ['Blazer', 'Cardigan', 0.4], ['Hoodie', 'Jacket', 0.4], ['Blazer', 'Sweater', 0.35],
  ['Sweater', 'Jacket', 0.3], ['Cardigan', 'Coat', 0.3], ['Blazer', 'Hoodie', 0.1],
  // footwear
  ['Formal shoes', 'Boots', 0.7], ['Boots', 'Sneakers', 0.4], ['Formal shoes', 'Sneakers', 0.3], ['Sneakers', 'Sandals', 0.3], ['Formal shoes', 'Sandals', 0.1], ['Boots', 'Sandals', 0.1],
];
export const SHAPE: Readonly<Record<string, Readonly<Record<string, number>>>> = (() => {
  const table: Record<string, Record<string, number>> = {};
  for (const [a, b, v] of SHAPE_PAIRS) { (table[a] ??= {})[b] = v; (table[b] ??= {})[a] = v; }
  return table;
})();
/** Shape of a guide sub-type against an outfit sub-type. */
export const shapeOf = (guide: string | null, own: string): number => (guide === null ? SHAPE_DIFFERENT : guide === own ? SHAPE_SAME : SHAPE[guide]?.[own] ?? SHAPE_UNLISTED);

/** Pairing rules. */
export const NEUTRAL_FAMILIES: readonly ColourFamily[] = ['Black', 'White', 'Grey', 'Navy', 'Beige', 'Khaki', 'Brown'];
export const BELT_MATCH_POINTS = 3;
export const BELT_CLASH_POINTS = 5;
export const CONTRAST_POINTS = 2;
export const CONTRAST_LIGHTNESS = 20; // CIELAB L difference between top and bottom
export const ACCENT_POINTS = 3;
export const FORMALITY_STEP = 10; // F1: points per formality level outside the setting's range
export const MIX_FROM_SPREAD = 3; // F2 starts at this spread (max - min formality)
export const MIX_STEP = 5; // F2: points per level from MIX_FROM_SPREAD
export const FORMALITY_DEFAULT = 3; // a sub-type the table does not list (underwear and socks are never suggested)

/** Formality of a sub-type, 1 (sportswear) to 5 (suit). */
export const FORMALITY: Readonly<Record<string, number>> = {
  Suit: 5, Tuxedo: 5, Sherwani: 5,
  Blazer: 4, Trousers: 4, 'Formal shoes': 4, Waistcoat: 4, 'Nehru jacket': 4, Tie: 4,
  Shirt: 3, Polo: 3, Chinos: 3, Boots: 3, Coat: 3, Cardigan: 3, Sweater: 3, Kurta: 3, Pyjama: 3, Dhoti: 3, Belt: 3, Watch: 3, Scarf: 3,
  'T-shirt': 2, Jeans: 2, Jacket: 2, Sneakers: 2, Bag: 2,
  Hoodie: 1, Joggers: 1, Shorts: 1, Sandals: 1, 'Sports T-shirt': 1, 'Track pants': 1, 'Sports shorts': 1, 'Track jacket': 1, Cap: 1,
};
const formalityOf = (subType: string | null): number => (subType === null ? FORMALITY_DEFAULT : FORMALITY[subType] ?? FORMALITY_DEFAULT);

const SLOT_ORDER: readonly Slot[] = ['top', 'bottom', 'layer', 'footwear', 'accessory'];
const BODY_SLOTS: readonly Slot[] = ['top', 'bottom', 'layer', 'footwear']; // formality and accent colours are read over these
export type Pieces = Record<Slot, Item | null>;

export interface SlotMatch {
  slot: Slot;
  /** The outfit's piece in this slot; null when the outfit leaves it empty (the slot then scores 0, or 0.5 for a missing belt). */
  ownName: string | null;
  /** The guide piece used for this slot (when the look lists two pieces in a slot, the closer one). */
  guideName: string;
  guideCode: string;
  shape: number;
  sameSubType: boolean;
  weight: number;
  /** CIE76, one decimal; null for an empty slot or a missing belt. */
  deltaE: number | null;
  colour: number;
  /** Two decimals. */
  closeness: number;
  /** The unrounded closeness the look match is worked from. */
  exact: number;
  note: string | null;
}
/** One guide look against an outfit; `match` is 0 to 1, unrounded. */
export interface LookMatch { look: GuideLook; match: number; slots: SlotMatch[] }
/** One rule or penalty that applied: signed points (a penalty is negative) and its text for the explanation. */
export interface ScorePart { id: 'P1' | 'P2' | 'P3' | 'F1' | 'F2'; points: number; text: string }
export interface GuideScore {
  /** The shown score, 0 to 100. */
  score: number;
  /** round(100 x lookMatch): the first term of the sum. */
  lookPoints: number;
  /** The mean of the three closest looks (or of all candidates when fewer than three), 0 to 1, unrounded. */
  lookMatch: number;
  /** The closest looks, best first (ties to the lower look id). */
  looks: LookMatch[];
  closest: LookMatch;
  /** Every rule and penalty that applied, in the order P1, P2, P3, F1, F2. */
  parts: ScorePart[];
  rule: string;
  candidates: number;
  seasonUsed: GuideSeason | null;
}
/** lookPoints plus the points of every part, clamped: by the invariant this is `score`. */
export const partsTotal = (g: Pick<GuideScore, 'lookPoints' | 'parts'>): number => Math.min(100, Math.max(0, g.lookPoints + g.parts.reduce((a, p) => a + p.points, 0)));

const SETTINGS: Record<Occasion, readonly string[]> = {
  Work: ['WORK'], Formal: ['FORMAL'], Sport: ['SPORT'], Casual: ['CASUAL'], Date: ['DATE'], Travel: ['TRAVEL'], Party: ['SMART CASUAL', 'DATE'],
};
const settingLabel = (occasion: Occasion): string => SETTINGS[occasion].join(' + ');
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

type Rgb = readonly [number, number, number];
const labOf = (rgb: Rgb) => rgbToLab(rgb[0], rgb[1], rgb[2]);
/** CIE76: the straight distance between two CIELAB colours. */
export function deltaE76(a: Rgb, b: Rgb): number {
  const [l1, a1, b1] = labOf(a);
  const [l2, a2, b2] = labOf(b);
  return Math.sqrt((l1 - l2) ** 2 + (a1 - a2) ** 2 + (b1 - b2) ** 2);
}
const round = (v: number, places: number): number => Math.round(v * 10 ** places) / 10 ** places;

/* ------------------------- what the guide itself shows (computed once at load) ------------------------- */

const familyOfGuide = (g: GuidePiece): ColourFamily | null => colourFamily(g.rgb[0], g.rgb[1], g.rgb[2]);
const lightnessOf = (rgb: Rgb): number => labOf(rgb)[0];
const isNeutral = (f: ColourFamily): boolean => NEUTRAL_FAMILIES.includes(f);

/** Every piece of a look in a slot. */
const piecesIn = (look: GuideLook, slot: Slot): GuidePiece[] => look.pieces.flatMap((c) => { const g = GUIDE_PIECES[c]; return g && g.slot === slot ? [g] : []; });
/** A look's pieces in a slot as the look match reads them: in the accessory slot only the Belt (ties, scarves, sunglasses and the like are left out). */
const scoredPieces = (look: GuideLook, slot: Slot): GuidePiece[] => (slot === 'accessory' ? piecesIn(look, slot).filter((g) => g.subType === 'Belt') : piecesIn(look, slot));

const LOOK_SLOTS = new Map<string, { slot: Slot; guide: GuidePiece[] }[]>(
  GUIDE_LOOKS.map((l) => [l.id, SLOT_ORDER.map((slot) => ({ slot, guide: scoredPieces(l, slot) })).filter((s) => s.guide.length > 0)]),
);
/** The mean formality of a look's pieces in the body slots. */
const lookFormality = (look: GuideLook): number => {
  const fs = BODY_SLOTS.flatMap((s) => piecesIn(look, s).map((g) => formalityOf(g.subType)));
  return fs.length === 0 ? FORMALITY_DEFAULT : fs.reduce((a, b) => a + b, 0) / fs.length;
};

/** P1: of the guide looks with a belt and leather shoes (Formal shoes or Boots), m, how many (n) have the belt in the shoes' colour family. */
export const BELT_SHOES = (() => {
  let m = 0;
  let n = 0;
  for (const look of GUIDE_LOOKS) {
    const belt = scoredPieces(look, 'accessory')[0];
    const shoes = piecesIn(look, 'footwear').find((g) => g.subType === 'Formal shoes' || g.subType === 'Boots');
    if (!belt || !shoes) continue;
    m += 1;
    if (familyOfGuide(belt) === familyOfGuide(shoes)) n += 1;
  }
  return { n, m };
})();

interface SettingStats { looks: number; contrast: number; withBoth: number; atMostOneAccent: number; fMin: number; fMax: number }
const SETTING_STATS: Readonly<Record<string, SettingStats>> = (() => {
  const out: Record<string, SettingStats> = {};
  for (const setting of new Set(GUIDE_LOOKS.map((l) => l.setting))) {
    const looks = GUIDE_LOOKS.filter((l) => l.setting === setting);
    let contrast = 0;
    let withBoth = 0;
    let atMostOneAccent = 0;
    for (const look of looks) {
      const top = piecesIn(look, 'top')[0];
      const bottom = piecesIn(look, 'bottom')[0];
      if (top && bottom) {
        withBoth += 1;
        if (Math.abs(lightnessOf(top.rgb) - lightnessOf(bottom.rgb)) >= CONTRAST_LIGHTNESS) contrast += 1;
      }
      const accents = BODY_SLOTS.flatMap((s) => piecesIn(look, s)).filter((g) => { const f = familyOfGuide(g); return f !== null && !isNeutral(f); });
      if (accents.length <= 1) atMostOneAccent += 1;
    }
    const f = looks.map(lookFormality);
    out[setting] = { looks: looks.length, contrast, withBoth, atMostOneAccent, fMin: Math.min(...f), fMax: Math.max(...f) };
  }
  return out;
})();
/** The counts for an occasion; Party is the union of its two settings. */
const statsFor = (occasion: Occasion): SettingStats => {
  const parts = SETTINGS[occasion].map((s) => SETTING_STATS[s]).filter((s): s is SettingStats => s !== undefined);
  if (parts.length === 0) throw new Error(`The guide has no looks for ${occasion}`);
  const sum = (pick: (s: SettingStats) => number): number => parts.reduce((a, p) => a + pick(p), 0);
  return {
    looks: sum((p) => p.looks), contrast: sum((p) => p.contrast), withBoth: sum((p) => p.withBoth), atMostOneAccent: sum((p) => p.atMostOneAccent),
    fMin: Math.min(...parts.map((p) => p.fMin)), fMax: Math.max(...parts.map((p) => p.fMax)),
  };
};

/* ------------------------------ look match ------------------------------ */

interface Pair { shape: number; same: boolean; dE: number; colour: number; exact: number }
const pairCache = new Map<string, Pair>();
function pairCloseness(g: GuidePiece, own: Item): Pair {
  const key = `${g.code}|${own.subType}|${own.rgb[0]},${own.rgb[1]},${own.rgb[2]}`;
  const hit = pairCache.get(key);
  if (hit) return hit;
  const shape = shapeOf(g.subType, own.subType);
  const dE = deltaE76(g.rgb, own.rgb);
  const colour = Math.max(0, 1 - dE / 100);
  const r = { shape, same: g.subType !== null && g.subType === own.subType, dE, colour, exact: SHAPE_WEIGHT * shape + COLOUR_WEIGHT * colour };
  pairCache.set(key, r);
  return r;
}

/** One look against an outfit: per counted look slot the closeness, then the weighted look match. Slots the outfit fills but the look lacks are not counted. */
export function scoreAgainst(look: GuideLook, pieces: Pieces): LookMatch {
  const slots: SlotMatch[] = [];
  let weighted = 0;
  let weights = 0;
  for (const { slot, guide } of LOOK_SLOTS.get(look.id) ?? []) {
    const own = pieces[slot];
    const weight = SLOT_WEIGHT[slot];
    weights += weight;
    if (!own) {
      const g = guide[0]!;
      const belt = slot === 'accessory';
      const exact = belt ? BELT_MISSING_CLOSENESS : 0;
      slots.push({ slot, ownName: null, guideName: g.name, guideCode: g.code, shape: 0, sameSubType: false, weight, deltaE: null, colour: 0, closeness: exact, exact, note: belt ? NO_BELT : NO_PIECE });
      weighted += weight * exact;
      continue;
    }
    let best: { g: GuidePiece; r: Pair } | null = null;
    for (const g of guide) {
      const r = pairCloseness(g, own);
      if (!best || r.exact > best.r.exact) best = { g, r };
    }
    const { g, r } = best!;
    slots.push({ slot, ownName: own.name, guideName: g.name, guideCode: g.code, shape: r.shape, sameSubType: r.same, weight, deltaE: round(r.dE, 1), colour: round(r.colour, 2), closeness: round(r.exact, 2), exact: r.exact, note: null });
    weighted += weight * r.exact;
  }
  return { look, match: weights === 0 ? 0 : weighted / weights, slots };
}

/* ------------------------------ rules and penalties ------------------------------ */

const signed = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);

function pairingParts(pieces: Pieces, ctx: Ctx): ScorePart[] {
  const parts: ScorePart[] = [];
  const stats = statsFor(ctx.occasion);
  const label = settingLabel(ctx.occasion);
  // P1 belt and shoes
  const { accessory: belt, footwear: shoes } = pieces;
  if (belt && shoes && (shoes.subType === 'Formal shoes' || shoes.subType === 'Boots')) {
    const { n, m } = BELT_SHOES;
    parts.push(belt.colourFamily === shoes.colourFamily
      ? { id: 'P1', points: BELT_MATCH_POINTS, text: `${signed(BELT_MATCH_POINTS)} belt matches the shoes (as in ${n} of ${m} guide looks with a belt and leather shoes)` }
      : { id: 'P1', points: -BELT_CLASH_POINTS, text: `${signed(-BELT_CLASH_POINTS)} belt and shoes in different colours (only ${m - n} of ${m} guide looks do this)` });
  }
  // P2 contrast between top and bottom
  if (pieces.top && pieces.bottom && Math.abs(lightnessOf(pieces.top.rgb) - lightnessOf(pieces.bottom.rgb)) >= CONTRAST_LIGHTNESS) {
    parts.push({ id: 'P2', points: CONTRAST_POINTS, text: `${signed(CONTRAST_POINTS)} clear contrast between top and bottom (as in ${stats.contrast} of ${stats.withBoth} guide ${label} looks)` });
  }
  // P3 accent colours, Work and Formal only
  if (ctx.occasion === 'Work' || ctx.occasion === 'Formal') {
    const accents = new Set(BODY_SLOTS.map((s) => pieces[s]).filter((i): i is Item => i !== null && !isNeutral(i.colourFamily)).map((i) => i.id));
    const extra = Math.max(0, accents.size - 1);
    if (extra > 0) {
      const p = ACCENT_POINTS * extra;
      const lead = extra === 1 ? `${signed(-p)} per extra accent colour` : `${signed(-p)} for ${extra} extra accent colours at ${signed(-ACCENT_POINTS)} each`;
      parts.push({ id: 'P3', points: -p, text: `${lead} (the guide's ${label} looks use at most one in ${stats.atMostOneAccent} of ${stats.looks})` });
    }
  }
  // F1 formality outside the setting's range, F2 mixed formality
  const worn = BODY_SLOTS.flatMap((s) => { const item = pieces[s]; return item ? [{ item, f: formalityOf(item.subType) }] : []; });
  if (worn.length > 0) {
    const mean = worn.reduce((a, w) => a + w.f, 0) / worn.length;
    const distance = mean < stats.fMin ? stats.fMin - mean : mean > stats.fMax ? mean - stats.fMax : 0;
    const p1 = Math.round(FORMALITY_STEP * distance);
    if (p1 > 0) parts.push({ id: 'F1', points: -p1, text: `${signed(-p1)} formality ${mean.toFixed(2)} is outside the guide's ${label} range ${stats.fMin.toFixed(2)}–${stats.fMax.toFixed(2)}` });
    const low = worn.reduce((a, w) => (w.f < a.f ? w : a));
    const high = worn.reduce((a, w) => (w.f > a.f ? w : a));
    const spread = high.f - low.f;
    if (spread >= MIX_FROM_SPREAD) {
      const p2 = MIX_STEP * (spread - MIX_FROM_SPREAD + 1);
      parts.push({ id: 'F2', points: -p2, text: `${signed(-p2)} mixes ${low.item.subType} (${low.f}) with ${high.item.subType} (${high.f})` });
    }
  }
  return parts;
}

/* ------------------------------ the score ------------------------------ */

const memo = new Map<string, GuideScore>();
const keyOf = (pieces: Pieces, ctx: Ctx, season: GuideSeason): string => `${SLOT_ORDER.map((s) => pieces[s]?.id ?? '-').join('|')}#${ctx.occasion}#${season}`;

/** The three closest looks (ties to the lower look id), their mean look match, the rules and penalties, and the setting rule text. */
export function guideScore(pieces: Pieces, ctx: Ctx): GuideScore {
  const season = guideSeasonOf(ctx);
  const key = keyOf(pieces, ctx, season);
  const hit = memo.get(key);
  if (hit) return hit;
  const { looks: candidates, season: seasonUsed } = lookCandidates(ctx);
  if (candidates.length === 0) throw new Error(`The guide has no looks for ${ctx.occasion}`); // loud, never a quiet zero
  const looks = candidates.map((l) => scoreAgainst(l, pieces)).sort((a, b) => b.match - a.match || (a.look.id < b.look.id ? -1 : a.look.id > b.look.id ? 1 : 0)).slice(0, LOOKS_AVERAGED);
  const lookMatch = looks.reduce((a, l) => a + l.match, 0) / looks.length;
  const lookPoints = Math.round(100 * lookMatch);
  const parts = pairingParts(pieces, ctx);
  const out: GuideScore = { score: partsTotal({ lookPoints, parts }), lookPoints, lookMatch, looks, closest: looks[0]!, parts, rule: ruleFor(ctx.occasion), candidates: candidates.length, seasonUsed };
  memo.set(key, out);
  return out;
}

/** "Look match = average of the three closest looks = (83.4 + 81.2 + 80.9) / 3 = 81.8" (one decimal; the score then rounds it). */
export function lookMatchText(g: GuideScore): string {
  const n = g.looks.length;
  const terms = g.looks.map((l) => (100 * l.match).toFixed(1)).join(' + ');
  return `Look match = average of the ${n === LOOKS_AVERAGED ? 'three' : n} closest looks = (${terms}) / ${n} = ${(100 * g.lookMatch).toFixed(1)}`;
}

/** "Score = 82 + 3 + 2 − 5 = 82": the rounded look match, then each part with its sign, then the clamped total. */
export function scoreText(g: GuideScore): string {
  const terms = g.parts.map((p) => (p.points < 0 ? ` − ${-p.points}` : ` + ${p.points}`)).join('');
  return `Score = ${g.lookPoints}${terms} = ${g.score}`;
}
