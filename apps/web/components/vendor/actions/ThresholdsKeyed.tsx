'use client';
import { Fragment, type ReactNode } from 'react';
import { useThresholdsVersion } from './hooks';

/**
 * Mounts its children again whenever the alert thresholds change, so the screens that work out stock statuses once (in useMemo) show the limits now in force.
 * The first render uses the factory limits (2 and 12 weeks), exactly as the server did, so hydration matches; the limits saved in this browser arrive straight after.
 */
export function ThresholdsKeyed({ children }: { children: ReactNode }) {
  const version = useThresholdsVersion();
  return <Fragment key={version}>{children}</Fragment>;
}
