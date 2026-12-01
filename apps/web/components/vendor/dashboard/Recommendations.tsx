'use client';
import Link from 'next/link';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { ProductPhoto } from '../../ui/ProductPhoto';
import type { Filters } from '../../../lib/demo-vendor-retail';
import { recommendations } from '../../../lib/demo-vendor-recommendations';

const KEY = 'sparta.demo.vendor.recs.v1';
const listeners = new Set<() => void>();
const read = (): 'shown' | 'hidden' => { try { return window.localStorage.getItem(KEY) === 'hidden' ? 'hidden' : 'shown'; } catch { return 'shown'; } };
const subscribe = (cb: () => void): (() => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const write = (v: 'shown' | 'hidden'): void => { try { window.localStorage.setItem(KEY, v); } catch { /* storage blocked: the toggle still works until the page reloads */ } listeners.forEach((l) => l()); };

/** The "Recommendations" section at the top of the vendor dashboard: the top actions for the filters, each with its reason. The shown or hidden choice is kept in this browser; the server render and the first client render are always "shown". */
export function Recommendations({ filters }: { filters: Filters }) {
  const state = useSyncExternalStore(subscribe, read, () => 'shown' as const);
  const toggle = useCallback(() => write(state === 'shown' ? 'hidden' : 'shown'), [state]);
  const recs = useMemo(() => recommendations(filters), [filters]);
  const shown = state === 'shown';
  return (
    <section className="vd-block vr" aria-labelledby="vr-title">
      <div className="vr-head">
        <h2 id="vr-title">Recommendations</h2>
        <button type="button" onClick={toggle} aria-expanded={shown} aria-controls="vr-body">{shown ? 'Hide' : 'Show'}</button>
      </div>
      <p className="muted">Top actions for the filters above, with the reason for each. Simulated demo data.</p>
      <div id="vr-body" hidden={!shown}>
        {recs.length === 0 ? <p className="vd-empty">Nothing needs action for these filters.</p> : (
          <ol className="vr-grid">
            {recs.map((r) => (
              <li key={r.id} className="vr-card">
                <p className="vr-kind"><span className="vr-rank">{r.rank}</span> {r.kind}</p>
                <div className="vr-photo"><ProductPhoto id={r.product.articleId} name={r.product.name} size="card" /></div>
                <h3 className="vr-title">{r.title}</h3>
                <p className="vr-because">{r.because}</p>
                <p className="vr-conf">Confidence: {r.confidence}</p>
                <p className="vr-impact">{r.impact}</p>
                <details className="vr-why">
                  <summary>Why this?</summary>
                  <ul>{r.evidence.map((e) => <li key={e}>{e}</li>)}</ul>
                </details>
                <Link className="button" href={r.action.href}>{r.action.label}</Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
