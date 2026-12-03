import type { ReactNode } from 'react';
import styles from './Vitrine.module.css';

interface FitTextProps {
  children: string;
  /** Hauteur du viewBox (largeur fixe à 1000). */
  height: number;
  /** Ligne de base et corps du texte dans le viewBox. */
  y: number;
  size: number;
  font?: 'display' | 'condensed';
  /** Tracés en plus (accents absents de la fonte d'affichage). */
  extra?: ReactNode;
}

/**
 * Titre étiré pour remplir exactement la largeur de son conteneur
 * (SVG `textLength`), comme les grands lettrages de la maquette.
 * Purement visuel : le parent porte le texte accessible (aria-label).
 */
export function FitText({ children, height, y, size, font = 'display', extra }: FitTextProps) {
  return (
    <svg className={styles.fit} viewBox={`0 0 1000 ${height}`} aria-hidden="true">
      {extra}
      <text className={styles[font]} x="0" y={y} fontSize={size} textLength="1000" lengthAdjust="spacingAndGlyphs">
        {children}
      </text>
    </svg>
  );
}
