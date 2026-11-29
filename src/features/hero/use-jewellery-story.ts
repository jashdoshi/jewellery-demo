/** UI adapter: owns scroll observation, reduced motion, and the disposable renderer. */
'use client';

import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

import type { JewelleryScene } from './scene';
import { clampUnit } from './story';

interface StoryState {
  readonly progress: number;
  readonly renderState: 'loading' | 'ready' | 'fallback';
}

/** Connects the browser's scroll and motion preference to the jewellery renderer. */
export function useJewelleryStory(
  sectionRef: RefObject<HTMLElement | null>,
  canvasRef: RefObject<HTMLDivElement | null>,
  hasStillImagery: boolean,
): StoryState {
  const [progress, setProgress] = useState(0);
  const [renderState, setRenderState] = useState<
    'loading' | 'ready' | 'fallback'
  >('loading');
  useEffect((): (() => void) => {
    const section = sectionRef.current;
    const container = canvasRef.current;
    if (!section || !container) return (): void => {};
    let scene: JewelleryScene | undefined;
    let isDisposed = false;
    let frameId = 0;
    let currentProgress = 0;
    let targetProgress = 0;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');

    function draw(): void {
      currentProgress += (targetProgress - currentProgress) * 0.14;
      if (Math.abs(targetProgress - currentProgress) < 0.0001)
        currentProgress = targetProgress;
      scene?.update(currentProgress);
      setProgress(currentProgress);
      frameId =
        currentProgress === targetProgress ? 0 : requestAnimationFrame(draw);
    }
    function handleScroll(): void {
      if (!section || media.matches || hasStillImagery) return;
      const viewport = section.firstElementChild as HTMLElement;
      const headerHeight = window.innerHeight - viewport.offsetHeight;
      const distance = section.offsetHeight - viewport.offsetHeight;
      targetProgress = clampUnit(
        (headerHeight - section.getBoundingClientRect().top) /
          Math.max(1, distance),
      );
      if (!frameId) frameId = requestAnimationFrame(draw);
    }
    function handleResize(): void {
      scene?.resize();
      handleScroll();
    }
    async function initialize(): Promise<void> {
      try {
        if (media.matches || hasStillImagery) {
          setRenderState('fallback');
          return;
        }
        const { createJewelleryScene } = await import('./scene');
        if (isDisposed || !container || media.matches || hasStillImagery)
          return;
        scene = createJewelleryScene(container);
        setRenderState('ready');
        handleScroll();
      } catch (error: unknown) {
        if (!isDisposed) setRenderState('fallback');
        // Native error reporting preserves diagnostics without a telemetry service.
        window.reportError?.(error);
      }
    }
    function handleMotionChange(): void {
      scene?.dispose();
      scene = undefined;
      cancelAnimationFrame(frameId);
      frameId = 0;
      void initialize();
    }
    function handleContextLoss(event: Event): void {
      event.preventDefault();
      setRenderState('fallback');
    }
    void initialize();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    media.addEventListener('change', handleMotionChange);
    container.addEventListener('webglcontextlost', handleContextLoss, true);
    return (): void => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      scene?.dispose();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      media.removeEventListener('change', handleMotionChange);
      container.removeEventListener(
        'webglcontextlost',
        handleContextLoss,
        true,
      );
    };
  }, [sectionRef, canvasRef, hasStillImagery]);

  return { progress, renderState };
}
