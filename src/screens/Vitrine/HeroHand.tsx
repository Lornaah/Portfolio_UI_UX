import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { animate, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import type { MotionValue } from 'motion/react';
import { Shot } from './Shot';
import type { ShotProps } from './Shot';
import { useVitrineMotion } from './useVitrineMotion';
import styles from './Vitrine.module.css';

export interface HandCard {
  shot: ShotProps;
  /** Ouverture de l'éventail : rotation (°) et décalage (cqw) aux bords de l'en-tête. */
  spin: number;
  shift: number;
  /** Téléphone : un tap le ramène devant (pointeur grossier). */
  tap?: boolean;
}

/** Ressort de l'éventail : des cartes un peu lourdes. */
const FAN_SPRING = { stiffness: 170, damping: 20, mass: 1.2 };
/** Battage : arc de 380 ms, la carte passe devant à mi-course. */
const SHUFFLE = { duration: 0.38, times: [0, 0.5, 1], ease: [0.3, 0, 0.2, 1] as const };
const SHUFFLE_SWAP_MS = 190;
const SHUFFLE_SHIFT = 0.06; // part de la largeur de l'en-tête
const SHUFFLE_SPIN = 6;

/**
 * Les trois captures de l'en-tête tenues comme une main de cartes. Souris : elles
 * s'ouvrent en éventail selon la position du pointeur (le téléphone de devant part à
 * l'opposé) et l'ombre imprimée suit la lumière. Doigt : un tap sur un téléphone le bat
 * et le ramène devant. Mouvement réduit : simples captures, aucun écouteur.
 */
export function HeroHand({ cards, artRef }: { cards: HandCard[]; artRef: RefObject<HTMLDivElement | null> }) {
  const { motionOk, fine } = useVitrineMotion();
  if (!motionOk) return cards.map(({ shot }) => <Shot key={shot.asset} {...shot} />);
  return fine ? <Fan cards={cards} artRef={artRef} /> : <Shuffle cards={cards} />;
}

function Fan({ cards, artRef }: { cards: HandCard[]; artRef: RefObject<HTMLDivElement | null> }) {
  const pointer = useMotionValue(0);
  const spread = useSpring(pointer, FAN_SPRING);

  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = art.getBoundingClientRect();
      pointer.set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)));
    };
    const onLeave = () => pointer.set(0);
    art.addEventListener('pointermove', onMove);
    art.addEventListener('pointerleave', onLeave);
    return () => {
      art.removeEventListener('pointermove', onMove);
      art.removeEventListener('pointerleave', onLeave);
    };
  }, [artRef, pointer]);

  return cards.map((card) => <FanCard key={card.shot.asset} card={card} spread={spread} />);
}

function FanCard({ card: { shot, spin, shift }, spread }: { card: HandCard; spread: MotionValue<number> }) {
  const ref = useRef<HTMLDivElement>(null);
  const rotate = useTransform(spread, [-1, 1], [-spin, spin]);
  const x = useTransform(spread, (v) => `${v * shift}cqw`);

  // L'ombre imprimée suit la lumière (variable CSS posée sur la figure, sans rendu React)
  useEffect(() => {
    const figure = ref.current?.parentElement;
    if (!figure) return;
    const off = spread.on('change', (v) => figure.style.setProperty('--sx', `${(-v * 0.4).toFixed(3)}cqw`));
    return () => {
      off();
      figure.style.removeProperty('--sx');
    };
  }, [spread]);

  return (
    <Shot
      {...shot}
      inner={(content) => (
        <motion.div ref={ref} className={styles.shotInner} style={{ x, rotate }}>
          {content}
        </motion.div>
      )}
    />
  );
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
