import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';
import { isProgrammaticScroll, onJumpRelease } from './useVitrineMotion';

const STAGGER_MS = 150;
/** Part de l'élément (en hauteur) qui doit être dans la fenêtre pour qu'il arrive. */
const ENTER = 0.08;
/** Marge en bas de la fenêtre, en part de sa hauteur. */
const BOTTOM_MARGIN = 0.06;
/** Sous cette largeur de composition, un côté imposé (`data-side`) traverserait tout l'écran. */
const NARROW = 640;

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
 * places sont mesurées avant tout décalage ; un mockup peut imposer son côté (`data-side`),
 * sauf en mobile. Le rang d'arrivée est aussi exposé en `--stagger` (temps forts des motifs).
 * Une fois posé, l'objet reçoit `data-settled` (ombre imprimée, flottement de l'en-tête).
 * Pendant un saut programmé (sommaire, ancres), rien n'arrive ni ne repart : à l'arrivée,
 * ce qui est resté affiché hors champ repart sans transition, puis la destination joue.
 * `print` (cartes d'offre, contact) ne bouge pas : il est posé dès son arrivée, son ombre
 * s'imprime ; `frame` (carrousels) ne bouge pas non plus, seules ses images arrivent.
 * Le texte n'est jamais animé.
 * `layoutKey` : à chaque changement, les objets sont recensés et mesurés de nouveau (les
 * captures animées remplacent les captures simples une fois le mouvement permis).
 * `data-reveal` n'est posé sur la racine que si l'animation peut jouer : sans JS ou en
 * mouvement réduit, tout reste simplement visible.
 */
export function useShotReveal(rootRef: RefObject<HTMLElement | null>, layoutKey: unknown) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let slots: Slot[] = [];
    const measure = () => {
      // Pendant la mesure, aucune transition : les places d'attente sont posées d'un coup
      root.setAttribute('data-measuring', '');
      root.removeAttribute('data-reveal');
      const mid = root.getBoundingClientRect().left + root.clientWidth / 2;
      const narrow = root.clientWidth < NARROW;
      slots = [...root.querySelectorAll<HTMLElement>('[data-anim]')].map((el) => {
        const r = el.getBoundingClientRect();
        const side = !narrow && el.dataset.side;
        el.style.setProperty('--side', side || (r.left + r.width / 2 < mid ? '-1' : '1'));
        return { el, top: r.top + window.scrollY, height: r.height, left: r.left };
      });
      root.setAttribute('data-reveal', '');
      // Styles calculés maintenant : la première arrivée part bien de sa place d'attente
      void root.offsetWidth;
      root.removeAttribute('data-measuring');
      // Une arrivée coupée net par la mesure (redimensionnement) n'enverra pas de transitionend
      settleStill(slots.filter((s) => s.el.hasAttribute('data-shown')).map((s) => s.el));
    };

    let frame = 0;
    let lastTop = window.scrollY;
    const check = () => {
      frame = 0;
      const viewTop = window.scrollY;
      if (isProgrammaticScroll()) {
        lastTop = viewTop;
        return;
      }
      const viewBottom = viewTop + window.innerHeight * (1 - BOTTOM_MARGIN);
      const screenBottom = viewTop + window.innerHeight;
      const due: Slot[] = [];
      for (const s of slots) {
        const shown = s.el.hasAttribute('data-shown');
        if (!shown && s.top + s.height * ENTER < viewBottom && s.top + s.height > viewTop) due.push(s);
        // Sortie complète de la fenêtre : l'objet repart, prêt à revenir au prochain passage
        else if (shown && (s.top + s.height < viewTop || s.top > screenBottom)) {
          s.el.style.transitionDelay = '';
          s.el.style.removeProperty('--stagger');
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
          s.el.style.setProperty('--stagger', `${i * STAGGER_MS}ms`);
          s.el.setAttribute('data-shown', '');
          // Ne bouge pas (carte imprimée) : posé d'emblée, seule son ombre s'imprime
          if (s.el.dataset.anim === 'print') s.el.setAttribute('data-settled', '');
        });
      if (due.length) settleStill(due.map((s) => s.el));
    };
    // Filet de sécurité : un objet affiché sans transition en cours (aucun départ calculé,
    // ou type sans déplacement) n'enverra jamais de transitionend ; il est posé à l'image suivante.
    let stillFrame = 0;
    let pending: HTMLElement[] = [];
    const settleStill = (els: HTMLElement[]) => {
      pending.push(...els);
      if (stillFrame) return;
      stillFrame = requestAnimationFrame(() => {
        stillFrame = 0;
        const batch = pending;
        pending = [];
        for (const el of batch) {
          if (el.hasAttribute('data-shown') && !el.hasAttribute('data-settled') && el.getAnimations().length === 0) {
            el.style.transitionDelay = '';
            el.setAttribute('data-settled', '');
          }
        }
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    // Fin de saut : ce qui est resté affiché hors champ repart d'un coup (pas de longue
    // sortie au loin), puis la destination arrive, de haut en bas quel que soit le sens.
    const onRelease = () => {
      const viewTop = window.scrollY;
      const screenBottom = viewTop + window.innerHeight;
      const away = slots.filter((s) => s.el.hasAttribute('data-shown') && (s.top + s.height < viewTop || s.top > screenBottom));
      away.forEach(({ el }) => {
        el.style.transition = 'none';
        el.style.removeProperty('--stagger');
        el.removeAttribute('data-shown');
        el.removeAttribute('data-settled');
      });
      if (away.length) {
        void root.offsetWidth;
        away.forEach(({ el }) => (el.style.transition = ''));
      }
      lastTop = viewTop;
      cancelAnimationFrame(frame);
      check();
    };
    const onResize = () => {
      measure();
      schedule();
    };
    const onSettled = (e: TransitionEvent) => {
      const el = e.target as HTMLElement;
      // Carte imprimée : une fois l'ombre posée, son rang d'arrivée ne retarde plus le survol
      if (e.propertyName === '--print' && el.dataset.anim === 'print') el.style.transitionDelay = '';
      // translate (mockups, cartes) ou scale (motifs, traits) : les transitions les plus longues
      if ((e.propertyName === 'translate' || e.propertyName === 'scale') && el.hasAttribute('data-shown') && el.hasAttribute('data-anim') && !el.hasAttribute('data-settled')) {
        el.style.transitionDelay = '';
        el.setAttribute('data-settled', '');
      }
    };

    // Focus clavier sur (ou dans) un objet pas encore arrivé : il est posé aussitôt,
    // jamais invisible sous le focus.
    const onFocus = (e: FocusEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-anim]');
      if (!el || !root.contains(el) || el.hasAttribute('data-settled')) return;
      el.style.transitionDelay = '';
      el.setAttribute('data-shown', '');
      el.setAttribute('data-settled', '');
    };

    measure();
    check();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    root.addEventListener('transitionend', onSettled);
    root.addEventListener('focusin', onFocus);
    const offRelease = onJumpRelease(onRelease);

    return () => {
      offRelease();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      root.removeEventListener('transitionend', onSettled);
      root.removeEventListener('focusin', onFocus);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(stillFrame);
      root.removeAttribute('data-reveal');
      root.removeAttribute('data-measuring');
    };
  }, [rootRef, layoutKey]);
}
