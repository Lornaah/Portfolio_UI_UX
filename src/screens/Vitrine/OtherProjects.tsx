import { useState } from 'react';
import { ImageSlot } from '../../components/ImageSlot';
import { otherProjects, otherProjectsCopy as copy } from '../../data/vitrine';
import { FitText } from './FitText';
import styles from './Vitrine.module.css';

const pad = (n: number) => String(n).padStart(2, '0');

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** « Autres projets » : carrousel en cascade (une carte ouverte, des tranches de part et d'autre). */
export function OtherProjects() {
  const [index, setIndex] = useState(0);
  const count = otherProjects.length;
  const project = otherProjects[index];
  const number = pad(copy.firstNumber + index);
  const go = (delta: number) => setIndex((i) => (i + delta + count) % count);

  return (
    <section className={`${styles.section} ${styles.others}`} id="autres">
      <h2 className={styles.othersTitle} aria-label={copy.titleLabel}>
        <FitText height={87} y={85} size={111}>{copy.title}</FitText>
      </h2>
      <p className={`${styles.body} ${styles.othersIntro}`}>{copy.intro}</p>

      <div className={styles.cascade} role="group" aria-roledescription="carrousel" aria-label={copy.carouselLabel}>
        <div className={`${styles.slide} ${styles.slide3}`} aria-hidden="true" />
        <div className={`${styles.slide} ${styles.slide2}`} aria-hidden="true" />
        <div className={`${styles.slide} ${styles.slide1}`} aria-hidden="true" />
        <figure className={`${styles.slide} ${styles.slideOn}`} aria-label={project.title}>
          <ImageSlot
            id={`vitrine.other.${project.id}`}
            className={styles.slideImage}
            placeholder={<span className={styles.shotLabel}>Capture provisoire</span>}
          />
          <figcaption className={styles.caption}>
            <span className={styles.captionNumber}>{number}</span>
            <span className={styles.captionTitle}>{project.title}</span>
            <span className={styles.captionTags}>
              {project.tags.map((t) => <span key={t} className={styles.tag}>{t}</span>)}
            </span>
          </figcaption>
        </figure>
        <div className={`${styles.slide} ${styles.slide1}`} aria-hidden="true" />
        <div className={`${styles.slide} ${styles.slide2}`} aria-hidden="true" />
        <div className={`${styles.slide} ${styles.slide3}`} aria-hidden="true" />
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
