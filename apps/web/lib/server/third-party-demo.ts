/// <reference types="node" />
import { resolve, sep } from 'node:path';

/**
 * THE ONLY MODULE THAT READS `THIRD_PARTY_DEMO_IMAGE_ROOT` (local demo only, 2026-12-03).
 *
 * The variable names the local folder of third-party brand photos (`3Pimages`: `<slug>.jpg` files and `catalogue.json`). The demo start script sets it in the
 * server process environment only (`start-demo.sh --3p`). Unset (or empty) means the photograph route is off and answers 404. Nothing from that folder is committed.
 */
export const THIRD_PARTY_SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;

const imageRoot = (): string | null => {
  const root = process.env.THIRD_PARTY_DEMO_IMAGE_ROOT;
  return root ? resolve(root) : null;
};

/** `<root>/<slug>.jpg` for a slug of lower-case letters, digits and hyphens, or null when the route is off, the slug is not of that shape, or the path would leave the root. */
export function thirdPartyImagePath(slug: string): string | null {
  const root = imageRoot();
  if (root === null || !THIRD_PARTY_SLUG.test(slug)) return null;
  const file = resolve(root, `${slug}.jpg`);
  return file.startsWith(root + sep) ? file : null;
}
