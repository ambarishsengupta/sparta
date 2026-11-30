'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { swapChoices } from '@sparta/rules';
import type { Ctx, Item, Slot } from '@sparta/rules';
import { attachmentOf, formFromCatalogue, hmPhotoId } from '../../lib/catalogue';
import type { CatalogueItem } from '../../lib/catalogue';
import { catalogueAsItem, deltaText, moreChange, shownScores, swapMore, MORE_FLOOR } from '../../lib/demo-outfit-scores';
import type { MoreOutfit, Pieces } from '../../lib/demo-outfit-scores';
import { EventLog, createItemLogged } from '../../lib/events';
import { validateForm } from '../../lib/item-form';
import { formatPrice } from '../../lib/money';
import { logPurchase, ymd } from '../../lib/purchases';
import type { StoredItem } from '../../lib/repository';
import { attempt } from '../../lib/supabase/errors';
import { SLOT_LABEL } from '../../lib/suggestions-view-model';
import type { Card } from '../../lib/suggestions-view-model';
import { ProductPhoto } from '../ui/ProductPhoto';
import { useRepository } from '../use-repository';
import { SwapSheet } from './SwapSheet';
import styles from './outfits.module.css';

const SLOTS: readonly Slot[] = ['top', 'bottom', 'layer', 'footwear', 'accessory'];

/** The pieces of an outfit in slot order; a piece that fills two slots (Suit) appears once. */
function chipsFor(items: Pieces): { id: string; slots: Slot[] }[] {
  const chips: { id: string; slots: Slot[] }[] = [];
  for (const slot of SLOTS) {
    const id = items[slot];
    if (id === null) continue;
    const chip = chips.find((c) => c.id === id);
    if (chip) chip.slots.push(slot); else chips.push({ id, slots: [slot] });
  }
  return chips;
}

interface Flash { text: string; raised: boolean }

/**
 * Demo, ranks 4 to 10: a condensed list under the top three. One row per outfit (rank, small photos, score, "N TO BUY"); a click opens it in place (one at a time)
 * to the same photo layout as the top three. A piece the user does not own can be bought or wished for here, exactly as on a catalogue card.
 */
