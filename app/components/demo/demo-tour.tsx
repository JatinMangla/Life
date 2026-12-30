import { useEffect, useRef, useState } from 'react';
import { DemoButton } from './demo-kit';
import styles from './demo-shell.module.css';

export interface TourStep {
  title: string;
  body: string;
  /** Screen to open for this step. Stays on the current one when omitted. */
  view?: string;
  /**
   * `data-tour` value of the element to spotlight. When it is missing or
   * hidden (the sidebar on a phone) the card is centred instead.
   */
  target?: string;
}

export interface DemoTourProps {
  steps: readonly TourStep[];
  index: number;
  view: string;
  onGo: (view: string) => void;
  onStep: (index: number) => void;
  onEnd: () => void;
}

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const GAP = 12;
const EDGE = 16;

export const DemoTour = ({ steps, index, view, onGo, onStep, onEnd }: DemoTourProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box>();
  const [position, setPosition] = useState<{ top: number; left: number }>();
  const step = steps[index]!;
  const isLast = index === steps.length - 1;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog?.open) dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    if (step.view && step.view !== view) onGo(step.view);
    // Only when the step changes: Back during the tour must not be undone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    const find = () =>
      step.target
        ? document.querySelector<HTMLElement>(`[data-demo] [data-tour="${step.target}"]`)
        : null;

    const measure = () => {
      const card = cardRef.current;
      if (!card) return;

      const rect = find()?.getBoundingClientRect();
      const onScreen =
        rect && rect.width > 0 && rect.right > 0 && rect.left < window.innerWidth;
      const cardWidth = card.offsetWidth;
      const cardHeight = card.offsetHeight;
      const maxLeft = window.innerWidth - cardWidth - EDGE;
      const maxTop = window.innerHeight - cardHeight - EDGE;

      if (!onScreen) {
        setBox(undefined);
        setPosition({ top: Math.max(EDGE, maxTop / 2), left: Math.max(EDGE, maxLeft / 2) });
        return;
      }

      const top = Math.max(rect.top - 6, 4);
      const bottom = Math.min(rect.bottom + 6, window.innerHeight - 4);

      setBox({ top, left: rect.left - 6, width: rect.width + 12, height: bottom - top });

      // Below, else above, else beside; a target filling the screen gets the
      // card over its bottom edge.
      let cardTop = bottom + GAP;
      let cardLeft = rect.left;

      if (cardTop > maxTop) cardTop = top - GAP - cardHeight;
      if (cardTop < EDGE) {
        cardTop = Math.min(Math.max(rect.top, EDGE), maxTop);
        if (rect.right + GAP * 2 <= maxLeft) cardLeft = rect.right + GAP * 2;
        else if (rect.left - GAP * 2 - cardWidth >= EDGE) {
          cardLeft = rect.left - GAP * 2 - cardWidth;
        } else cardTop = maxTop;
      }

      setPosition({ top: cardTop, left: Math.min(Math.max(EDGE, cardLeft), maxLeft) });
    };

    // The target may belong to a screen that is still mounting.
    const timers = [0, 80, 300].map(delay =>
      setTimeout(() => {
        find()?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        measure();
      }, delay)
    );

    window.addEventListener('resize', measure);

    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', measure);
    };
  }, [step.target, index, view]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.tour}
      aria-labelledby="demo-tour-title"
      aria-describedby="demo-tour-body"
      onCancel={onEnd}
    >
      <div className={styles.tourRing} data-empty={!box} style={box} />
      <div
        ref={cardRef}
        className={styles.tourCard}
        style={position ?? { visibility: 'hidden' }}
      >
        <p className={styles.tourCount}>
          {index + 1} of {steps.length}
        </p>
        <div aria-live="polite">
          <h2 id="demo-tour-title">{step.title}</h2>
          <p id="demo-tour-body">{step.body}</p>
        </div>
        <div className={styles.tourActions}>
          {!isLast && (
            <DemoButton variant="ghost" onClick={onEnd}>
              Skip tour
            </DemoButton>
          )}
          <span />
          {index > 0 && <DemoButton onClick={() => onStep(index - 1)}>Back</DemoButton>}
          <DemoButton variant="primary" onClick={() => (isLast ? onEnd() : onStep(index + 1))}>
            {isLast ? 'Finish' : 'Next'}
          </DemoButton>
        </div>
      </div>
    </dialog>
  );
};
