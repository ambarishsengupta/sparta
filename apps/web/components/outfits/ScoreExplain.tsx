import { GARMENT_MODEL_NOTE, NO_PIECE, formulaText } from '../../lib/demo-guide-score';
import type { GuideScore } from '../../lib/demo-guide-score';
import { SLOT_LABEL } from '../../lib/suggestions-view-model';
import styles from './outfits.module.css';

/**
 * "How this score works" (no-login demo only): the closest guide look, one table row per look slot, the formula, the setting rule, and the line that the garment model is off.
 * The table scrolls sideways inside its own box, so the page itself never does.
 */
export function ScoreExplain({ score, label }: { score: GuideScore; label: string }) {
  const { look } = score;
  const where = look.activity ? `${look.setting} / ${look.activity}` : look.setting;
  return (
    <details className={styles.explain}>
      <summary>How this score works</summary>
      <p>{`Closest guide look: ${look.id} ${look.title}, ${where}, ${look.seasons.join(' + ')}`}</p>
      <div className={styles.tableBox} role="region" aria-label={`Slot by slot scores for ${label}`} tabIndex={0}>
        <table className={styles.scoreTable}>
          <thead>
            <tr><th scope="col">Slot</th><th scope="col">Your piece</th><th scope="col">Guide piece</th><th scope="col">Shape</th><th scope="col">ΔE</th><th scope="col">Closeness</th></tr>
          </thead>
          <tbody>
            {score.slots.map((s) => (
              <tr key={s.slot}>
                <th scope="row">{SLOT_LABEL[s.slot]}</th>
                <td>{s.ownName ?? NO_PIECE}</td>
                <td>{s.guideName}</td>
                <td>{s.note ? '–' : `${s.shape} ${s.sameSubType ? 'same sub-type' : 'different sub-type'}`}</td>
                <td>{s.deltaE === null ? '–' : s.deltaE.toFixed(1)}</td>
                <td>{s.closeness.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{formulaText(score)}</p>
      <p className="muted">closeness = 0.6 × shape + 0.4 × colour; colour = 1 − ΔE / 100 (CIE76, never below 0). Guide piece colours are approximate, chosen by name.</p>
      <p className="muted">{score.rule}</p>
      <p className="muted">{GARMENT_MODEL_NOTE}</p>
    </details>
  );
}
