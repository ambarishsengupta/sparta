'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Occasion } from '@sparta/taxonomy';
import { MAX_SUGGESTIONS } from '@sparta/rules';
import type { Ctx, Hemisphere, Slot, UnlockSuggestion } from '@sparta/rules';
import { DEMO_WARDROBE_NAMES, loadDemoWardrobe } from '../../lib/demo';
import { HM_ARTICLES, hmCatalogue } from '../../lib/demo-hm';
import { isNoLoginDemo } from '../../lib/demo-mode';
import { deltaText, guideScoreOfIds, rankAllTen } from '../../lib/demo-outfit-scores';
import { unlockGains } from '../../lib/demo-unlock-gain';
import type { UnlockGains } from '../../lib/demo-unlock-gain';
import type { MoreOutfit, Pieces } from '../../lib/demo-outfit-scores';
import { engineOpts } from '../../lib/engine-config';
import { EventLog } from '../../lib/events';
import { browserStorage } from '../../lib/local-repository';
import type { StoredItem } from '../../lib/repository';
import { dataBackend } from '../../lib/supabase/config';
import { attempt, messageOf } from '../../lib/supabase/errors';
import {
  OCCASIONS, anchorIntro, applySwap, buildCtx, eventDetails, loadHemisphere, markSaved, reject, saveHemisphere, sameAs, seasonOf, startView, swapOptions, thinMessage, toOutfitInput,
} from '../../lib/suggestions-view-model';
import type { Card, View } from '../../lib/suggestions-view-model';
import type { CatalogueItem } from '../../lib/catalogue';
import { addUnlockToWishlist, unlockFor, unlockKey } from '../../lib/wishlist';
import { ProductPhoto } from '../ui/ProductPhoto';
import { useLearned } from '../use-learned';
import { useRepository } from '../use-repository';
import { MoreOutfits } from './MoreOutfits';
import { OutfitCard } from './OutfitCard';
import { SwapSheet } from './SwapSheet';
import { UnlockPanel } from './UnlockPanel';
import styles from './outfits.module.css';

/** Demo outfit scores (no-login demo only): the top cards' keys in rank order (best guide score first; the three cards are the guide's best three, see rankAllTen), their first pieces, and the #4 to #10 list built for this occasion. Every score is worked out from the Sparta Outfit Guide. */
interface DemoScores { order: string[]; original: Record<string, Pieces>; more: MoreOutfit[]; catalogue: ReadonlyMap<string, CatalogueItem>; round: number }
const DEMO = DEMO_WARDROBE_NAMES.includes('Office regular') ? 'Office regular' : (DEMO_WARDROBE_NAMES[0] ?? '');

