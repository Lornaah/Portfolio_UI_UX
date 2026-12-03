import { useEffect, useRef, useState } from 'react';
import { vitrineDock as dock, vitrineFoot as foot } from '../../data/vitrine';
import styles from './Vitrine.module.css';

/** Repère d'activation : un chapitre devient courant quand son haut passe sous ce point de la fenêtre. */
const SPY_LINE = 0.4;
/** Marge basse de la barre (CSS .dock) et écart gardé au-dessus d'elle avant le pied de page. */
const DOCK_BOTTOM = 20;
const FOOT_GAP = 16;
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
 * Il apparaît une fois l'en-tête passé et s'efface sur le pied de page. Le défilement doux
 * est porté par le CSS.
 * Le fil est une règle : une graduation au début de chaque chapitre, et le repère carré de
 * la frise qui glisse au fil du défilement. Le chapitre courant est aussi posé sur sa
 * section (`data-current`) : son onglet latéral sort sa languette.
 * Chiffres et libellé changent d'un coup, sans animation.
 */
export function VitrineDock() {
  const [shown, setShown] = useState(false);
  const [index, setIndex] = useState(-1);
  const [open, setOpen] = useState(false);
  /** Début de chaque chapitre, en part du défilement total (graduations du fil). */
  const [ticks, setTicks] = useState<number[]>([]);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    let currentId: string | null = null;
    /** Positions en coordonnées de document, mesurées hors défilement (chargement, redimensionnement). */
    let headerBottom = 0;
    let footTop = Infinity;
    let chapterTops: number[] = [];
    let barHeight = 0;
    // Au défilement : seulement scrollY et la hauteur de la fenêtre, aucune mesure de mise en page
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const vh = window.innerHeight;
      // Il s'efface dès que le haut du pied de page atteint le haut de la barre : jamais sur la signature
      const dockTop = vh - DOCK_BOTTOM - barHeight - FOOT_GAP;
      const past = headerBottom - y < 0 && footTop - y >= dockTop;
      setShown(past);
      if (!past) setOpen(false);
      const line = y + vh * SPY_LINE;
      let current = -1;
      chapterTops.forEach((top, i) => {
        if (top <= line) current = i;
      });
      setIndex(current);
      const id = dock.chapters[current]?.id ?? null;
      if (id !== currentId) {
        if (currentId) document.getElementById(currentId)?.removeAttribute('data-current');
        if (id) document.getElementById(id)?.setAttribute('data-current', '');
        currentId = id;
      }
      const max = document.documentElement.scrollHeight - vh;
      nav.current?.style.setProperty('--progress', String(max > 0 ? Math.min(1, y / max) : 0));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Mesures et graduations : au chargement et à chaque changement de hauteur de la page
    const measure = () => {
      const y = window.scrollY;
      const docTop = (el: Element | null, edge: 'top' | 'bottom') => (el ? el.getBoundingClientRect()[edge] + y : NaN);
      headerBottom = docTop(document.getElementById('top'), 'bottom');
      if (Number.isNaN(headerBottom)) headerBottom = Infinity;
      footTop = docTop(document.getElementById(foot.id), 'top');
      if (Number.isNaN(footTop)) footTop = Infinity;
      chapterTops = dock.chapters.map((c) => docTop(document.getElementById(c.id), 'top')).map((t) => (Number.isNaN(t) ? Infinity : t));
      barHeight = (nav.current?.querySelector<HTMLElement>('[data-dock-bar]')?.offsetHeight ?? 56);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const line = window.innerHeight * SPY_LINE;
      setTicks(chapterTops.map((t) => (max > 0 && Number.isFinite(t) ? Math.min(1, Math.max(0, (t - line) / max)) : 0)));
      if (frame) cancelAnimationFrame(frame);
      update();
    };
    // La page défile dans le document : on observe la colonne qui porte les chapitres et le pied
    // (le body peut garder la hauteur de la fenêtre)
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    const column = document.getElementById(foot.id)?.parentElement;
    if (column) ro.observe(column);
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(frame);
      if (currentId) document.getElementById(currentId)?.removeAttribute('data-current');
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

      <div className={styles.dockBar} data-dock-bar>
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
        <span className={styles.dockProgress} aria-hidden="true">
          {ticks.map((t, i) => (
            <i key={dock.chapters[i].id} className={styles.dockTick} style={{ left: `${t * 100}%` }} data-current={i === index || undefined} />
          ))}
          <i className={`${styles.marker} ${styles.dockMarker}`} />
        </span>
      </div>
    </nav>
  );
}
