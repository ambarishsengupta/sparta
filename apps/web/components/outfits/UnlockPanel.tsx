import type { UnlockSuggestion } from '@sparta/rules';
import { unlockKey, unlockLabel } from '../../lib/wishlist';
import { unlockPhotoId } from '../../lib/demo-hm';
import { NO_GAIN_TEXT, gainText, shownGains } from '../../lib/demo-unlock-gain';
import type { UnlockGains } from '../../lib/demo-unlock-gain';
import { ProductPhoto } from '../ui/ProductPhoto';
import styles from './outfits.module.css';

/**
 * Wardrobe unlock (FR-59b): up to three things to add, each with a photo of a similar piece (no price or store), each one tap from the wishlist.
 * Demo (`gains` set, see lib/demo-unlock-gain.ts): the three that raise the best score the most, "best Work score 80 → 92 (+12)", with the new-outfit count as a muted second line;
 * when none raises it, one sentence says so. Without `gains` it is the engine's list ranked by new outfits, as always.
 */
export function UnlockPanel({ entries, listed, onAdd, gains }: { entries: readonly UnlockSuggestion[]; listed: ReadonlySet<string>; onAdd: (e: UnlockSuggestion) => void; gains?: UnlockGains | null }) {
  if (gains) {
    const rows = shownGains(gains);
    return (
      <section className={styles.unlock} aria-labelledby="unlock-title">
        <h2 id="unlock-title">Wardrobe unlock</h2>
        <p className="muted">What would raise your best score for this occasion the most. Worked out in this browser; nothing is sent anywhere.</p>
        {rows.length === 0 && <p>{NO_GAIN_TEXT(gains.occasion)}</p>}
        {rows.length > 0 && (
          <ul className="list">
            {rows.map((r) => {
              const e = r.suggestion;
              const done = listed.has(unlockKey({ subType: e.subType, colourFamily: e.colourFamily }));
              return (
                <li key={`${e.subType}|${e.colourFamily}`} className="card">
                  <span className="thumb"><ProductPhoto id={unlockPhotoId(e.subType, e.colourFamily)} name={`${e.colourFamily} ${e.subType}`} /></span>
                  <span className="grow">
                    <span className={`title ${styles.unlockLine}`}>{gainText(gains, r)}</span>
                    <span className={`muted ${styles.unlockLine}`}>{`${e.newOutfits} new outfit${e.newOutfits === 1 ? '' : 's'}`}</span>
                  </span>
                  <button type="button" disabled={done} onClick={() => onAdd(e)} aria-label={`${done ? 'On wishlist' : 'Add to wishlist'}: ${e.colourFamily} ${e.subType}`}>
                    {done ? 'On wishlist' : 'Add to wishlist'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  }
  if (entries.length === 0) return null;
  return (
    <section className={styles.unlock} aria-labelledby="unlock-title">
      <h2 id="unlock-title">Wardrobe unlock</h2>
      <p className="muted">What would give you the most new outfits for this occasion. Worked out in this browser; nothing is sent anywhere.</p>
      <ul className="list">
        {entries.map((e) => {
          const done = listed.has(unlockKey({ subType: e.subType, colourFamily: e.colourFamily }));
          return (
            <li key={`${e.subType}|${e.colourFamily}`} className="card">
              <span className="thumb"><ProductPhoto id={unlockPhotoId(e.subType, e.colourFamily)} name={`${e.colourFamily} ${e.subType}`} /></span>
              <span className="grow title">{unlockLabel(e)}</span>
              <button type="button" disabled={done} onClick={() => onAdd(e)} aria-label={`${done ? 'On wishlist' : 'Add to wishlist'}: ${e.colourFamily} ${e.subType}`}>
                {done ? 'On wishlist' : 'Add to wishlist'}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
