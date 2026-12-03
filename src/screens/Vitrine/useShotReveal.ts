import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';

const STAGGER_MS = 160;
/** Part du mockup (en hauteur) qui doit être dans la fenêtre pour qu'il arrive. */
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
 * Apparition des mockups (`[data-shot]`) au scroll : chacun arrive une seule fois, depuis le
 * bord le plus proche (`--side`), quand sa place d'origine entre dans la fenêtre ; ceux qui
 * arrivent ensemble se suivent à 160 ms d'écart.
 * Les places sont mesurées avant tout décalage : un mockup encore hors champ sur le côté
 * n'empêche donc pas son déclenchement.
 * `data-reveal` n'est posé sur la racine que si l'animation peut jouer : sans JS ou en
 * mouvement réduit, les mockups restent simplement visibles.
 */
export function useShotReveal(rootRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let pending: Slot[] = [];
    const measure = () => {
      const wasRevealing = root.hasAttribute('data-reveal');
      root.removeAttribute('data-reveal');
      const mid = root.getBoundingClientRect().left + root.clientWidth / 2;
      pending = [...root.querySelectorAll<HTMLElement>('[data-shot]:not([data-shown])')].map((el) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--side', r.left + r.width / 2 < mid ? '-1' : '1');
        return { el, top: r.top + window.scrollY, height: r.height, left: r.left };
      });
      if (wasRevealing || pending.length) root.setAttribute('data-reveal', '');
    };

    let frame = 0;
    const check = () => {
      frame = 0;
      const viewTop = window.scrollY;
      const viewBottom = viewTop + window.innerHeight * (1 - BOTTOM_MARGIN);
      const due = pending.filter((s) => s.top + s.height * ENTER < viewBottom && s.top + s.height > viewTop);
      if (!due.length) return;
      due
        .sort((a, b) => a.top - b.top || a.left - b.left)
        .forEach((s, i) => {
          s.el.style.transitionDelay = `${i * STAGGER_MS}ms`;
          s.el.setAttribute('data-shown', '');
        });
      pending = pending.filter((s) => !due.includes(s));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    const onResize = () => {
      measure();
      schedule();
    };

    measure();
    check();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(frame);
      root.removeAttribute('data-reveal');
    };
  }, [rootRef]);
}
