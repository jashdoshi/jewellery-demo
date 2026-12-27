'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';

import type { BandDimensions, MetalColour } from './band-model';
import type { BandViewer } from './band-viewer';

type ViewState = 'loading' | 'ready' | 'failed';

/**
 * Presentation: the band in 3D, turning on its own, that the shopper can drag round. The photograph shows until the
 * model is ready and stays if WebGL is unavailable, so the page never shows an empty frame.
 */
export function Band360({
  band,
  colour,
  poster,
  title,
}: {
  band: BandDimensions;
  colour: MetalColour;
  poster: string;
  title: string;
}): ReactElement {
  const stageRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<BandViewer | undefined>(undefined);
  const colourRef = useRef(colour);
  const [state, setState] = useState<ViewState>('loading');

  useEffect((): (() => void) | undefined => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    let isDisposed = false;
    function handleResize(): void {
      viewerRef.current?.resize();
    }
    async function start(): Promise<void> {
      try {
        // Loaded only on pages with a model, so other product pages don't carry three.js.
        const { createBandViewer } = await import('./band-viewer');
        if (isDisposed || !stage) return;
        viewerRef.current = createBandViewer(stage, band, colourRef.current);
        setState('ready');
      } catch (error: unknown) {
        if (!isDisposed) setState('failed');
        // Native error reporting keeps the diagnostics without a telemetry service.
        window.reportError?.(error);
      }
    }
    void start();
    window.addEventListener('resize', handleResize);
    return (): void => {
      isDisposed = true;
      window.removeEventListener('resize', handleResize);
      viewerRef.current?.dispose();
      viewerRef.current = undefined;
    };
  }, [band]);

  useEffect((): void => {
    colourRef.current = colour;
    viewerRef.current?.setColour(colour);
  }, [colour]);

  return (
    <figure className="is-lead ah-band-360" data-state={state}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="ah-band-360-poster"
        src={poster}
        alt={`${title}, shown in 3D: drag to turn it`}
        fetchPriority="high"
      />
      <div ref={stageRef} className="ah-band-360-stage" aria-hidden="true" />
      {state === 'ready' && (
        <figcaption className="ah-band-360-hint">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              d="M4 12a8 8 0 0 1 14.9-4M20 12a8 8 0 0 1-14.9 4M19 3v5h-5M5 21v-5h5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
          </svg>
          Drag to turn
        </figcaption>
      )}
    </figure>
  );
}
