import { PACK_SIZE, SELL_THROUGH_TARGET, TARGET_COVER_WEEKS, ageMix, formatInr, formatNumber, formatWeeks, needsRestockItems, productSummary, stockByStore, type Filters, type Product, type Store } from './demo-vendor-retail';
import { currentAlerts } from '../components/vendor/actions/alerts';
import { formatDate } from '../components/vendor/actions/format';
import { transferSuggestions } from '../components/vendor/actions/transfers';

export type RecommendationKind = 'Restock' | 'Transfer' | 'Push to an age group' | 'Slow down reorders' | 'Clear overstock';
export type Confidence = 'High' | 'Medium' | 'Low';
export interface Recommendation {
  id: string; rank: number; kind: RecommendationKind; product: Product;
  /** One line, verb first. */
  title: string;
  /** The main reason, one sentence with its numbers. */
  because: string;
  /** Two to four short lines, each one fact with its number. */
  evidence: string[];
  /** One line: what acting on it changes, with the assumption stated. */
  impact: string;
  confidence: Confidence;
  action: { label: string; href: string };
}

/** Weeks an order takes to arrive: the one assumption behind the restock impact line (the demo data has no lead time). */
const LEAD_WEEKS = 2;
const round1 = (n: number): number => Math.round(n * 10) / 10;
const pct = (share: number): string => `${Math.round(share * 100)}%`;
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
const passes = (stores: Store[], f: Filters): boolean => stores.length === 0 || stores.some((s) => (!f.store || s.id === f.store) && (!f.region || s.region === f.region));

/**
 * The top actions for the dashboard filters, each with its reason. Every number comes from an existing helper (restock lines, transfer suggestions, alerts, product summaries, age mix, stock by store).
 * Inside a kind: restock by earliest stockout, transfers by the shortest receiver, demand rises by largest ratio, overstock by most cover, slow movers by lowest sell-through.
 * Selection: first the best item of each kind in the order Restock, Transfer, Push to an age group, Clear overstock, Slow down reorders (a kind whose best items name a product already picked gives its next item with a new product); then, if fewer than `n`, the rest in that same order. A product appears once. Ranks are 1..n in the order picked. Confidence rules, written next to each kind below: High when the figure is far past its limit, Medium when it is past it, Low when it is just past it.
 */
