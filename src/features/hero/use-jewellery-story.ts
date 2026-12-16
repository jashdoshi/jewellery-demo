/** UI adapter: owns scroll observation, reduced motion, and the disposable renderer. */
'use client';

import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

import type { JewelleryScene, JewellerySceneOptions } from './scene';
import { clampUnit } from './story';

const SCROLL_RESPONSE_MS = 90;
const MAX_FRAME_DELTA_MS = 64;

interface StoryState {
  readonly progress: number;
  readonly loadingProgress: number;
  readonly renderState: 'loading' | 'ready' | 'fallback';
}

/** Connects the browser's scroll and motion preference to the jewellery renderer. */
export function useJewelleryStory(
  sectionRef: RefObject<HTMLElement | null>,
  canvasRef: RefObject<HTMLDivElement | null>,
  hasStillImagery: boolean,
  options?: JewellerySceneOptions,
): StoryState {
  const [progress, setProgress] = useState(0);
  const [loadingProgress, setLoadingProgress] = useState(0);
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
    let previousFrameTime: number | undefined;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');

    function draw(frameTime: number): void {
      const elapsed =
        previousFrameTime === undefined
          ? 16
          : Math.min(frameTime - previousFrameTime, MAX_FRAME_DELTA_MS);
      previousFrameTime = frameTime;
      const damping = 1 - Math.exp(-elapsed / SCROLL_RESPONSE_MS);
      currentProgress += (targetProgress - currentProgress) * damping;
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
      if (!frameId) {
        previousFrameTime = undefined;
        frameId = requestAnimationFrame(draw);
      }
    }
    function handleResize(): void {
      scene?.resize();
      handleScroll();
    }
    async function initialize(): Promise<void> {
      try {
        setLoadingProgress(0.15);
        if (media.matches || hasStillImagery) {
          setLoadingProgress(1);
          setRenderState('fallback');
          return;
        }
        const { createJewelleryScene } = await import('./scene');
        if (isDisposed || !container || media.matches || hasStillImagery)
          return;
        setLoadingProgress(0.55);
        scene = createJewelleryScene(container, options);
        setLoadingProgress(0.9);
        await document.fonts.ready;
        if (isDisposed) return;
        setLoadingProgress(1);
        setRenderState('ready');
        handleScroll();
      } catch (error: unknown) {
        if (!isDisposed) {
          setLoadingProgress(1);
          setRenderState('fallback');
        }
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
  }, [sectionRef, canvasRef, hasStillImagery, options]);

  return { progress, renderState, loadingProgress };
}
