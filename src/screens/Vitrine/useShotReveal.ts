import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';

const STAGGER_MS = 140;

/**
 * Apparition des mockups (`[data-shot]`) au scroll : chacun apparaît une seule fois quand il
 * entre dans la fenêtre ; ceux qui arrivent ensemble se suivent à 140 ms d'écart.
 * `data-reveal` n'est posé sur la racine que si l'animation peut jouer : sans JS, sans
 * IntersectionObserver ou en mouvement réduit, les mockups restent simplement visibles.
 */
export function useShotReveal(rootRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    root.setAttribute('data-reveal', '');
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
          .forEach((e, i) => {
            const el = e.target as HTMLElement;
            el.style.transitionDelay = `${i * STAGGER_MS}ms`;
            el.setAttribute('data-shown', '');
            io.unobserve(el);
          });
      },
      // Apparaît dès qu'une bonne bande du mockup est dans la fenêtre (même au chargement)
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
    );
    root.querySelectorAll('[data-shot]').forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
      root.removeAttribute('data-reveal');
    };
  }, [rootRef]);
}