export function recommendations(filters: Filters, n = 5): Recommendation[] {
  const groups: Recommendation[][] = [[], [], [], [], []];   // restock, transfer, demand rise, overstock, slow mover: each already in its own order
  const add = (group: number, r: Omit<Recommendation, 'rank'>): void => { groups[group]!.push({ ...r, rank: 0 }); };

  // Restock: High when the worst store has under 1 week of cover (it is a "Restock now" line, so it is under 2 weeks), otherwise Medium.
  for (const item of needsRestockItems(filters)) {
    const p = item.product; const worst = item.lines[0]!;
    const units = item.lines.reduce((a, l) => a + l.suggestedUnits, 0);
    const cost = item.lines.reduce((a, l) => a + l.cost, 0);
    const lost = Math.round(item.lines.reduce((a, l) => a + l.weeklyUnits * Math.max(0, LEAD_WEEKS - l.cover), 0));
    const share = ageMix(p, filters).find((m) => m.ageGroup === item.topAge)?.share ?? 0;
    add(0, {
      id: `restock:${p.id}`, kind: 'Restock', product: p,
      title: `Restock ${p.name} at ${plural(item.lines.length, 'store', 'stores')}: ${formatNumber(units)} units`,
      because: `${worst.store.name} has ${formatWeeks(worst.cover)} of cover and runs out about ${formatDate(worst.stockoutDate)}.`,
      evidence: [
        `Cover ${formatWeeks(worst.cover)} at ${worst.store.name}; stockout about ${formatDate(worst.stockoutDate)}`,
        `${worst.onHand} on hand, ${worst.onOrder} on order there; ${formatNumber(worst.weeklyUnits)} units sold a week`,
        `${item.topAge} buy most (${pct(share)} of units)`,
        `Order cost ${formatInr(cost)} at ${TARGET_COVER_WEEKS} weeks of cover, packs of ${PACK_SIZE}`,
      ],
      impact: lost > 0 ? `Avoids about ${formatNumber(lost)} lost sales over the next ${LEAD_WEEKS} weeks (weekly units × weeks without stock, assuming ${LEAD_WEEKS} weeks to deliver).` : `Keeps the shelf stocked (assuming ${LEAD_WEEKS} weeks to deliver).`,
      confidence: item.cover < 1 ? 'High' : 'Medium',
      action: { label: 'Restock', href: `/vendor/restock?product=${encodeURIComponent(p.id)}` },
    });
  }

  // Transfer: High when the receiving store has under 1 week of cover, Medium under 2, otherwise Low (it is still under the Watch limit).
  for (const t of transferSuggestions()) {
    if ((filters.category && t.product.category !== filters.category) || !passes([t.from], filters) && !passes([t.to], filters)) continue;
    add(1, {
      id: `transfer:${t.id}`, kind: 'Transfer', product: t.product,
      title: `Move ${formatNumber(t.units)} ${t.product.name} from ${t.from.name} to ${t.to.name}`,
      because: `${t.to.name} has ${formatWeeks(t.toBefore)} of cover while ${t.from.name} holds ${formatWeeks(t.fromBefore)}.`,
      evidence: [
        `${t.to.name}: cover ${formatWeeks(t.toBefore)} before, ${formatWeeks(t.toAfter)} after`,
        `${t.from.name}: cover ${formatWeeks(t.fromBefore)} before, ${formatWeeks(t.fromAfter)} after`,
        `${formatNumber(t.units)} units, packs of ${PACK_SIZE}; the sender keeps ${TARGET_COVER_WEEKS} weeks of cover`,
      ],
      impact: `Lifts ${t.to.name} from ${formatWeeks(t.toBefore)} to ${formatWeeks(t.toAfter)} of cover without buying new stock.`,
      confidence: t.toBefore < 1 ? 'High' : t.toBefore < 2 ? 'Medium' : 'Low',
      action: { label: 'Plan the transfer', href: '/vendor/transfers' },
    });
  }

  const alerts = currentAlerts().filter((a) => (!filters.category || a.product.category === filters.category) && passes(a.stores, filters));

  // Demand rise: High when the 4-week weekly units are at least 2 times the 12-week average, otherwise Medium (the alert needs 1.6 times).
  const rises = alerts.filter((a) => a.kind === 'Demand rise').map((a) => {
    const age = a.id.split(':')[2] ?? '';
    const a4 = ageMix(a.product, { ...filters, weeks: 4 }).find((m) => m.ageGroup === age);
    const a12 = ageMix(a.product, { ...filters, weeks: 12 }).find((m) => m.ageGroup === age);
    const now = (a4?.units ?? 0) / 4; const base = (a12?.units ?? 0) / 12;
    return { a, age, a4, now, base, ratio: base > 0 ? now / base : 0 };
  }).sort((x, y) => y.ratio - x.ratio);
  for (const r of rises) {
    const s = productSummary(r.a.product, filters);
    add(2, {
      id: `push:${r.a.product.id}:${r.age}`, kind: 'Push to an age group', product: r.a.product,
      title: `Push ${r.a.product.name} to ${r.age} shoppers`,
      because: r.a.text,
      evidence: [
        `${r.age}: ${round1(r.now)} units a week over the last 4 weeks, against ${round1(r.base)} over the last 12`,
        `${r.age} are ${pct(r.a4?.share ?? 0)} of this item's units in the last 4 weeks`,
        `Cover ${formatWeeks(s.cover)}, sell-through ${s.sellThrough}% (target ${SELL_THROUGH_TARGET}%)`,
      ],
      impact: `About ${formatNumber(r.now - r.base)} extra units a week from ${r.age} already; this follows demand that is rising, so it is not a forecast of new sales.`,
      confidence: r.ratio >= 2 ? 'High' : 'Medium',
      action: { label: 'Open product', href: `/vendor/products/${r.a.product.id}` },
    });
  }

  // Overstock: High when a store has over 20 weeks of cover, Medium over 16, otherwise Low (the alert starts at the 12-week limit).
  const over = alerts.filter((a) => a.kind === 'Overstock').map((a) => {
    const rows = stockByStore(a.product, filters).filter((x) => x.status === 'Overstock');
    return { a, rows, worst: Math.max(0, ...rows.map((x) => x.cover)) };
  }).filter((o) => o.rows.length > 0).sort((x, y) => y.worst - x.worst);
  for (const o of over) {
    const surplus = Math.round(o.rows.reduce((acc, x) => acc + (x.cover > 0 ? x.onHand * (1 - TARGET_COVER_WEEKS / x.cover) : 0), 0));
    const s = productSummary(o.a.product, filters);
    add(3, {
      id: `overstock:${o.a.product.id}`, kind: 'Clear overstock', product: o.a.product,
      title: `Clear overstock of ${o.a.product.name} at ${plural(o.rows.length, 'store', 'stores')}`,
      because: o.a.text,
      evidence: [
        ...o.rows.slice(0, 3).map((x) => `${x.store.name}: ${formatWeeks(x.cover)} of cover, ${x.onHand} on hand`),
        `Sell-through ${s.sellThrough}% over ${filters.weeks} weeks (target ${SELL_THROUGH_TARGET}%)`,
      ].slice(0, 4),
      impact: `About ${formatNumber(surplus)} units sit above ${TARGET_COVER_WEEKS} weeks of cover (on hand × (1 − ${TARGET_COVER_WEEKS} ÷ weeks of cover), summed over those stores).`,
      confidence: o.worst > 20 ? 'High' : o.worst > 16 ? 'Medium' : 'Low',
      action: { label: 'Open product', href: `/vendor/products/${o.a.product.id}` },
    });
  }

  // Slow mover: High when 12-week sell-through is under 45%, Medium under 55%, otherwise Low (the alert starts under 58%).
  const slow = alerts.filter((a) => a.kind === 'Slow mover').map((a) => ({ a, s: productSummary(a.product, filters) })).sort((x, y) => x.s.sellThrough - y.s.sellThrough);
  for (const { a, s } of slow) {
    add(4, {
      id: `slow:${a.product.id}`, kind: 'Slow down reorders', product: a.product,
      title: `Slow down reorders of ${a.product.name}`,
      because: a.text,
      evidence: [
        `Sell-through ${s.sellThrough}% over ${filters.weeks} weeks (target ${SELL_THROUGH_TARGET}%)`,
        `Cover ${formatWeeks(s.cover)}: ${formatNumber(s.onHand)} on hand, ${formatNumber(s.onOrder)} on order`,
        `${formatNumber(s.units)} units sold in ${filters.weeks} weeks`,
      ],
      impact: s.onOrder > 0 ? `${formatNumber(s.onOrder)} units already on order; holding the next reorder avoids adding to ${formatNumber(s.onHand)} on hand.` : `No units on order; ${formatNumber(s.onHand)} on hand cover ${formatWeeks(s.cover)} of demand, so wait before reordering.`,
      confidence: s.sellThrough < 45 ? 'High' : s.sellThrough < 55 ? 'Medium' : 'Low',
      action: { label: 'Open product', href: `/vendor/products/${a.product.id}` },
    });
  }

  const seen = new Set<string>();
  const picked: Recommendation[] = [];
  const take = (r: Recommendation): void => { seen.add(r.product.id); picked.push({ ...r, rank: picked.length + 1 }); };
  for (const g of groups) {   // first pass: the best item of each kind, in the order of `groups`; a kind whose best item names a product already picked gives its next item with a new product
    if (picked.length >= n) break;
    const r = g.find((x) => !seen.has(x.product.id));
    if (r) take(r);
  }
  for (const r of groups.flat()) {   // second pass: fill what is left in the existing order, still one card per product
    if (picked.length >= n) break;
    if (!seen.has(r.product.id)) take(r);
  }
  return picked;
}
