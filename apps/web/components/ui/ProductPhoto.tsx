'use client';
import { useState } from 'react';
import type { ReactNode } from 'react';

export type PhotoSize = 'thumb' | 'card' | 'hero';

/**
 * The one component that shows an item's picture: the H&M product photograph of an item of the `hm-demo` source, from the same-origin route `/hm-image/<10 digits>`,
 * or a third-party brand photograph (`3p-<slug>`, local demo only) from `/3p-image/<slug>`.
 * With no id, an id of neither shape, or a photograph that fails to load (route off, file missing), it shows a plain neutral tile that says "No photo yet".
 * Nothing is drawn in its place: no illustration, no colour fill.
 */
/** The same-origin address of a photograph id: `/hm-image/<10 digits>` or, for a third-party brand photo (`3p-<slug>`), `/3p-image/<slug>`; null for any other id. */
export function photoSrc(id: string | null | undefined): string | null {
  if (!id) return null;
  if (/^[0-9]{10}$/.test(id)) return `/hm-image/${id}`;
  const third = /^3p-([a-z0-9][a-z0-9-]{0,119})$/.exec(id);
  return third ? `/3p-image/${third[1]}` : null;
}

export function ProductPhoto({ id, name, src, size }: { id: string | null | undefined; name: string; /** A picture stored in this browser (a data URL, no-login demo only): shown instead of `/hm-image/<id>`. */ src?: string | undefined; /** With a size the photo sits in a fixed 3:4 box on the paper background, never cropped or stretched: `thumb` is 40 by 53 px, `card` and `hero` fill the width of their parent. Without one, the picture fills whatever box the caller made. */ size?: PhotoSize | undefined; /** Accepted so older callers compile; never shown (no drawing stands in for a missing photo). */ children?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  const own = src !== undefined && src.startsWith('data:image/') ? src : null;
  const route = photoSrc(id);
  const inner = failed || (!own && route === null)
    ? <span className="no-photo" role="img" aria-label={`No photo yet for ${name}`}><span aria-hidden="true">No photo yet</span></span>
    : <img className="photo" src={own ?? route ?? ''} alt={name} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
  return size ? <span className={`pp pp-${size}`}>{inner}</span> : inner;
}