export function MoreOutfits({ initial, catalogue, own, byId, ctx, topCards, ceiling, closeSignal, onSheetOpen, onBought }: {
  initial: MoreOutfit[];
  catalogue: ReadonlyMap<string, CatalogueItem>;
  own: readonly StoredItem[];
  byId: ReadonlyMap<string, StoredItem>;
  ctx: Ctx;
  topCards: readonly Card[];
  /** Card 3's score on screen: nothing here ever reaches it. */
  ceiling: number;
  /** Changes when the top-three sheet opens, so this sheet closes (one swap sheet at a time). */
  closeSignal: number;
  onSheetOpen: () => void;
  onBought: () => void;
}) {
  const repo = useRepository();
  const [outfits, setOutfits] = useState<MoreOutfit[]>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [swap, setSwap] = useState<{ id: string; slot: Slot } | null>(null);
  const [flash, setFlash] = useState<Record<string, Flash>>({});
  const [bought, setBought] = useState<ReadonlySet<string>>(new Set());
  const [wishedKeys, setWishedKeys] = useState<ReadonlySet<string>>(new Set());
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const opener = useRef<string | null>(null);
  useEffect(() => () => { Object.values(timers.current).forEach(clearTimeout); }, []);
  useEffect(() => { setSwap(null); }, [closeSignal]);
  useEffect(() => { if (repo) void repo.wishlist.list().then((w) => setWishedKeys(new Set(w.map((e) => e.photoId ?? e.name))), () => setWishedKeys(new Set())); }, [repo]);
  useEffect(() => { // after Cancel, Escape or a pick, focus goes back to the Swap button that opened the sheet
    if (swap === null && opener.current) { document.querySelector<HTMLElement>(`[data-swap-more="${opener.current}"]`)?.focus(); opener.current = null; }
  }, [swap, outfits]);

  const catalogueItems = useMemo(() => new Map([...catalogue].flatMap(([id, c]) => { const i = catalogueAsItem(c); return i ? [[id, i] as const] : []; })), [catalogue]);
  const itemOf = (id: string): Item | undefined => byId.get(id) ?? catalogueItems.get(id);
  const pieceOf = (id: string): { name: string; photoId: string | null; subType: string; item: CatalogueItem | null } => {
    const mine = byId.get(id);
    if (mine) return { name: mine.name, photoId: mine.photoId ?? null, subType: mine.subType, item: null };
    const c = catalogue.get(id);
    return c ? { name: c.name, photoId: hmPhotoId(c.sku, c.source), subType: c.subType, item: c } : { name: 'Removed item', photoId: null, subType: '', item: null };
  };
  const toBuy = (o: MoreOutfit): number => chipsFor(o.items).filter((c) => !byId.has(c.id) && catalogue.has(c.id) && !bought.has(c.id)).length;

  const shown = shownScores(outfits, ceiling);
  const shownOf = (list: readonly MoreOutfit[], id: string): number => shownScores(list, ceiling).find((s) => s.outfit.id === id)!.shown;
  const say = (id: string, change: number) => {
    const text = deltaText(change);
    if (!text) return;
    clearTimeout(timers.current[id]);
    setFlash((f) => ({ ...f, [id]: { text, raised: change > 0 } }));
    timers.current[id] = setTimeout(() => setFlash((f) => { const { [id]: _gone, ...rest } = f; return rest; }), 4000);
  };

  const sheetFor = (o: MoreOutfit, slot: Slot) => {
    const sheetItems: Item[] = [...own.filter((i) => i.status === 'active'), ...chipsFor(o.items).flatMap((c) => { const i = catalogueItems.get(c.id); return i ? [i] : []; })];
    const skus = new Set(chipsFor(o.items).map((c) => pieceOf(c.id).photoId).filter(Boolean));
    const choices = swapChoices({ items: o.items, score: 0, reasons: [], ruleIds: [] }, slot, sheetItems, {}, ctx).filter((id) => !skus.has(byId.get(id)?.photoId ?? ''));
    const featured = [...new Set(topCards.map((c) => c.items[slot]).filter((id): id is string => id !== null))].filter((id) => choices.includes(id));
    return { choices, featured };
  };
  const pick = (o: MoreOutfit, slot: Slot, id: string, featured: readonly string[]) => {
    const next = swapMore(o.items, slot, id, ctx, itemOf);
    setSwap(null);
    if (!next) return;
    const raise = featured.includes(id);
    const move = moreChange(o.id, slot, id, raise);
    const stored = raise ? Math.min(o.stored + move, ceiling - 1) : Math.max(MORE_FLOOR, o.stored + move);
    const after = outfits.map((x) => (x.id === o.id ? { ...x, items: next, stored } : x));
    say(o.id, shownOf(after, o.id) - shownOf(outfits, o.id)); // the change the person sees, which a cap under card 3 can make smaller than 3 to 5
    setOutfits(after);
  };

  if (outfits.length === 0) return null;
  return (
    <section className={styles.more} aria-labelledby="more-title">
      <h2 id="more-title">{`#4 to #10: more outfits for ${ctx.occasion}`}</h2>
      <ul className={styles.moreList}>
        {shown.map(({ outfit: o, shown: score }, idx) => {
          const rank = idx + 4;
          const isOpen = open === o.id;
          const n = toBuy(o);
          const chips = chipsFor(o.items);
          const note = flash[o.id];
          return (
            <li key={o.id} className={styles.moreItem}>
              <button type="button" className={styles.moreRow} aria-expanded={isOpen} aria-controls={`more-body-${o.id}`}
                aria-label={`Outfit ranked ${rank}, score ${score}${n > 0 ? `, ${n} to buy` : ''}`}
                onClick={() => { setOpen(isOpen ? null : o.id); setSwap(null); }}>
                <span className={styles.moreRank}>#{rank}</span>
                <span className={styles.strip}>
                  {chips.map((c) => <ProductPhoto key={c.id} id={pieceOf(c.id).photoId} name={pieceOf(c.id).name} size="thumb" />)}
                </span>
                <span className={styles.moreScore}>
                  <span>Score {score}</span>
                  {note && <span className={note.raised ? styles.raised : styles.lowered} role="status">{note.text}</span>}
                </span>
                {n > 0 && <span className={styles.tag}>{n} to buy</span>}
              </button>
              {isOpen && (
                <div className={styles.moreBody} id={`more-body-${o.id}`}>
                  <ul className={styles.flatlay} aria-label={`Pieces in the outfit ranked ${rank}`}>
                    {chips.map((c) => {
                      const p = pieceOf(c.id);
                      const unowned = p.item !== null && !bought.has(c.id);
                      return (
                        <li key={c.id} className={styles.piece}>
                          <div className={styles.photo}><ProductPhoto id={p.photoId} name={p.name} /></div>
                          <p className={styles.pieceName}>
                            <span className="title">{p.name}</span>
                            <span className="muted">{c.slots.map((s) => SLOT_LABEL[s]).join(' and ')}</span>
                            {unowned && <span className={styles.notOwned}>Not in your wardrobe · {p.item!.price !== null ? `₹${p.item!.price}` : 'no price'}</span>}
                          </p>
                          <button type="button" data-swap-more={`${o.id}:${c.slots[0]}`} aria-label={`Swap ${p.name}`}
                            onClick={() => { opener.current = `${o.id}:${c.slots[0]}`; onSheetOpen(); setSwap({ id: o.id, slot: c.slots[0]! }); }}>Swap</button>
                          {p.item !== null && (
                            <BuyBar item={p.item!} wished={wishedKeys.has(hmPhotoId(p.item!.sku, p.item!.source) ?? p.item!.name)}
                              onBought={() => { setBought((b) => new Set(b).add(c.id)); onBought(); }} />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  <div className={styles.scoreBlock}>
                    <div className={styles.match}>
                      <span>Score {score}</span>
                      {note && <span className={note.raised ? styles.raised : styles.lowered}>{note.text}</span>}
                      <div className={styles.meter} role="meter" aria-label={`Score for the outfit ranked ${rank}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}>
                        <span style={{ width: `${score}%` }} />
                      </div>
                    </div>
                    <p className="muted">Demo score</p>
                  </div>
                  {swap?.id === o.id && (() => {
                    const { choices, featured } = sheetFor(o, swap.slot);
                    return <SwapSheet slot={swap.slot} items={byId} choices={choices} featured={featured} titleId="swap-title-more"
                      onPick={(id) => pick(o, swap.slot, id, featured)} onClose={() => setSwap(null)} />;
                  })()}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Buy now and Add to wishlist for one H&M demo piece: the same steps as a catalogue card (the confirm panel, the purchase, the wardrobe item, the wishlist entry). Demo only: nothing is charged. */
function BuyBar({ item, wished, onBought }: { item: CatalogueItem; wished: boolean; onBought: () => void }) {
  const repo = useRepository();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  const [onList, setOnList] = useState(wished);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => { if (wished) setOnList(true); }, [wished]); // the wishlist may load after the piece first shows
  const priced = item.price !== null && item.currency !== null;
  const today = ymd(new Date());
  const buy = async () => {
    if (!repo || busy || item.price === null || item.currency === null) return;
    setBusy(true);
    setProblem('');
    const form = validateForm(formFromCatalogue(item));
    if (!form.ok) { setBusy(false); return setProblem('This item cannot be added to the wardrobe.'); }
    const failed = await attempt(async () => {
      const log = new EventLog();
      const made = await createItemLogged(repo, log, { ...form.input, catalogue: attachmentOf(item, '') }, 'catalogue');
      await repo.purchases.create({ itemId: made.id, date: today, store: 'H&M', price: item.price!, currency: item.currency!, quantity: 1, notes: null });
      logPurchase(log, 'catalogue');
    });
    setBusy(false);
    if (failed) return setProblem(failed);
    setConfirming(false);
    setDone(true);
    onBought();
  };
  const wish = async () => {
    if (!repo || busy || onList) return;
    setBusy(true);
    setProblem('');
    const failed = await attempt(async () => {
      const photoId = hmPhotoId(item.sku, item.source);
      await repo.wishlist.create({ name: item.name, subType: item.subType, colourFamily: item.colourFamily, origin: 'user', note: null, ...(photoId ? { photoId } : {}) });
    });
    setBusy(false);
    if (failed) return setProblem(failed);
    setOnList(true);
  };
  return (
    <div className="tile-actions">
      {problem && <p role="alert" className="error">{problem}</p>}
      {confirming && (
        <div className="buy-panel" role="group" aria-label={`Confirm purchase of ${item.name}`}>
          <p className="muted">{`${formatPrice(item.price ?? 0, item.currency ?? 'INR')} · H&M · ${today}`}</p>
          <div className="buy-buttons">
            <button type="button" className="primary" disabled={busy} onClick={() => void buy()} aria-label={`Confirm purchase ${item.name}`}>Confirm purchase</button>
            <button type="button" disabled={busy} onClick={() => setConfirming(false)} aria-label={`Cancel purchase ${item.name}`}>Cancel</button>
          </div>
        </div>
      )}
      {done && (
        <div role="status" className="bought">
          <p>Bought: added to your wardrobe and purchases (demo only: nothing was charged)</p>
          <p className="row"><Link href="/purchases">Purchases</Link><Link href="/">Wardrobe</Link></p>
        </div>
      )}
      <div className={styles.buy2}>
        <button type="button" className="primary" disabled={!priced || confirming || done || busy} onClick={() => setConfirming(true)} aria-label={`Buy now ${item.name}`}>Buy now</button>
        <button type="button" disabled={onList || busy} onClick={() => void wish()} aria-label={`Add to wishlist ${item.name}`}>{onList ? 'On your wishlist ✓' : 'Add to wishlist'}</button>
      </div>
    </div>
  );
}
