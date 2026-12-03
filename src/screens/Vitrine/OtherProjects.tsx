import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { ImageSlot } from '../../components/ImageSlot';
import { otherProjects, otherProjectsCopy as copy } from '../../data/vitrine';
import { FitText } from './FitText';
import styles from './Vitrine.module.css';

const pad = (n: number) => String(n).padStart(2, '0');
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Tranches visibles de part et d'autre de la carte ouverte (la 4e, de largeur nulle, sert d'entrée et de sortie). */
const REACH = 4;
const OFFSETS = Array.from({ length: REACH * 2 + 1 }, (_, i) => i - REACH);
const SIZE_CLASS = [styles.slideOn, styles.slide1, styles.slide2, styles.slide3, styles.slide4];
const SWIPE_PX = 40;

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * « Autres projets » : carrousel en cascade, en boucle.
 * Chaque tranche est un vrai projet voisin. Au changement, la carte ouverte se replie
 * en tranche pendant que sa voisine s'élargit (transitions CSS sur la largeur),
 * puis la légende apparaît en fondu. Les éléments sont indexés par leur position
 * absolue (`pos`) pour que React conserve le même nœud d'une place à l'autre.
 */
export function OtherProjects() {
  const [pos, setPos] = useState(0);
  const swipeX = useRef<number | null>(null);
  const count = otherProjects.length;
  const index = mod(pos, count);
  const project = otherProjects[index];
  const number = pad(copy.firstNumber + index);
  const go = (delta: number) => setPos((p) => p + delta);

  const onPointerDown = (e: PointerEvent) => {
    swipeX.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (swipeX.current === null) return;
    const dx = e.clientX - swipeX.current;
    swipeX.current = null;
    if (Math.abs(dx) > SWIPE_PX) go(dx < 0 ? 1 : -1);
  };

  return (
    <section className={`${styles.section} ${styles.others}`} id="autres">
      <h2 className={styles.othersTitle} aria-label={copy.titleLabel}>
        <FitText height={87} y={85} size={111}>{copy.title}</FitText>
      </h2>
      <p className={`${styles.body} ${styles.othersIntro}`}>{copy.intro}</p>

      <div
        className={styles.cascade}
        role="group"
        aria-roledescription="carrousel"
        aria-label={copy.carouselLabel}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeX.current = null)}
      >
        {OFFSETS.map((offset) => {
          const p = pos + offset;
          const item = otherProjects[mod(p, count)];
          const active = offset === 0;
          return (
            <figure
              key={p}
              className={`${styles.slide} ${SIZE_CLASS[Math.abs(offset)]}`}
              aria-hidden={!active}
              aria-label={active ? item.title : undefined}
              onClick={active || Math.abs(offset) === REACH ? undefined : () => go(offset)}
            >
              <ImageSlot
                id={`vitrine.other.${item.id}`}
                className={styles.slideImage}
                placeholder={<span className={styles.shotLabel}>Capture provisoire</span>}
              />
              <figcaption className={styles.caption}>
                <span className={styles.captionNumber}>{pad(copy.firstNumber + mod(p, count))}</span>
                <span className={styles.captionTitle}>{item.title}</span>
                <span className={styles.captionTags}>
                  {item.tags.map((t) => <span key={t} className={styles.tag}>{t}</span>)}
                </span>
              </figcaption>
            </figure>
          );
        })}
      </div>

      <div className={styles.cascadeFooter}>
        <p className={`${styles.body} ${styles.cascadeDesc}`}>{project.desc}</p>
        <div className={styles.cascadeNav}>
          <button type="button" className={styles.arrow} aria-label={copy.prev} onClick={() => go(-1)}>
            <Chevron />
          </button>
          <span className={`${styles.kicker} ${styles.counter}`} aria-live="polite">
            {number} / {pad(copy.total)}
          </span>
          <button type="button" className={`${styles.arrow} ${styles.arrowNext}`} aria-label={copy.next} onClick={() => go(1)}>
            <Chevron />
          </button>
        </div>
      </div>
    </section>
  );
}
