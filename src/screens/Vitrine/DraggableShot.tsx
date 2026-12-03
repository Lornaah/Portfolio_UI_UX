import { useEffect, useLayoutEffect, useRef } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import { motion, useDragControls, useMotionValue, useSpring, useTransform, useVelocity } from 'motion/react';
import { Shot } from './Shot';
import type { ShotProps } from './Shot';
import { isProgrammaticScroll, useVitrineMotion } from './useVitrineMotion';
import styles from './Vitrine.module.css';

/**
 * Capture de projet qu'on peut décrocher (souris, composition ≥ 640 px, une fois posée) :
 * le tirage se soulève (ombre imprimée plus longue), penche selon sa vitesse et revient
 * sur sa punaise comme un carton épais. Ailleurs : simple capture, le défilement au doigt
 * n'est jamais capturé.
 */
export function DraggableShot(props: ShotProps) {
  const { motionOk, fine } = useVitrineMotion();
  if (!motionOk || !fine) return <Shot {...props} />;
  return <Shot {...props} inner={(content) => <Lift>{content}</Lift>} />;
}

function Lift({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const bounds = useRef<HTMLElement | null>(null);
  const controls = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useSpring(useTransform(useVelocity(x), [-1500, 1500], [-7, 7]), { stiffness: 300, damping: 30 });

  // Le tirage ne quitte pas sa section (à l'élasticité près)
  useLayoutEffect(() => {
    bounds.current = ref.current?.closest('section') ?? null;
  }, []);

  // La capture repart (sortie de champ) : le tirage se recale aussitôt sur sa punaise
  useEffect(() => {
    const figure = ref.current?.parentElement;
    if (!figure) return;
    const observer = new MutationObserver(() => {
      if (figure.hasAttribute('data-shown')) return;
      x.jump(0);
      y.jump(0);
      rotate.jump(0);
      figure.removeAttribute('data-lifted');
    });
    observer.observe(figure, { attributes: true, attributeFilter: ['data-shown'] });
    return () => observer.disconnect();
  }, [x, y, rotate]);

  const figure = () => ref.current?.parentElement;
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!figure()?.hasAttribute('data-settled') || isProgrammaticScroll()) return;
    // Pas de sélection de texte native (ni de défilement automatique de la sélection) pendant le glisser
    e.preventDefault();
    controls.start(e);
  };

  return (
    <>
      <motion.div
        ref={ref}
        className={`${styles.shotInner} ${styles.shotLift}`}
        style={{ x, y, rotate }}
        drag
        dragListener={false}
        dragControls={controls}
        dragConstraints={bounds}
        dragElastic={0.12}
        dragMomentum={false}
        dragSnapToOrigin
        dragTransition={{ bounceStiffness: 180, bounceDamping: 16 }}
        onPointerDown={onPointerDown}
        onDragStart={() => {
          figure()?.setAttribute('data-lifted', '');
          document.documentElement.style.userSelect = 'none';
        }}
        onDragEnd={() => {
          figure()?.removeAttribute('data-lifted');
          document.documentElement.style.userSelect = '';
        }}
      >
        {children}
      </motion.div>
      {/* Punaise : le tirage s'en décroche */}
      <span className={styles.pin} aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />
        </svg>
      </span>
    </>
  );
}
