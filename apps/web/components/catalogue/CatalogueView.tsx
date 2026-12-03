'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CATEGORIES, COLOUR_FAMILIES } from '@sparta/taxonomy';
import { NO_CATALOGUE_FILTER, STYLES, hmPhotoId, styleLabel } from '../../lib/catalogue';
import type { CatalogueCursor, CatalogueFilter, CatalogueItem } from '../../lib/catalogue';
import { formatPrice } from '../../lib/money';
import { HM_ARTICLES } from '../../lib/demo-hm';
import { THIRD_PARTY_ITEMS } from '../../lib/demo-third-party';
import { dataBackend } from '../../lib/supabase/config';
import { messageOf } from '../../lib/supabase/errors';
import { addOwnWithBarcode, noMatch, severalMatches } from '../../lib/barcode-lookup';
import type { BarcodeResult } from '../../lib/barcode-lookup';
import { EventLog, createItemLogged } from '../../lib/events';
import { attachmentOf, formFromCatalogue } from '../../lib/catalogue';
import { validateForm } from '../../lib/item-form';
import { logPurchase, ymd } from '../../lib/purchases';
import { attempt } from '../../lib/supabase/errors';
import { ItemForm } from '../wardrobe/ItemForm';
import { ProductPhoto } from '../ui/ProductPhoto';
import { useRepository } from '../use-repository';
import { BarcodeLookup } from './BarcodeLookup';
import { catalogueCaption } from './caption';
import { SourceLink } from './SourceLink';

/** What the wishlist remembers about a catalogue card: the photograph id when it has one (the demo seed stores it), else the name. */
export const wishKey = (item: Pick<CatalogueItem, 'sku' | 'source' | 'name'>): string => hmPhotoId(item.sku, item.source) ?? item.name;

/** One catalogue card. Under the photo, the name and the brand come three buttons: Buy now (a confirm panel, demo only: nothing is charged), Add to wishlist and Add to wardrobe. */
export function CatalogueTile({ item, onChoose, wished = false, onWished }: { item: CatalogueItem; onChoose: () => void; wished?: boolean; onWished?: () => void }) {
  const repo = useRepository();
  const [confirming, setConfirming] = useState(false);
  const [bought, setBought] = useState(false);
  const [onList, setOnList] = useState(wished);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => { if (wished) setOnList(true); }, [wished]); // the wishlist may load after the card first shows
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
      await repo.purchases.create({ itemId: made.id, date: today, store: item.brand ?? 'H&M', price: item.price!, currency: item.currency!, quantity: 1, notes: null });
      logPurchase(log, 'catalogue');
    });
    setBusy(false);
    if (failed) return setProblem(failed);
    setConfirming(false);
    setBought(true);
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
    onWished?.();
  };
  return (
    <li className="card item catalogue-tile">
      <div className="swatch"><ProductPhoto id={hmPhotoId(item.sku, item.source)} name={item.name} /></div>
      <div className="grow">
        <p className="title">{item.name}</p>
        <p className="muted">{[item.brand, item.colourFamily, item.price !== null && item.currency ? formatPrice(item.price, item.currency) : null].filter(Boolean).join(' · ')}</p>
        <div className="tile-actions">
          {problem && <p role="alert" className="error">{problem}</p>}
          {confirming && (
            <div className="buy-panel" role="group" aria-label={`Confirm purchase of ${item.name}`}>
              <p className="muted">{`${formatPrice(item.price ?? 0, item.currency ?? 'INR')} · ${item.brand ?? 'H&M'} · ${today}`}</p>
              <div className="buy-buttons">
                <button type="button" className="primary" disabled={busy} onClick={() => void buy()} aria-label={`Confirm purchase ${item.name}`}>Confirm purchase</button>
                <button type="button" disabled={busy} onClick={() => setConfirming(false)} aria-label={`Cancel purchase ${item.name}`}>Cancel</button>
              </div>
            </div>
          )}
          {bought && (
            <div role="status" className="bought">
              <p>Bought: added to your wardrobe and purchases (demo only: nothing was charged)</p>
              <p className="row"><Link href="/purchases">Purchases</Link><Link href="/">Wardrobe</Link></p>
            </div>
          )}
          <div className="buttons3">
            <button type="button" className="primary" disabled={!priced || confirming || bought || busy} onClick={() => setConfirming(true)} aria-label={`Buy now ${item.name}`}>Buy now</button>
            <button type="button" disabled={onList || busy} onClick={() => void wish()} aria-label={`Add to wishlist ${item.name}`}>{onList ? 'On your wishlist ✓' : 'Add to wishlist'}</button>
            <button type="button" onClick={onChoose} aria-label={`Choose ${item.name}`}>Add to wardrobe</button>
          </div>
          <SourceLink url={item.productUrl} />
        </div>
      </div>
    </li>
  );
}

