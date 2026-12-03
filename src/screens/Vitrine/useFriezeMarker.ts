import { useEffect } from 'react';
import type { RefObject } from 'react';

/** Barre horizontale : le repère part quand le haut de la frise passe à 85 % de la fenêtre, arrive à 35 %. */
const H_START = 0.85;
const H_END = 0.35;

interface Geometry {
  /** Haut de la frise dans le document. */
  top: number;
  vertical: boolean;
  /** Course du repère le long de la barre (px). */
  travel: number;
  /** Position de chaque point d'étape le long de la barre (px, centre du repère). */
  dots: number[];
}

/**
 * Méthode : le seul objet lié au défilement. Un repère citron parcourt la barre prune de
 * la frise (à l'horizontale en PC, le long du rail vertical sous 820 px, où il suit le
 * milieu de la fenêtre) ; chaque étape qu'il dépasse reçoit `data-reached` (sa tige se
 * déplie, son point frappe), et la perd en remontant. Le texte des étapes ne bouge jamais.
 * Les positions sont mesurées à chaque changement de taille (frise, page) ; au défilement, seul `scrollY`
 * est lu, et seulement tant que la frise est à l'écran. Rien ne tourne en mouvement réduit :
 * toutes les étapes restent atteintes (état par défaut du CSS).
 */
export function useFriezeMarker(friezeRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const frieze = friezeRef.current;
    const bar = frieze?.querySelector<HTMLElement>('[data-frieze="bar"]');
    const marker = frieze?.querySelector<HTMLElement>('[data-frieze="marker"]');
    if (!enabled || !frieze || !bar || !marker) return;
    const steps = [...frieze.querySelectorAll<HTMLElement>('[data-frieze="step"]')];

    let geo: Geometry | null = null;
    const measure = () => {
      // offsetLeft / offsetTop : insensibles aux transformations d'apparition des points
      const vertical = bar.offsetHeight > bar.offsetWidth;
      const size = vertical ? marker.offsetHeight : marker.offsetWidth;
      const grid = steps[0]?.offsetParent as HTMLElement | null;
      const dots = steps.map((li) => {
        const dot = li.querySelector<HTMLElement>('[data-frieze="dot"]');
        if (!dot || !grid) return 0;
        return vertical
          ? grid.offsetTop + li.offsetTop + dot.offsetTop + dot.offsetHeight / 2 - size / 2
          : grid.offsetLeft + li.offsetLeft + dot.offsetLeft + dot.offsetWidth / 2 - size / 2;
      });
      geo = {
        top: frieze.getBoundingClientRect().top + window.scrollY,
        vertical,
        travel: (vertical ? bar.offsetHeight : bar.offsetWidth) - size,
        dots,
      };
    };

    let frame = 0;
    const update = () => {
      frame = 0;
      if (!geo) return;
      const vh = window.innerHeight;
      const y = window.scrollY;
      const at = geo.vertical
        ? y + vh / 2 - geo.top
        : ((y + vh * H_START - geo.top) / (vh * (H_START - H_END))) * geo.travel;
      const pos = Math.min(geo.travel, Math.max(0, at));
      frieze.style.setProperty('--frieze-m', `${pos}px`);
      steps.forEach((li, i) => li.toggleAttribute('data-reached', pos >= (geo?.dots[i] ?? 0) - 1));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const remeasure = () => {
      measure();
      schedule();
    };

    // Écoute du défilement seulement tant que la frise est à l'écran
    let listening = false;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === listening) return;
      listening = entry.isIntersecting;
      if (listening) window.addEventListener('scroll', schedule, { passive: true });
      else window.removeEventListener('scroll', schedule);
      schedule();
    });
    const ro = new ResizeObserver(remeasure);

    measure();
    update();
    frieze.setAttribute('data-tracking', '');
    io.observe(frieze);
    // La frise elle-même, et la page (ce qui la précède peut changer de hauteur)
    ro.observe(frieze);
    ro.observe(document.body);
    window.addEventListener('resize', remeasure);
    return () => {
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('resize', remeasure);
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      frieze.removeAttribute('data-tracking');
      frieze.style.removeProperty('--frieze-m');
      steps.forEach((li) => li.removeAttribute('data-reached'));
    };
  }, [friezeRef, enabled]);
}
