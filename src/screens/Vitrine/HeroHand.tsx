import { useEffect, useRef } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import type { MotionValue } from 'motion/react';
import { Shot } from './Shot';
import type { ShotProps } from './Shot';
import { useVitrineMotion } from './useVitrineMotion';
import styles from './Vitrine.module.css';

export interface HandCard {
  shot: ShotProps;
  /** Téléphone : un tap le ramène devant (pointeur grossier). */
  tap?: boolean;
}

/** Battage : arc de 380 ms, la carte passe devant à mi-course. */
const SHUFFLE = { duration: 0.38, times: [0, 0.5, 1], ease: [0.3, 0, 0.2, 1] as const };
const SHUFFLE_SWAP_MS = 190;
const SHUFFLE_SHIFT = 0.06; // part de la largeur de l'en-tête
const SHUFFLE_SPIN = 6;

/**
 * Les trois captures de l'en-tête tenues comme une main de cartes. Une fois posées, elles
 * restent immobiles : rien ne bouge au survol. Doigt : un tap sur un téléphone le bat et
 * le ramène devant. Souris ou mouvement réduit : simples captures, aucun écouteur.
 */
export function HeroHand({ cards }: { cards: HandCard[] }) {
  const { motionOk, fine } = useVitrineMotion();
  if (!motionOk || fine) return cards.map(({ shot }) => <Shot key={shot.asset} {...shot} />);
  return <Shuffle cards={cards} />;
}

function Shuffle({ cards }: { cards: HandCard[] }) {
  const inners = useRef<(HTMLDivElement | null)[]>([]);
  const busy = useRef(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Passe la carte devant en gardant les profondeurs de la composition (2, 3, 6…). */
  const toFront = (figure: HTMLElement) => {
    const figures = inners.current.map((el) => el?.parentElement).filter((f): f is HTMLElement => !!f);
    const depth = (f: HTMLElement) => Number(f.style.zIndex) || 0;
    const levels = figures.map(depth).sort((a, b) => a - b);
    const order = figures.filter((f) => f !== figure).sort((a, b) => depth(a) - depth(b));
    [...order, figure].forEach((f, i) => (f.style.zIndex = String(levels[i])));
  };

  const deal = (i: number, x: MotionValue<number>, rotate: MotionValue<number>) => {
    const figure = inners.current[i]?.parentElement;
    const art = figure?.parentElement;
    if (busy.current || !figure || !art) return;
    busy.current = true;
    const a = art.getBoundingClientRect();
    const f = figure.getBoundingClientRect();
    const dir = f.left + f.width / 2 < a.left + a.width / 2 ? -1 : 1;
    animate(x, [0, dir * SHUFFLE_SHIFT * art.clientWidth, 0], SHUFFLE);
    animate(rotate, [0, dir * SHUFFLE_SPIN, 0], { ...SHUFFLE, onComplete: () => (busy.current = false) });
    timer.current = window.setTimeout(() => toFront(figure), SHUFFLE_SWAP_MS);
  };

  return cards.map((card, i) => (
    <ShuffleCard key={card.shot.asset} card={card} innerRef={(el) => (inners.current[i] = el)} onDeal={(x, rotate) => deal(i, x, rotate)} />
  ));
}

function ShuffleCard({
  card: { shot, tap },
  innerRef,
  onDeal,
}: {
  card: HandCard;
  innerRef: (el: HTMLDivElement | null) => void;
  onDeal: (x: MotionValue<number>, rotate: MotionValue<number>) => void;
}) {
  const x = useMotionValue(0);
  const rotate = useMotionValue(0);
  return (
    <Shot
      {...shot}
      inner={(content) => (
        <motion.div ref={innerRef} className={styles.shotInner} style={{ x, rotate }} onClick={tap ? () => onDeal(x, rotate) : undefined}>
          {content}
        </motion.div>
      )}
    />
  );
}
