import type { CSSProperties, ReactNode } from 'react';
import { ImageSlot } from '../../components/ImageSlot';
import { getImage } from '../../data/assets';
import styles from './Vitrine.module.css';

export interface ShotProps {
  asset: string;
  browser?: boolean;
  className?: string;
  style: CSSProperties;
  /** Côté d'arrivée imposé (sinon le bord le plus proche, mesuré par useShotReveal). */
  side?: -1 | 1;
}

/**
 * Capture (téléphone ou navigateur) en deux couches : la figure porte l'apparition et
 * l'inclinaison d'affiche, le tirage intérieur (cadre, image, ombre imprimée) porte les
 * gestes (éventail, glisser). `inner` remplace ce tirage par une version animée.
 */
export function Shot({ asset, browser, className, style, side, inner }: ShotProps & { inner?: (content: ReactNode) => ReactNode }) {
  const { alt } = getImage(asset);
  // Ombre imprimée (calque citron déplacé en translate, composité) sous le tirage (cadre + image)
  const content = (
    <>
      <span className={styles.shotPrint} aria-hidden="true" />
      <div className={styles.shotClip}>
        <ImageSlot id={asset} className={styles.fill} placeholder={<span className={styles.shotLabel}>Capture provisoire</span>} />
      </div>
    </>
  );
  return (
    <figure
      className={[styles.shot, browser && styles.browser, className].filter(Boolean).join(' ')}
      style={style}
      aria-label={alt || undefined}
      data-anim="shot"
      data-side={side}
    >
      {inner ? inner(content) : <div className={styles.shotInner}>{content}</div>}
    </figure>
  );
}