/** The catalogue picker (FR-21): search by name or brand, filters, 40 per page, then the item form pre-filled. An empty catalogue says so and offers "Add my own". */
export function CatalogueView() {
  const repo = useRepository();
  const [draft, setDraft] = useState<CatalogueFilter>(NO_CATALOGUE_FILTER);
  const [applied, setApplied] = useState<CatalogueFilter>(NO_CATALOGUE_FILTER);
  const [rows, setRows] = useState<CatalogueItem[] | null>(null);
  const [next, setNext] = useState<CatalogueCursor | null>(null);
  const [brands, setBrands] = useState<string[]>([]);
  const [chosen, setChosen] = useState<CatalogueItem | null>(null);
  const [error, setError] = useState('');
  const [barcode, setBarcode] = useState<Exclude<BarcodeResult, { kind: 'invalid' | 'one' }> | null>(null); // a lookup that found none or several
  const [chosenCode, setChosenCode] = useState<string | undefined>(); // the padded code a single match was found with
  const [wishedKeys, setWishedKeys] = useState<ReadonlySet<string>>(new Set()); // what is already on the wishlist, so a card shows "On your wishlist" from the start
  const run = useRef(0); // only the newest request may change the screen
  const load = useCallback(async (after: CatalogueCursor | null) => {
    if (!repo) return;
    const mine = ++run.current;
    try {
      const page = await repo.catalogue.page(applied, after);
      if (mine !== run.current) return;
      setRows((old) => (after && old ? [...old, ...page.rows] : page.rows));
      setNext(page.next);
      setError('');
    } catch (e) { if (mine === run.current) setError(messageOf(e, false)); }
  }, [repo, applied]);
  useEffect(() => { void load(null); }, [load]);
  const jumped = useRef(false); // "Add by barcode" on the wardrobe links here with ?barcode=1: show the barcode section and focus its field, once
  useEffect(() => {
    if (!repo || jumped.current || typeof window === 'undefined' || !new URLSearchParams(window.location.search).has('barcode')) return;
    const section = document.querySelector<HTMLElement>('section[aria-label="Find by barcode"]');
    if (!section) return;
    jumped.current = true;
    section.scrollIntoView({ block: 'start' });
    section.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }, [repo, chosen]);
  useEffect(() => { if (repo) void repo.wishlist.list().then((w) => setWishedKeys(new Set(w.map((e) => e.photoId ?? e.name))), () => setWishedKeys(new Set())); }, [repo]);
  useEffect(() => { if (repo) void repo.catalogue.brands().then(setBrands, () => setBrands([])); }, [repo]);

  if (chosen) return <ItemForm catalogueStart={{ item: chosen, onCancel: () => setChosen(null) }} barcode={chosenCode} />;
  const pick = (patch: Partial<CatalogueFilter>) => { const n = { ...draft, ...patch }; setDraft(n); setApplied(n); };
  const filtered = JSON.stringify(applied) !== JSON.stringify(NO_CATALOGUE_FILTER);
  const caption = catalogueCaption(dataBackend(), HM_ARTICLES.length > 0, THIRD_PARTY_ITEMS.length > 0);
  return (
    <>
      <div className="row between">
        <h1>Catalogue</h1>
        <Link href="/items/new" className="button secondary">Add my own</Link>
      </div>
      {caption && <p className="muted" data-demo={caption.kind === 'hm' ? 'hm-catalogue' : 'catalogue'}>{caption.text}</p>}
      {repo && (
        <BarcodeLookup catalogue={repo.catalogue} onResult={(r) => {
          if (r.kind === 'one') { setBarcode(null); setChosenCode(r.gtin); setChosen(r.item); } else { setChosenCode(undefined); setBarcode(r); }
        }} />
      )}
      {barcode && (
        <div role="status">
          <p>{barcode.kind === 'none' ? noMatch(barcode.gtin) : severalMatches(barcode.items.length, barcode.gtin)}</p>
          <div className="row">
            {barcode.kind === 'many' && <ul className="list tiles">{barcode.items.map((i) => <CatalogueTile key={i.id} item={i} onChoose={() => { setChosenCode(barcode.gtin); setChosen(i); }} wished={wishedKeys.has(wishKey(i))} />)}</ul>}
            <Link href={addOwnWithBarcode(barcode.gtin)} className="button secondary">Add my own with this barcode</Link>
            <button type="button" onClick={() => setBarcode(null)}>Back to the catalogue</button>
          </div>
        </div>
      )}
      <form className="filters six" role="search" aria-label="Search the catalogue" onSubmit={(e) => { e.preventDefault(); setApplied(draft); }}>
        <label>Search by name or brand
          <input type="text" value={draft.q} maxLength={80} onChange={(e) => setDraft({ ...draft, q: e.target.value })} />
        </label>
        <label>Category
          <select value={draft.category} onChange={(e) => pick({ category: e.target.value })}>
            <option value="">All</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Brand
          <select value={draft.brand} onChange={(e) => pick({ brand: e.target.value })}>
            <option value="">All</option>
            {brands.map((b) => <option key={b}>{b}</option>)}
          </select>
        </label>
        <label>Colour family
          <select value={draft.colourFamily} onChange={(e) => pick({ colourFamily: e.target.value })}>
            <option value="">All</option>
            {COLOUR_FAMILIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Style
          <select value={draft.style} onChange={(e) => pick({ style: e.target.value })}>
            <option value="">All</option>
            {STYLES.map((s) => <option key={s} value={s}>{styleLabel(s)}</option>)}
          </select>
        </label>
        <button type="submit">Search</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <p aria-live="polite" className="muted">{rows === null ? 'Loading…' : `${rows.length} shown${next ? ', more available' : ''}`}</p>
      {rows !== null && rows.length === 0 && !error && (
        <div role="status">
          <p>{filtered ? 'Nothing in the catalogue matches. Change the search or the filters.' : 'The catalogue is empty for now.'}</p>
          <Link href="/items/new" className="button">Add my own</Link>
        </div>
      )}
      <ul className="list tiles">
        {(rows ?? []).map((i) => <CatalogueTile key={i.id} item={i} onChoose={() => setChosen(i)} wished={wishedKeys.has(wishKey(i))} />)}
      </ul>
      {next && <button type="button" onClick={() => void load(next)}>Show 40 more</button>}
    </>
  );
}
