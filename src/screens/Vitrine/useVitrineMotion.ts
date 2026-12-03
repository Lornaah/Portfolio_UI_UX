import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';

/* ── Saut programmé (sommaire, ancres) ──────────────────
 * Pendant un défilement doux lancé par un lien interne, la page traversée reste calme :
 * useShotReveal ne fait rien arriver ni repartir, et ne joue que la destination à l'arrivée.
 */

/** Fin de saut sans `scrollend` : plus aucun défilement depuis 120 ms, ou 1,5 s au plus. */
const IDLE_MS = 120;
const MAX_MS = 1500;
/** Touches qui font défiler à la main : elles reprennent la main sur le saut. */
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

let jumping = false;
let idleTimer = 0;
let maxTimer = 0;
const releaseListeners = new Set<() => void>();

export function isProgrammaticScroll() {
  return jumping;
}

/** Appelé à la fin d'un saut (arrivée ou reprise à la main). */
export function onJumpRelease(fn: () => void) {
  releaseListeners.add(fn);
  return () => {
    releaseListeners.delete(fn);
  };
}

function release() {
  if (!jumping) return;
  jumping = false;
  clearTimeout(idleTimer);
  clearTimeout(maxTimer);
  releaseListeners.forEach((fn) => fn());
}

function armIdle() {
  clearTimeout(idleTimer);
  idleTimer = window.setTimeout(release, IDLE_MS);
}

/**
 * Repère les sauts : un clic (ou Entrée) sur une ancre interne de la page lève le drapeau,
 * `scrollend` (ou le délai de secours) le baisse ; molette, doigt ou touche de défilement
 * pendant le vol le baissent tout de suite, le défilement manuel n'est jamais gelé.
 */
export function useJumpWatch(pageRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest('a[href^="#"]');
      if (!link || !page.contains(link)) return;
      jumping = true;
      clearTimeout(maxTimer);
      maxTimer = window.setTimeout(release, MAX_MS);
      armIdle();
    };
    const onScroll = () => jumping && armIdle();
    const onKey = (e: KeyboardEvent) => SCROLL_KEYS.has(e.key) && release();
    page.addEventListener('click', onClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', release);
    window.addEventListener('wheel', release, { passive: true });
    window.addEventListener('touchstart', release, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      page.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', release);
      window.removeEventListener('wheel', release);
      window.removeEventListener('touchstart', release);
      window.removeEventListener('keydown', onKey);
      release();
    };
  }, [pageRef]);
}

/* ── Droit au mouvement ───────────────────────────────── */

export interface VitrineMotion {
  /** Pas de demande de mouvement réduit (le réglage Motion de l'app ignore celle du système). */
  motionOk: boolean;
  /** Souris ou pavé (survol, pointeur fin) et composition d'au moins 640 px : jouets de pointeur permis. */
  fine: boolean;
}

const REDUCE = '(prefers-reduced-motion: reduce)';
const FINE = '(hover: hover) and (pointer: fine)';
const MIN_FINE_WIDTH = 640;

/** Mesuré une fois sur la racine de la Vitrine, partagé par contexte. */
export const VitrineMotionContext = createContext<VitrineMotion>({ motionOk: false, fine: false });

export function useVitrineMotion() {
  return useContext(VitrineMotionContext);
}

/** Suit en direct les media queries et la largeur de la racine (.root). */
export function useVitrineMotionState(rootRef: RefObject<HTMLElement | null>): VitrineMotion {
  // Premier rendu déjà juste (pas de second rendu qui remonterait l'en-tête et les captures) :
  // la largeur de la fenêtre tient lieu de celle de la racine, corrigée ensuite par l'observateur.
  const [state, setState] = useState<VitrineMotion>(() =>
    typeof window === 'undefined'
      ? { motionOk: false, fine: false }
      : {
          motionOk: !window.matchMedia(REDUCE).matches,
          fine: window.matchMedia(FINE).matches && window.innerWidth >= MIN_FINE_WIDTH,
        },
  );

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia(REDUCE);
    const fine = window.matchMedia(FINE);
    const update = () => {
      const next = { motionOk: !reduce.matches, fine: fine.matches && root.clientWidth >= MIN_FINE_WIDTH };
      setState((s) => (s.motionOk === next.motionOk && s.fine === next.fine ? s : next));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(root);
    reduce.addEventListener('change', update);
    fine.addEventListener('change', update);
    return () => {
      ro.disconnect();
      reduce.removeEventListener('change', update);
      fine.removeEventListener('change', update);
    };
  }, [rootRef]);

  return state;
}
