import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { vitrineDock as dock } from '../../data/vitrine';
import styles from './Vitrine.module.css';

/** Repère d'activation : une section devient active quand son haut passe sous ce point de la fenêtre. */
const SPY_LINE = 0.4;

/**
 * Barre de navigation flottante : elle descend quand l'en-tête sort de l'écran, suit la
 * section lue (pastille citron qui glisse d'un lien à l'autre) et ramène en haut par « JH ».
 * Les liens pointent sur les ancres des sections ; le défilement doux est porté par le CSS.
 */
export function VitrineDock() {
  const [shown, setShown] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [pill, setPill] = useState<CSSProperties>({ opacity: 0 });
  const links = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const header = document.getElementById('top');
      setShown(header ? header.getBoundingClientRect().bottom < 0 : false);
      const line = window.innerHeight * SPY_LINE;
      let current: string | null = null;
      for (const l of dock.links) {
        const el = document.getElementById(l.id);
        if (el && el.getBoundingClientRect().top <= line) current = l.id;
      }
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Pastille : se cale sur le lien actif ; si celui-ci est masqué (mobile), sur son parent.
  useLayoutEffect(() => {
    const box = links.current;
    if (!box) return;
    const place = () => {
      const pick = (id: string | null | undefined) =>
        id ? box.querySelector<HTMLElement>(`[data-id="${id}"]`) : null;
      let el = pick(active);
      if (el && el.offsetWidth === 0) el = pick(dock.links.find((l) => l.id === active)?.parent);
      setPill(el ? { left: el.offsetLeft, width: el.offsetWidth, opacity: 1 } : { opacity: 0 });
    };
    place();
    window.addEventListener('resize', place);
    document.fonts?.ready.then(place);
    return () => window.removeEventListener('resize', place);
  }, [active]);

  return (
    <nav className={styles.dock} data-shown={shown || undefined} aria-label={dock.label} inert={!shown}>
      <a className={styles.dockMark} href="#top" aria-label={dock.topLabel}>
        JH
      </a>
      <div className={styles.dockLinks} ref={links}>
        <span className={styles.dockPill} style={pill} aria-hidden="true" />
        {dock.links.map((l) => {
          const current = active === l.id || dock.links.find((x) => x.id === active)?.parent === l.id;
          return (
            <a
              key={l.id}
              data-id={l.id}
              className={l.parent ? `${styles.dockLink} ${styles.dockWide}` : styles.dockLink}
              href={`#${l.id}`}
              aria-current={current ? 'location' : undefined}
            >
              <span className={styles.dockLong}>{l.label}</span>
              <span className={styles.dockShort}>{l.short}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
