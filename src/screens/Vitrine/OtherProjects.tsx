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
        data-anim="rise"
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

      <SnapCarousel />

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

/**
 * Version téléphone (sous 820 px) : liste à faire défiler au doigt, une carte à la fois.
 * La suivante dépasse au bord pour inviter au geste ; légende sous l'image, toujours lisible.
 */
function SnapCarousel() {
  const list = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const count = otherProjects.length;

  const onScroll = () => {
    const el = list.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const step = first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0');
    setIndex(Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / step))));
  };
  const goTo = (i: number) => {
    const el = list.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (!el || !card) return;
    el.scrollTo({ left: card.offsetLeft - el.offsetLeft - parseFloat(getComputedStyle(el).scrollPaddingLeft || '0'), behavior: 'smooth' });
  };

  return (
    <div className={styles.snapWrap} data-anim="rise">
      <ul ref={list} className={styles.snap} aria-label={copy.carouselLabel} onScroll={onScroll}>
        {otherProjects.map((item, i) => (
          <li key={item.id} className={styles.snapCard} aria-label={`${pad(copy.firstNumber + i)} · ${item.title}`}>
            <ImageSlot
              id={`vitrine.other.${item.id}`}
              className={styles.snapImage}
              placeholder={<span className={styles.shotLabel}>Capture provisoire</span>}
            />
            <div className={styles.snapBody}>
              <span className={styles.captionNumber}>{pad(copy.firstNumber + i)}</span>
              <span className={styles.captionTitle}>{item.title}</span>
              <p className={styles.body}>{item.desc}</p>
              <span className={styles.captionTags}>
                {item.tags.map((t) => <span key={t} className={styles.tag}>{t}</span>)}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <div className={styles.cascadeNav}>
        <button type="button" className={styles.arrow} aria-label={copy.prev} disabled={index === 0} onClick={() => goTo(index - 1)}>
          <Chevron />
        </button>
        <span className={`${styles.kicker} ${styles.counter}`} aria-live="polite">
          {pad(copy.firstNumber + index)} / {pad(copy.total)}
        </span>
        <button type="button" className={`${styles.arrow} ${styles.arrowNext}`} aria-label={copy.next} disabled={index === count - 1} onClick={() => goTo(index + 1)}>
          <Chevron />
        </button>
      </div>
    </div>
  );
}
