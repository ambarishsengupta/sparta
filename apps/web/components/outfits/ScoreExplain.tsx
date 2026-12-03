import { GARMENT_MODEL_NOTE, NO_PIECE, SHAPE_CLOSE_FROM, lookMatchText, scoreText } from '../../lib/demo-guide-score';
import type { GuideScore, SlotMatch } from '../../lib/demo-guide-score';
import { SLOT_LABEL } from '../../lib/suggestions-view-model';
import styles from './outfits.module.css';

/**
 * "Why this outfit and score" (no-login demo only, score version 2): the three closest guide looks, the slot table of the closest one, the look match
 * (the average of the three), each rule and penalty that applied, the score sum, the setting rule, and the line that the garment model is off; then, when there are any, "Rules it meets" (the engine's reasons for the outfit).
 * The table scrolls sideways inside its own box, so the page itself never does.
 */
const lookTitle = (look: GuideScore['closest']['look']): string => `${look.id} ${look.title}, ${look.activity ? `${look.setting} / ${look.activity}` : look.setting}, seasons: ${look.seasons.join(' + ')}`;
const slotLabel = (s: SlotMatch): string => (s.slot === 'accessory' ? 'Belt' : SLOT_LABEL[s.slot]);
const shapeWords = (s: SlotMatch): string => (s.sameSubType ? 'same sub-type' : s.shape >= SHAPE_CLOSE_FROM ? 'close sub-type' : 'different sub-type');

export function ScoreExplain({ score, label, reasons = [] }: { score: GuideScore; label: string; reasons?: readonly string[] }) {
  return (
    <details className={styles.explain}>
      <summary>Why this outfit and score</summary>
      <p>The three closest guide looks:</p>
      <ol>
        {score.looks.map((l) => <li key={l.look.id}>{`${lookTitle(l.look)}: look match ${(100 * l.match).toFixed(1)}`}</li>)}
      </ol>
      <p>{`The closest, slot by slot (${score.closest.look.id}):`}</p>
      <div className={styles.tableBox} role="region" aria-label={`Slot by slot scores for ${label}`} tabIndex={0}>
        <table className={styles.scoreTable}>
          <thead>
            <tr><th scope="col">Slot</th><th scope="col">Your piece</th><th scope="col">Guide piece</th><th scope="col">Shape</th><th scope="col">Weight</th><th scope="col">ΔE</th><th scope="col">Closeness</th></tr>
          </thead>
          <tbody>
            {score.closest.slots.map((s) => (
              <tr key={s.slot}>
                <th scope="row">{slotLabel(s)}</th>
                <td>{s.ownName ?? s.note ?? NO_PIECE}</td>
                <td>{s.guideName}</td>
                <td>{s.note ? '–' : `${s.shape} ${shapeWords(s)}`}</td>
                <td>{s.weight}</td>
                <td>{s.deltaE === null ? '–' : s.deltaE.toFixed(1)}</td>
                <td>{s.closeness.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{lookMatchText(score)}</p>
      {score.parts.map((p) => <p key={p.id}>{p.text}</p>)}
      <p>{scoreText(score)}</p>
      <p className="muted">closeness = 0.6 × shape + 0.4 × colour; slots weighted top 0.25, bottom 0.25, layer 0.2, shoes 0.2, belt 0.1. colour = 1 − ΔE / 100 (CIE76, never below 0). Guide piece colours are approximate, chosen by name.</p>
      <p className="muted">{score.rule}</p>
      <p className="muted">{GARMENT_MODEL_NOTE}</p>
      {reasons.length > 0 && (
        <>
          <h4 className={styles.sheetGroup}>Rules it meets</h4>
          <ul className={styles.reasons} aria-label={`Rules it meets, ${label}`}>
            {reasons.map((r, i) => <li key={`${i}-${r}`}>{r}</li>)}
          </ul>
        </>
      )}
    </details>
  );
}
