import { useEffect } from 'react';
import type { RefObject } from 'react';

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Motion piloté en JS (le reste est en CSS, voir « Motion » dans Vitrine.module.css) :
 * - `--vel` sur la racine : vitesse de défilement lissée (−1 → 1). Les captures penchent,
 *   les grands titres s'étirent, le bandeau défilant accélère et s'incline avec elle.
 * - boutons magnétiques (`data-magnetic`, pointeur fin uniquement) : `--mx` / `--my`.
 * Rien ne tourne en mouvement réduit, et la boucle s'arrête dès que la page est au repos.
 */
export function useVitrineMotion(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let target = 0;
    let vel = 0;
    let lastY = window.scrollY;
    let lastT = performance.now();
    let frame = 0;
    const marquees = () =>
      [...root.querySelectorAll<HTMLElement>('[data-marquee]')].flatMap((el) => el.getAnimations());

    const tick = () => {
      vel += (target - vel) * 0.14;
      target *= 0.86;
      const idle = Math.abs(vel) < 0.004 && Math.abs(target) < 0.004;
      if (idle) vel = 0;
      root.style.setProperty('--vel', vel.toFixed(3));
      // Le bandeau accélère dans le sens du scroll, et repart en arrière quand on remonte
      for (const a of marquees()) a.updatePlaybackRate(1 + vel * 7);
      frame = idle ? 0 : requestAnimationFrame(tick);
    };
    const onScroll = () => {
      const now = performance.now();
      const dt = Math.max(8, now - lastT);
      target = clamp((window.scrollY - lastY) / dt / 2.4, -1, 1);
      lastY = window.scrollY;
      lastT = now;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const cleanups: (() => void)[] = [];
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      root.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          el.style.setProperty('--mx', `${((e.clientX - r.left - r.width / 2) * 0.28).toFixed(1)}px`);
          el.style.setProperty('--my', `${((e.clientY - r.top - r.height / 2) * 0.4).toFixed(1)}px`);
        };
        const leave = () => {
          el.style.removeProperty('--mx');
          el.style.removeProperty('--my');
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerleave', leave);
        cleanups.push(() => {
          el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerleave', leave);
        });
      });
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      cleanups.forEach((fn) => fn());
      root.style.removeProperty('--vel');
    };
  }, [rootRef]);
}
