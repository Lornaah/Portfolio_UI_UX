import { useEffect, useRef, useState } from 'react';
import { vitrineDock as dock } from '../../data/vitrine';
import styles from './Vitrine.module.css';

/** Repère d'activation : un chapitre devient courant quand son haut passe sous ce point de la fenêtre. */
const SPY_LINE = 0.4;
const pad = (n: number) => String(n).padStart(2, '0');

function Arrow({ up }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" style={up ? { rotate: '180deg' } : undefined}>
      <path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Sommaire flottant, en bas de l'écran (à portée de pouce) : il dit où l'on en est
 * (« 02 / 08 · AuTour de mon chien » et un fil de progression), passe au chapitre suivant
 * ou précédent, et ouvre la liste des chapitres pour sauter directement à un projet.
 * Il apparaît une fois l'en-tête passé. Le défilement doux est porté par le CSS.
 */
export function VitrineDock() {
  const [shown, setShown] = useState(false);
  const [index, setIndex] = useState(-1);
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const header = document.getElementById('top');
      const past = header ? header.getBoundingClientRect().bottom < 0 : false;
      setShown(past);
      if (!past) setOpen(false);
      const line = window.innerHeight * SPY_LINE;
      let current = -1;
      dock.chapters.forEach((c, i) => {
        const el = document.getElementById(c.id);
        if (el && el.getBoundingClientRect().top <= line) current = i;
      });
      setIndex(current);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      nav.current?.style.setProperty('--progress', String(max > 0 ? Math.min(1, window.scrollY / max) : 0));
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

  // Sommaire ouvert : Échap ou un clic ailleurs le referment
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const shownIndex = Math.max(index, 0);
  const current = dock.chapters[shownIndex];
  const prev = index > 0 ? dock.chapters[index - 1] : null;
  const next = dock.chapters[index + 1] ?? null;

  return (
    <nav ref={nav} className={styles.dock} data-shown={shown || undefined} data-open={open || undefined} aria-label={dock.label} inert={!shown}>
      <div className={styles.dockPanel} id="vt-sommaire" hidden={!open}>
        <p className={styles.dockTitle}>{dock.title}</p>
        <ol className={styles.dockList}>
          {dock.chapters.map((c, i) => (
            <li key={c.id}>
              <a href={`#${c.id}`} aria-current={i === index ? 'location' : undefined} onClick={() => setOpen(false)}>
                <span className={styles.dockListNum}>{pad(i + 1)}</span>
                {c.label}
              </a>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.dockBar}>
        <button
          type="button"
          className={styles.dockToggle}
          aria-expanded={open}
          aria-controls="vt-sommaire"
          aria-label={`${open ? dock.closeLabel : dock.openLabel} · ${pad(shownIndex + 1)} ${current.label}`}
          onClick={() => setOpen((o) => !o)}
        >
          <span className={styles.dockNum}>{pad(shownIndex + 1)}</span>
          <span className={styles.dockOf}>/{pad(dock.chapters.length)}</span>
          <span className={styles.dockLabel}>{current.label}</span>
          <svg className={styles.dockChevron} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <a className={styles.dockArrow} href={prev ? `#${prev.id}` : '#top'} aria-label={prev ? `${dock.prevLabel} : ${prev.label}` : dock.topLabel}>
          <Arrow up />
        </a>
        {next ? (
          <a className={`${styles.dockArrow} ${styles.dockNext}`} href={`#${next.id}`} aria-label={`${dock.nextLabel} : ${next.label}`}>
            <Arrow />
          </a>
        ) : (
          <a className={`${styles.dockArrow} ${styles.dockNext}`} href="#top" aria-label={dock.topLabel}>
            <Arrow up />
          </a>
        )}
        <span className={styles.dockProgress} aria-hidden="true" />
      </div>
    </nav>
  );
}
