import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';

const STAGGER_MS = 150;
/** Part de l'élément (en hauteur) qui doit être dans la fenêtre pour qu'il arrive. */
const ENTER = 0.08;
/** Marge en bas de la fenêtre, en part de sa hauteur. */
const BOTTOM_MARGIN = 0.06;

interface Slot {
  el: HTMLElement;
  top: number;
  height: number;
  left: number;
}

/**
 * Apparitions au scroll des objets de la page (`[data-anim]`) : mockups (`shot`, depuis le
 * bord le plus proche via `--side`), cartes (`rise`), motifs (`pop`), traits (`grow`).
 * Chaque objet arrive quand sa place d'origine entre dans la fenêtre, et repart (hors
 * champ) quand elle en sort tout à fait : l'apparition se rejoue à chaque passage, en
 * descendant comme en remontant. Ceux qui arrivent ensemble se suivent à 150 ms. Les
 * places sont mesurées avant tout décalage. Une fois posé, l'objet reçoit `data-settled` (les mockups de l'en-tête se
 * mettent alors à flotter). Le texte n'est jamais animé.
 * `data-reveal` n'est posé sur la racine que si l'animation peut jouer : sans JS ou en
 * mouvement réduit, tout reste simplement visible.
 */
export function useShotReveal(rootRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let slots: Slot[] = [];
    const measure = () => {
      root.removeAttribute('data-reveal');
      const mid = root.getBoundingClientRect().left + root.clientWidth / 2;
      slots = [...root.querySelectorAll<HTMLElement>('[data-anim]')].map((el) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--side', r.left + r.width / 2 < mid ? '-1' : '1');
        return { el, top: r.top + window.scrollY, height: r.height, left: r.left };
      });
      root.setAttribute('data-reveal', '');
    };

    let frame = 0;
    let lastTop = window.scrollY;
    const check = () => {
      frame = 0;
      const viewTop = window.scrollY;
      const viewBottom = viewTop + window.innerHeight * (1 - BOTTOM_MARGIN);
      const screenBottom = viewTop + window.innerHeight;
      const due: Slot[] = [];
      for (const s of slots) {
        const shown = s.el.hasAttribute('data-shown');
        if (!shown && s.top + s.height * ENTER < viewBottom && s.top + s.height > viewTop) due.push(s);
        // Sortie complète de la fenêtre : l'objet repart, prêt à revenir au prochain passage
        else if (shown && (s.top + s.height < viewTop || s.top > screenBottom)) {
          s.el.style.transitionDelay = '';
          s.el.removeAttribute('data-shown');
          s.el.removeAttribute('data-settled');
        }
      }
      // En remontant, ceux du bas de l'écran arrivent les premiers
      const up = viewTop < lastTop;
      lastTop = viewTop;
      due
        .sort((a, b) => (up ? b.top - a.top : a.top - b.top) || a.left - b.left)
        .forEach((s, i) => {
          s.el.style.transitionDelay = `${i * STAGGER_MS}ms`;
          s.el.setAttribute('data-shown', '');
        });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    const onResize = () => {
      measure();
      schedule();
    };
    const onSettled = (e: TransitionEvent) => {
      const el = e.target as HTMLElement;
      // translate (mockups, cartes) ou scale (motifs, traits) : les transitions les plus longues
      if ((e.propertyName === 'translate' || e.propertyName === 'scale') && el.hasAttribute('data-shown') && el.hasAttribute('data-anim') && !el.hasAttribute('data-settled')) {
        el.style.transitionDelay = '';
        el.setAttribute('data-settled', '');
      }
    };

    measure();
    check();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    root.addEventListener('transitionend', onSettled);

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      root.removeEventListener('transitionend', onSettled);
      cancelAnimationFrame(frame);
      root.removeAttribute('data-reveal');
    };
  }, [rootRef]);
}
