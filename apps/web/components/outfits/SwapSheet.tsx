import { useEffect, useRef } from 'react';
import type { Slot } from '@sparta/rules';
import { deltaText } from '../../lib/demo-outfit-scores';
import { SLOT_LABEL } from '../../lib/suggestions-view-model';
import type { StoredItem } from '../../lib/repository';
import { ProductPhoto } from '../ui/ProductPhoto';
import styles from './outfits.module.css';

/** The choices for one slot, most similar first (FR-53). It sits under the card; focus moves to it on open and Escape closes it. */
export function SwapSheet({ slot, choices, items, onPick, onClose, featured = [], original, deltas, titleId = 'swap-title' }: {
  slot: Slot;
  choices: readonly string[];
  /** Demo, ranks 4 to 10: the choices (a subset of `choices`) that come from the top three outfits; they are listed first under "From your top 3". */
  featured?: readonly string[];
  /** Demo, top three: the piece the engine first picked for this slot; listed first under "ORIGINAL PICK" (it is also in `choices`). */
  original?: string;
  /** Demo: for each choice, the change in the outfit's guide score if it were used (shown as "+4", "−7" or "±0"). Without it nothing is shown (outside the demo). */
  deltas?: ReadonlyMap<string, number>;
  titleId?: string;
  items: ReadonlyMap<string, StoredItem>;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <section className={styles.sheet} aria-labelledby={titleId} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <h3 id={titleId} tabIndex={-1} ref={heading}>Swap {SLOT_LABEL[slot].toLowerCase()}</h3>
      {choices.length === 0 ? (
        <p className="muted">No other item fits here and keeps the outfit valid.</p>
      ) : (
        <>
          {original && <h4 className={styles.sheetGroup}>ORIGINAL PICK</h4>}
          {original && <ChoiceList ids={[original]} items={items} onPick={onPick} deltas={deltas} />}
          {featured.length > 0 && <h4 className={styles.sheetGroup}>From your top 3</h4>}
          <ChoiceList ids={featured} items={items} onPick={onPick} deltas={deltas} />
          {featured.length > 0 && choices.filter((id) => id !== original).length > featured.length && <h4 className={styles.sheetGroup}>Other choices</h4>}
          <ChoiceList ids={choices.filter((id) => !featured.includes(id) && id !== original)} items={items} onPick={onPick} deltas={deltas} />
        </>
      )}
      <button type="button" onClick={onClose}>Cancel</button>
    </section>
  );
}

function ChoiceList({ ids, items, onPick, deltas }: { ids: readonly string[]; items: ReadonlyMap<string, StoredItem>; onPick: (id: string) => void; deltas: ReadonlyMap<string, number> | undefined }) {
  if (ids.length === 0) return null;
  return (
    <ul className={styles.choices}>
      {ids.map((id) => {
        const item = items.get(id);
        const change = deltas?.get(id);
        const label = change === undefined ? null : (deltaText(change) ?? '±0');
        return (
          <li key={id}>
            <button type="button" className={styles.choice} onClick={() => onPick(id)} aria-label={`Use ${item?.name ?? id}${label ? `, score ${label}` : ''}`}>
              <span className="thumb"><ProductPhoto id={item?.photoId} name={item?.name ?? id} /></span>
              <span>{item?.name ?? id}<span className="muted"> {item?.subType}</span></span>
              {label && <span className={`${styles.choiceDelta} ${change! > 0 ? styles.raised : styles.lowered}`}>{label}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