export function OutfitsView() {
  const repo = useRepository();
  const { learned, ready } = useLearned(); // the prior and the H&M list load in the background; suggestions use whatever has loaded
  const engine = engineOpts(undefined, learned);
  const [anchor, setAnchor] = useState<string | null>(null); // Complete the look: /outfits?anchor=<id> (FR-59a)
  const [wished, setWished] = useState<ReadonlySet<string>>(new Set());
  const [items, setItems] = useState<StoredItem[] | null>(null);
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [hemisphere, setHemisphere] = useState<Hemisphere>('north');
  const [ctx, setCtx] = useState<Ctx | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [swap, setSwap] = useState<{ key: string; slot: Slot } | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState(''); // a failed load or save: said out loud, and the outfit is not marked saved
  const [today, setToday] = useState<Date | null>(null); // read in the browser only, so the server page never bakes in a season
  const demoOn = isNoLoginDemo();
  const [scores, setScores] = useState<DemoScores | null>(null);
  const [gains, setGains] = useState<UnlockGains | null>(null); // demo: the unlock suggestions by score gain, worked out once when a view starts
  const [flash, setFlash] = useState<Record<string, { text: string; raised: boolean }>>({}); // the "−3" next to a top card's score, for a few seconds
  const [closeMore, setCloseMore] = useState(0);
  const flashTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  useEffect(() => () => { Object.values(flashTimers.current).forEach(clearTimeout); }, []);
  const shop = useMemo(() => hmCatalogue(HM_ARTICLES), []);
  const opener = useRef<string | null>(null); // `key:slot` of the Swap button that opened the sheet, so focus can return to it
  const log = useRef<EventLog | null>(null);
  const events = () => (log.current ??= new EventLog());
  const byId = useMemo(() => new Map((items ?? []).map((i) => [i.id, i])), [items]);
  const itemOf = (id: string) => byId.get(id);

  useEffect(() => {
    setHemisphere(loadHemisphere(browserStorage()));
    setToday(new Date());
    setAnchor(new URLSearchParams(window.location.search).get('anchor'));
  }, []);
  useEffect(() => {
    if (!repo) return;
    void repo.items.list().then(setItems, (e) => setError(messageOf(e, false)));
    void repo.wishlist.list().then((w) => setWished(new Set(w.filter((e) => e.origin === 'unlock').map(unlockKey))), (e) => setError(messageOf(e, false)));
  }, [repo]);
  useEffect(() => { // after Cancel, Escape or a pick, focus goes back to the Swap button that opened the sheet (or its replacement)
    if (swap === null && opener.current) {
      document.querySelector<HTMLElement>(`[data-swap="${opener.current}"]`)?.focus();
      opener.current = null;
    }
  }, [swap, view]);

  const ask = (o: Occasion | null, h: Hemisphere, list: StoredItem[] | null = items, a: string | null = anchor) => {
    setSwap(null);
    opener.current = null;
    setNote('');
    if (!o || !list) { setCtx(null); setView(null); setGains(null); return; }
    const next = buildCtx(o, h);
    setCtx(next);
    const engineView = startView(list, next, { ...engine.suggest, ...(a ? { anchor: a } : {}) });
    if (!demoOn || engineView.kind !== 'cards') { setView(engineView); setScores(null); setGains(null); return; }
    // Demo: rank all ten by the guide score (the top three are the guide's best three, not the engine's picks); with an anchor (Complete the look) every outfit holds that item.
    // When the ranking gives nothing (anchor_invalid never reaches here; a thin wardrobe may), the engine's own view and messages stay.
    const ranked = rankAllTen(list, next, shop, undefined, a ?? undefined);
    const started: View = ranked && ranked.top.length > 0
      ? { kind: 'cards', cards: ranked.top, ...(a ? { anchor: a, thin: ranked.top.length < MAX_SUGGESTIONS } : {}) }
      : engineView;
    setView(started);
    if (started.kind !== 'cards') { setScores(null); setGains(null); return; }
    setScores((old) => ({
      order: started.cards.map((c) => c.key), original: Object.fromEntries(started.cards.map((c) => [c.key, { ...c.items }])),
      more: ranked?.outfits ?? [], catalogue: ranked?.catalogue ?? new Map(), round: (old?.round ?? 0) + 1,
    }));
    if (ranked && ranked.top.length > 0) { // Wardrobe unlock by score gain: today's best is card 1's score
      const byIdNow = new Map(list.map((i) => [i.id, i]));
      const today = guideScoreOfIds(ranked.top[0]!.items, next, (id) => byIdNow.get(id)).score;
      setGains(unlockGains(list, next, unlockFor(list, next, undefined, learned), shop, today, a ?? undefined));
    } else setGains(null);
  };
  const pick = (o: Occasion) => { setOccasion(o); ask(o, hemisphere); };
  const toggleHemisphere = (south: boolean) => {
    const h: Hemisphere = south ? 'south' : 'north';
    setHemisphere(h);
    saveHemisphere(browserStorage(), h);
    ask(occasion, h);
  };
  const details = (card?: Card, slot?: Slot) => eventDetails(ctx!, card, slot);
  const leaveAnchor = () => { setAnchor(null); window.history.replaceState(null, '', '/outfits'); ask(occasion, hemisphere, items, null); };
  const unlockList = useMemo(() => (ctx && items ? unlockFor(items, ctx, undefined, learned) : []), [ctx, items, learned]);
  const addUnlock = async (e: UnlockSuggestion) => {
    let added = false;
    const problem = await attempt(async () => { ({ added } = await addUnlockToWishlist(repo!, events(), e, ctx!)); });
    if (problem) return setError(problem);
    setError('');
    setWished((w) => new Set(w).add(unlockKey({ subType: e.subType, colourFamily: e.colourFamily })));
    setNote(`${e.colourFamily} ${e.subType} ${added ? 'added to' : 'is already on'} your wishlist.`);
  };
  const anchorName = anchor ? byId.get(anchor)?.name : undefined;

  const accept = async (card: Card, n: number) => {
    const problem = await attempt(() => repo!.outfits.create(toOutfitInput(card, ctx!.occasion)));
    if (problem) return setError(problem); // not saved: the card stays as it was
    setError('');
    const answer = events().record('suggestion_accepted', details(card));
    setView((v) => markSaved(v!, card.key));
    document.getElementById(`outfit-title-${n}`)?.focus(); // Accept is about to become disabled: keep keyboard focus on the card
    setNote(`Outfit ${n} saved.`);
    void repo!.feedback?.record(answer).then((sent) => { if (!sent) setNote(`Outfit ${n} saved. Your answer could not be sent for rule tuning; the outfit itself is saved.`); });
  };
  const dismiss = (card: Card, n: number) => {
    const answer = events().record('suggestion_rejected', details(card));
    setView((v) => reject(v!, card.key));
    setSwap(null);
    setNote(`Outfit ${n} removed.`);
    void repo!.feedback?.record(answer).then((sent) => { if (!sent) setNote(`Outfit ${n} removed. Your answer could not be sent for rule tuning.`); });
  };
  /** The swap choices for a top card; in the demo the piece the engine first picked for the slot comes first, marked, once it has been swapped out (the engine's own list leaves it out only while it is in the outfit). */
  const sheetChoices = (card: Card, slot: Slot): { choices: string[]; original?: string } => {
    const choices = swapOptions(card, slot, items!, ctx!, view?.kind === 'cards' ? view.anchor : undefined);
    const orig = scores?.original[card.key]?.[slot];
    if (!orig || card.items[slot] === orig || !view || !applySwap(view, card.key, slot, orig, items!, ctx!).ok) return { choices };
    return { choices: [orig, ...choices.filter((id) => id !== orig)], original: orig };
  };
  /** Demo: the choices with the change each would make to the card's guide score (the swap is tried with `applySwap`, the score worked out from the pieces); a choice that would break a rule is left out. Order is unchanged. */
  const sheetWithScores = (card: Card, slot: Slot): { choices: string[]; original?: string; deltas?: ReadonlyMap<string, number> } => {
    const sheet = sheetChoices(card, slot);
    if (!demoOn || !scores || !view || !ctx || !items) return sheet;
    const now = guideScoreOfIds(card.items, ctx, itemOf).score;
    const deltas = new Map<string, number>();
    for (const id of sheet.choices) {
      const result = applySwap(view, card.key, slot, id, items, ctx);
      const after = result.ok && result.view.kind === 'cards' ? result.view.cards.find((c) => c.key === card.key) : undefined;
      if (after) deltas.set(id, guideScoreOfIds(after.items, ctx, itemOf).score - now);
    }
    return { ...sheet, choices: sheet.choices.filter((id) => deltas.has(id)), deltas };
  };
  const pickSwap = (card: Card, slot: Slot, id: string) => {
    const result = applySwap(view!, card.key, slot, id, items!, ctx!);
    if (result.ok) {
      const after = result.view.kind === 'cards' ? result.view.cards.find((c) => c.key === card.key) : undefined;
      events().record('suggestion_swapped', details(after, slot)); // the card as it is now (R1 and R2), not its pre-swap rule ids
      setView(result.view);
      setNote(`Swapped the ${slot}. The outfit still follows the rules.`);
      if (scores && after && scores.order.includes(card.key)) {
        const change = guideScoreOfIds(after.items, ctx!, itemOf).score - guideScoreOfIds(card.items, ctx!, itemOf).score; // the new score minus the old, both worked out from the pieces
        const text = deltaText(change);
        if (text) {
          clearTimeout(flashTimers.current[card.key]);
          setFlash((f) => ({ ...f, [card.key]: { text, raised: change > 0 } }));
          flashTimers.current[card.key] = setTimeout(() => setFlash((f) => Object.fromEntries(Object.entries(f).filter(([k]) => k !== card.key))), 4000);
        }
      }
    } else {
      setNote('That swap would break the rules, so nothing changed.');
    }
    setSwap(null);
  };
  const loadDemo = async () => {
    let n = 0;
    let list: StoredItem[] = [];
    const problem = await attempt(async () => { n = await loadDemoWardrobe(repo!, DEMO, events()); list = await repo!.items.list(); });
    if (problem) return setError(problem);
    setError('');
    setItems(list);
    ask(occasion, hemisphere, list);
    setNote(`Added ${n} items from the ${DEMO} demo wardrobe.`);
  };

  const shownCards = view?.kind === 'cards' ? view.cards : []; // in rank order already (rankAllTen); a swap never re-sorts
  /** The score on a top card: from the card's pieces as they are now, with the change a swap just made. */
  const demoScoreOf = (card: Card) => { const explain = guideScoreOfIds(card.items, ctx!, itemOf); return { value: explain.score, explain, change: flash[card.key]?.text ?? null, raised: flash[card.key]?.raised ?? false }; };
  const noActive = items !== null && !items.some((i) => i.status === 'active');
  return (
    <>
      <h1>Outfits</h1>
      <fieldset className={styles.picker}>
        <legend>Occasion</legend>
        {OCCASIONS.map((o) => (
          <button key={o} type="button" aria-pressed={occasion === o} disabled={items === null || !ready} onClick={() => pick(o)}>{o}</button>
        ))}
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={hemisphere === 'south'} onChange={(e) => toggleHemisphere(e.target.checked)} />
        Southern hemisphere
      </label>
      <p className="muted">{today ? `Season now: ${seasonOf(buildCtx('Casual', hemisphere, today))} (${hemisphere}ern hemisphere)` : ''}</p>
      <p aria-live="polite" className="muted">{note}</p>
      {error && <p role="alert" className="error">{error}</p>}

      {anchor && (
        <section className={styles.anchor} aria-labelledby="anchor-title">
          <h2 id="anchor-title">Complete the look{anchorName ? ` around ${anchorName}` : ''}</h2>
          {anchor && byId.get(anchor) && <div className="thumb"><ProductPhoto id={byId.get(anchor)?.photoId} name={anchorName ?? 'Your pick'} /></div>}
          {anchorIntro(view, occasion) && <p className="muted">{anchorIntro(view, occasion)}</p>}
          <div className="row"><button type="button" onClick={leaveAnchor}>Back to normal suggestions</button></div>
        </section>
      )}
      {items === null && <p className="muted">Loading…</p>}
      {noActive && (
        <div className={styles.notice}>
          <p>You have no active items yet. Load a demo wardrobe to try suggestions, or add your own.</p>
          <div className="row">
            <button type="button" className="primary" disabled={!repo} onClick={() => void loadDemo()}>Load demo wardrobe</button>
            <Link href="/items/new" className="button">Add an item</Link>
          </div>
        </div>
      )}
      {!noActive && items !== null && !view && !anchor && <p>Pick an occasion to see outfits from your wardrobe.</p>}
      {view?.kind === 'anchor_invalid' && <div className={styles.notice} role="status"><p><strong>{view.message}.</strong></p></div>}
      {view?.kind === 'cards' && view.thin && view.cards.length > 0 && <p className="muted">{thinMessage(view.cards.length, byId.get(view.anchor ?? '')?.name ?? 'this item', ctx!)}</p>}
      {view?.kind === 'missing' && (
        <div className={styles.notice} role="status">
          <p><strong>{view.message}.</strong></p>
          <div className="row">
            <Link href="/catalogue" className="button secondary">Pick from the catalogue</Link>
            <Link href="/">Go to your wardrobe to add items</Link>
          </div>
        </div>
      )}
      {view?.kind === 'cards' && view.cards.length === 0 && (
        <div className={styles.notice}>
          <p>That is all the outfits for now.</p>
          <button type="button" onClick={() => ask(occasion, hemisphere)}>Show outfits again</button>
        </div>
      )}
      {view?.kind === 'cards' && (
        <ul className={`wide ${styles.grid}`}>
          {shownCards.map((card, i) => (
            <li key={card.key} className={styles.outfit}>
              <OutfitCard card={card} index={i} items={byId}
                onAccept={() => void accept(card, i + 1)} onReject={() => dismiss(card, i + 1)}
                sameAs={sameAs(shownCards, card)} anchorId={view.anchor}
                {...(scores?.order.includes(card.key) ? { demoScore: demoScoreOf(card) } : {})}
                onSwap={(slot) => { opener.current = `${card.key}:${slot}`; setCloseMore((n) => n + 1); setSwap({ key: card.key, slot }); }} />
              {swap?.key === card.key && (() => {
                const sheet = sheetWithScores(card, swap.slot);
                return (
                  <SwapSheet slot={swap.slot} items={byId} choices={sheet.choices} {...(sheet.original ? { original: sheet.original } : {})} {...(sheet.deltas ? { deltas: sheet.deltas } : {})}
                    onPick={(id) => pickSwap(card, swap.slot, id)} onClose={() => setSwap(null)} />
                );
              })()}
            </li>
          ))}
        </ul>
      )}
      {demoOn && scores && view?.kind === 'cards' && ctx && items && scores.more.length > 0 && view.cards.length > 0 && (
        <MoreOutfits key={scores.round} initial={scores.more} catalogue={scores.catalogue} own={items} byId={byId} ctx={ctx} topCards={shownCards} {...(view.anchor ? { anchorId: view.anchor } : {})}
          closeSignal={closeMore} onSheetOpen={() => setSwap(null)} onBought={() => { if (repo) void repo.items.list().then(setItems, (e) => setError(messageOf(e, false))); }} />
      )}
      <p className="muted">{dataBackend() === 'supabase'
        ? 'Outfits are worked out in this browser. The outfits you save are kept in your account, and each Accept or Reject sends only the occasion and the rules involved (never item names).'
        : 'Everything is worked out in this browser. Nothing is sent anywhere.'}</p>
      {ctx && view?.kind !== 'empty' && <UnlockPanel entries={unlockList} listed={wished} onAdd={(e) => void addUnlock(e)} gains={demoOn ? gains : null} />}
    </>
  );
}
