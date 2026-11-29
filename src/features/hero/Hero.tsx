/** Presentation layer: accessible navigation for the scroll-driven jewellery story. */
'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';

import {
  PORTRAIT_START,
  PORTRAIT_END,
  SCENE_EXIT_START,
  SCENE_EXIT_END,
} from './choreography';
import { LoadingScreen } from './LoadingScreen';
import { getStage, STORY_STAGES, transition } from './story';
import { useJewelleryStory } from './use-jewellery-story';

/** Renders the reference-inspired hero with a static, reduced-motion fallback. */
export function Hero(): ReactElement {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [hasStillImagery, setHasStillImagery] = useState(false);
  const { progress, renderState, loadingProgress } = useJewelleryStory(
    sectionRef,
    canvasRef,
    hasStillImagery,
  );
  const [dialogContent, setDialogContent] = useState<'maison' | 'piece'>(
    'maison',
  );
  const stage = getStage(progress);
  const portraitOpacity = transition(progress, PORTRAIT_START, PORTRAIT_END);

  function goToStage(index: number): void {
    const section = sectionRef.current;
    if (!section) return;
    const position = STORY_STAGES[Math.min(2, Math.max(0, index))].progress;
    const hasReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const viewport = section.firstElementChild as HTMLElement;
    const headerHeight = window.innerHeight - viewport.offsetHeight;
    window.scrollTo({
      top:
        window.scrollY +
        section.getBoundingClientRect().top -
        headerHeight +
        position * (section.offsetHeight - viewport.offsetHeight),
      behavior: hasReducedMotion ? 'instant' : 'smooth',
    });
  }
  function openDetails(content: 'maison' | 'piece'): void {
    setDialogContent(content);
    dialogRef.current?.showModal();
  }

  const isFallback = renderState === 'fallback';
  const stageStyle = {
    '--portrait-opacity': portraitOpacity,
    '--scene-opacity':
      1 - transition(progress, SCENE_EXIT_START, SCENE_EXIT_END),
  } as CSSProperties;

  return (
    <>
      <LoadingScreen
        isReady={renderState !== 'loading'}
        progress={loadingProgress}
      />
      <a className="skip-link" href="#signature">
        Skip the animation
      </a>
      <header className="site-header">
        <nav className="desktop-navigation" aria-label="Main navigation">
          <Link href="/products/arc-band">Collection</Link>
          <button onClick={(): void => goToStage(1)}>Craft</button>
          <button onClick={(): void => goToStage(0)}>Stones</button>
          <button onClick={(): void => openDetails('maison')}>Maison</button>
        </nav>
        <button
          className="mobile-menu"
          aria-label="About the maison"
          onClick={(): void => openDetails('maison')}
        >
          <span />
          <span />
        </button>
        <a className="wordmark" href="#" aria-label="Jems N Jewels home">
          JEMS N JEWELS
        </a>
        <button
          className="header-contact"
          onClick={(): void => openDetails('piece')}
        >
          The signature <span aria-hidden="true">+</span>
        </button>
      </header>
      <main>
        <section
          ref={sectionRef}
          className={`story ${isFallback ? 'story--fallback' : ''}`}
          aria-label="From stone to signature"
        >
          <div className="story-viewport" style={stageStyle}>
            <div className="breadcrumbs">
              <span>Home</span>
              <span aria-hidden="true">/</span>
              <span>Collection</span>
              <span aria-hidden="true">/</span>
              <span>The emerald</span>
            </div>
            <div className="story-headings" aria-live="polite">
              {STORY_STAGES.map((item, index): ReactElement => (
                <h1
                  key={item.title}
                  className={
                    stage === index
                      ? 'chapter-title is-active'
                      : 'chapter-title'
                  }
                  aria-hidden={stage !== index}
                >
                  {item.title}
                </h1>
              ))}
            </div>
            <div
              ref={canvasRef}
              className="jewellery-canvas"
              aria-hidden="true"
            />
            <figure className="portrait">
              {/* A native image avoids a runtime image service in the static export. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/emerald-editorial.webp"
                alt="An oval emerald in a four-prong gold setting, worn on a delicate gold necklace."
                width={1536}
                height={1024}
                fetchPriority="high"
              />
            </figure>
            <noscript>
              <div className="no-script-message">
                From stone to signature. Enable JavaScript to explore the live
                3D story.
              </div>
            </noscript>
            <div className="story-navigation" aria-label="Story chapters">
              <button
                className="chapter-arrow previous"
                aria-label="Previous chapter"
                disabled={stage === 0}
                onClick={(): void => goToStage(stage - 1)}
              >
                <span />
              </button>
              <button
                className="chapter-arrow next"
                aria-label="Next chapter"
                disabled={stage === 2}
                onClick={(): void => goToStage(stage + 1)}
              >
                <span />
              </button>
              <div className="chapter-dots">
                {STORY_STAGES.map((item, index): ReactElement => (
                  <button
                    key={item.label}
                    aria-label={item.label}
                    aria-current={stage === index ? 'step' : undefined}
                    onClick={(): void => goToStage(index)}
                  >
                    <span />
                  </button>
                ))}
              </div>
            </div>
            <div className="story-caption">
              <span>{STORY_STAGES[stage].label}</span>
              <span className="scroll-prompt">
                Scroll to discover <span aria-hidden="true">↓</span>
              </span>
              <span>Emerald · 18k gold</span>
            </div>
          </div>
        </section>
        <section id="signature" className="signature-section">
          <p>JEMS N JEWELS</p>
          <h2>From stone to signature.</h2>
          <Link className="text-button" href="/products/arc-band">
            Explore the Arc Band <span aria-hidden="true">+</span>
          </Link>
          <button className="replay-button" onClick={(): void => goToStage(0)}>
            Experience the story again
          </button>
        </section>
      </main>
      <button
        className="concierge-button"
        aria-label="About this piece"
        onClick={(): void => openDetails('piece')}
      >
        <span />
      </button>
      <dialog
        ref={dialogRef}
        className="details-dialog"
        onClick={(event): void => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <button
          className="dialog-close"
          aria-label="Close details"
          onClick={(): void => dialogRef.current?.close()}
        >
          ×
        </button>
        <p className="dialog-brand">JEMS N JEWELS</p>
        <h2>
          {dialogContent === 'piece'
            ? 'The emerald pendant.'
            : 'The art of becoming.'}
        </h2>
        <p>
          {dialogContent === 'piece'
            ? 'An oval emerald. An open gold setting. A delicate chain. Follow the making of a signature, one considered detail at a time.'
            : 'A study in transformation, from the character of a loose stone to a piece made to be worn. Explore the stone, the setting, and the signature through the story.'}
        </p>
        <button
          className="motion-toggle"
          onClick={(): void => {
            setHasStillImagery(!hasStillImagery);
            dialogRef.current?.close();
          }}
        >
          {hasStillImagery ? 'Enable the 3D story' : 'View with still imagery'}
        </button>
        <p className="demo-note">
          An interactive design study recreated from the supplied reference.
          Jewellery and campaign imagery are illustrative.
        </p>
        <button
          className="text-button"
          onClick={(): void => {
            dialogRef.current?.close();
            goToStage(dialogContent === 'piece' ? 2 : 0);
          }}
        >
          Explore the story <span aria-hidden="true">+</span>
        </button>
      </dialog>
    </>
  );
}
