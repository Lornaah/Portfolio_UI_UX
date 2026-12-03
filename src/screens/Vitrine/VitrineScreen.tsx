import { useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { getImage } from '../../data/assets';
import {
  vitrineContact as contact,
  vitrineDock as dock,
  vitrineFoot as foot,
  vitrineHero as hero,
  vitrineMethod as method,
  vitrineNav as nav,
  vitrineOffers as offers,
  vitrineProjects as projects,
} from '../../data/vitrine';
import type { VitrineProject } from '../../data/vitrine';
import { DraggableShot } from './DraggableShot';
import { FitText } from './FitText';
import { HeroHand } from './HeroHand';
import type { HandCard } from './HeroHand';
import { OtherProjects } from './OtherProjects';
import { useFriezeMarker } from './useFriezeMarker';
import { useShotReveal } from './useShotReveal';
import { useJumpWatch, useVitrineMotionState, VitrineMotionContext } from './useVitrineMotion';
import { VitrineDock } from './VitrineDock';
import { autourWave, headerWave, sismageWave } from './waves';
import type { Wave } from './waves';
import styles from './Vitrine.module.css';

const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Anton&family=Black+Han+Sans&family=Space+Grotesk:wght@500&display=swap';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/** Position dans la composition, en % de la largeur du conteneur (cqw). */
function at(left: number | null, top: number, width?: number, height?: number, extra?: CSSProperties): CSSProperties {
  return {
    ...(left !== null && { left: `${left}cqw` }),
    top: `${top}cqw`,
    ...(width !== undefined && { width: `${width}cqw` }),
    ...(height !== undefined && { height: `${height}cqw` }),
    ...extra,
  };
}

const rot = (deg: number, z: number): CSSProperties => ({ transform: `rotate(${deg}deg)`, zIndex: z });

/* ── Petits éléments récurrents ─────────────────────── */

/** Laeti : croix du motif, une colonne de deux par pas de 12 (tamponnées de gauche à droite). */
const STAMP_COLUMNS = Array.from({ length: 10 }, (_, i) => i);

/** Offres : inclinaison de chaque carte distribuée (°), à l'arrivée ; le contact suit avec 2°. */

/** Sismage : fil d'inspection, du coin de la capture de détail au point qu'elle agrandit (cqw). */
/** Offres : inclinaison de la punaise de chaque carte (°). */
const PIN_TILT = [-8, 6, -4];

/**
 * Lien profond (/vitrine#sismage) : la page arrive après l'ancrage du navigateur,
 * on se pose donc une fois sur la cible, sans défilement doux, avant les apparitions.
 */
function useHashLanding() {
  useLayoutEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, []);
}

const LEADER = { from: [50.3, 39], to: [30, 34], box: [28, 32, 24, 9] } as const;

function Pill({ words, top, className }: { words: string[]; top: number; className?: string }) {
  return (
    <p className={cx(styles.pill, className)} style={{ top: `${top}cqw` }}>
      <i className={styles.dot} aria-hidden="true" />
      {words.map((w) => (
        <span key={w} style={{ display: 'contents' }}>
          <span className={styles.kicker}>{w}</span>
          <i className={styles.dot} aria-hidden="true" />
        </span>
      ))}
    </p>
  );
}

/**
 * Bande ondulée. `drift` : les vagues glissent sans fin, le tracé suivi de son miroir
 * (raccord sans couture) puis de lui-même ; une période = deux largeurs du viewBox.
 */
function WaveMotif({ wave, fill, drift, className, style }: { wave: Wave; fill: 'ink' | 'lime'; drift?: boolean; className?: string; style: CSSProperties }) {
  const cls = fill === 'ink' ? styles.waveInk : styles.waveLime;
  const w = Number(wave.viewBox.split(' ')[2]);
  return (
    <div className={cx(styles.motif, styles.wavebox, className)} aria-hidden="true" style={style} data-anim="pop">
      <svg viewBox={wave.viewBox} preserveAspectRatio={wave.preserveAspectRatio}>
        {drift ? (
          <g className={styles.drift} style={{ '--drift': `${-2 * w}px` } as CSSProperties}>
            <path d={wave.d} className={cls} />
            <path d={wave.d} className={cls} transform={`matrix(-1 0 0 1 ${2 * w} 0)`} />
            <path d={wave.d} className={cls} transform={`translate(${2 * w} 0)`} />
          </g>
        ) : (
          <path d={wave.d} className={cls} />
        )}
      </svg>
    </div>
  );
}

function Tab({ label, side, top }: { label: string; side: 'left' | 'right'; top: number }) {
  return (
    <div className={cx(styles.tab, side === 'right' ? styles.tabRight : styles.tabLeft)} style={{ top: `${top}cqw` }}>
      {label}
    </div>
  );
}

/** Bandeau sombre au lettrage étiré (type de prestation). */
function ServiceBand({ p, style, height, y, size, accent, className }: { p: VitrineProject; style: CSSProperties; height: number; y: number; size: number; accent?: string; className?: string }) {
  return (
    <div className={cx(styles.band, styles.bandService, className)} role="img" aria-label={p.service} style={style}>
      <FitText height={height} y={y} size={size} extra={accent && <path d={accent} />}>
        {p.service.toUpperCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')}
      </FitText>
    </div>
  );
}

function ProjectText({ p, style, leadClass }: { p: VitrineProject; style: CSSProperties; leadClass?: string }) {
  return (
    <div className={styles.text} style={style}>
      <p className={cx(styles.lead, leadClass ?? styles.leadProject)}>{p.lead}</p>
      <p className={styles.body}>{p.body}</p>
    </div>
  );
}

function Quote({ p, style, right }: { p: VitrineProject; style: CSSProperties; right?: boolean }) {
  return (
    <div className={cx(styles.text, styles.quoteBlock, right && styles.quoteRight)} style={style}>
      <figure className={styles.quoteFigure}>
        <blockquote className={styles.quote}>« {p.quote.text} »</blockquote>
        <figcaption className={styles.kicker}>— {p.quote.author}</figcaption>
      </figure>
      <a className={styles.nextLink} href={p.next.href}>
        <span>{p.next.label}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </div>
  );
}

/* ── Page ───────────────────────────────────────────── */

/** Vitrine « ton sur ton » : portfolio une page, composition éditoriale en aplats prune et citron vert. */
export function VitrineScreen() {
  const { pilates, autour, laeti, sismage } = projects;
  const grain = getImage('vitrine.grain').src;
  const pageRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const heroArtRef = useRef<HTMLDivElement>(null);
  const friezeRef = useRef<HTMLDivElement>(null);
  const motionState = useVitrineMotionState(rootRef);
  useHashLanding();
  useShotReveal(rootRef, `${motionState.motionOk}|${motionState.fine}`);
  useJumpWatch(pageRef);
  useFriezeMarker(friezeRef, motionState.motionOk);

  // Main de l'en-tête : navigateur, puis les deux téléphones (le second part à l'opposé)
  const hand: HandCard[] = [
    { shot: { asset: 'vitrine.hero.desktop', browser: true, className: styles.heroDeco, style: at(4, 73, 54, 37, rot(-3, 2)) }, spin: 1.2, shift: 0.6 },
    { shot: { asset: 'vitrine.hero.mobile-a', className: styles.heroDeco, style: at(61, 60, 28, 59, rot(8, 3)) }, spin: 2.5, shift: 1, tap: true },
    { shot: { asset: 'vitrine.hero.mobile-b', className: styles.heroDeco, style: at(34, 54, 29.5, 62.3, rot(-3, 6)) }, spin: -3, shift: -1.2, tap: true },
  ];

  return (
    <VitrineMotionContext value={motionState}>
      <div className={styles.page} ref={pageRef}>
        <link rel="stylesheet" href={FONTS_HREF} precedence="default" />
        {grain && <div className={styles.grain} aria-hidden="true" style={{ '--grain': `url(${grain})` } as CSSProperties} />}
        <VitrineDock />
        <div className={styles.root} ref={rootRef}>
          {/* ── En-tête ── */}
          <header className={styles.block} id="top">
            <div className={cx(styles.art, styles.heroArt)} style={{ height: '141.5cqw' }} ref={heroArtRef}>
              <nav className={cx(styles.abs, styles.kicker, styles.row)} style={{ left: '4cqw', right: '4cqw', top: '2.2cqw' }}>
                <span className={styles.navLong}>{nav.kicker}</span>
                <span className={styles.navShort}>{nav.kickerShort}</span>
                <span className={styles.desktopOnly} style={{ display: 'flex', gap: '2.4cqw' }}>
                  {nav.links.map((l) => (
                    <a key={l.href} className={styles.navLink} href={l.href}>{l.label}</a>
                  ))}
                </span>
              </nav>
              <h1 className={cx(styles.abs, styles.heroName)} aria-label={hero.fullName} style={at(4, 6, 92)}>
                <FitText height={185} y={181} size={236}>{hero.firstName}</FitText>
              </h1>
              <Pill words={hero.traits} top={28} className={styles.heroPill} />
              <WaveMotif wave={headerWave} fill="ink" className={styles.heroDeco} style={at(4, 59, 34, 24, { borderRadius: '3cqw' })} />
              <div className={cx(styles.motif, styles.checker, styles.heroDeco)} aria-hidden="true" style={at(74, 74, 22, 34)} data-anim="pop" />
              <HeroHand cards={hand} artRef={heroArtRef} />
              <div className={cx(styles.band, styles.heroDeco)} aria-hidden="true" style={{ top: '114cqw', zIndex: 7, padding: '3.6cqw 3cqw 2.2cqw' }}>
                <FitText height={161} y={158} size={210}>{hero.lastName}</FitText>
              </div>
              <div className={cx(styles.abs, styles.desktopOnly)} aria-hidden="true" style={{ left: '46cqw', bottom: '-3cqw', width: '50cqw' }} data-anim="pop">
                <svg className={cx(styles.fit, styles.crosses)} viewBox="0 0 196 24" fill="none" strokeLinecap="round" style={{ fill: 'none' }}>
                  <path d="M7.8 9.8L12.2 14.2M12.2 9.8L7.8 14.2" strokeWidth="1.0" />
                  <path d="M50.4 8.4L57.6 15.6M57.6 8.4L50.4 15.6" strokeWidth="1.6" />
                  <path d="M92.5 6.5L103.5 17.5M103.5 6.5L92.5 17.5" strokeWidth="2.5" />
                  <path d="M138.4 8.4L145.6 15.6M145.6 8.4L138.4 15.6" strokeWidth="1.6" />
                  <path d="M183.8 9.8L188.2 14.2M188.2 9.8L183.8 14.2" strokeWidth="1.0" />
                </svg>
              </div>
            </div>
            <div className={cx(styles.text, styles.heroText)} style={at(4, 35.5, 50, undefined, { zIndex: 6 })}>
              <p className={cx(styles.lead, styles.leadHero)}>
                {hero.lead[0]}
                <br />
                {hero.lead[1]}
              </p>
              <a className={styles.btn} href={hero.cta.href}>{hero.cta.label}</a>
            </div>
            <div className={cx(styles.text, styles.about)} style={at(62, 36, 34)}>
              <span className={styles.kicker}>{hero.aboutKicker}</span>
              <p className={styles.body}>{hero.about}</p>
              <p className={styles.aboutHighlight}><mark>{hero.aboutHighlight}</mark></p>
            </div>
          </header>

          <main>
            {/* ── 01 · MT Pilates ── */}
            <section className={cx(styles.block, styles.project)} id="realisations" aria-label={pilates.name} style={{ '--trim-d': '6cqw', '--trim-s': '9cqw' } as CSSProperties}>
              <div className={cx(styles.art, styles.projectArt)} style={{ height: '127.5cqw', '--art-m': '118cqw' } as CSSProperties}>
                <Tab label={pilates.tab} side="right" top={12} />
                <h2 className={styles.abs} aria-label={pilates.name} style={at(4, 9, 42)}>
                  <FitText height={477} y={477} size={636}>MT</FitText>
                </h2>
                <div className={cx(styles.abs, styles.projectTitle)} aria-hidden="true" style={at(4, 37, 80)}>
                  <FitText height={184} y={180} size={234}>PILATES</FitText>
                </div>
                {/* Tapis de Pilates : il se déroule pli par pli */}
                <div className={cx(styles.motif, styles.checker, styles.unroll)} aria-hidden="true" style={at(4, 85.5, 62, 10)} data-anim="unroll" />
                <DraggableShot asset="vitrine.pilates.desktop" browser side={-1} style={at(4, 48, 66, 43, rot(-3, 2))} />
                <DraggableShot asset="vitrine.pilates.mobile" side={1} style={at(64, 45, 30, 63.3, rot(5, 3))} />
              </div>
              <Pill words={pilates.tags} top={98.5} />
              <ServiceBand p={pilates} className={styles.bandNudge} style={at(4, 105.5, 54)} height={77} y={75} size={98} />
              <ProjectText p={pilates} style={at(52, 10, 40)} leadClass={styles.leadPilates} />
              <Quote p={pilates} right style={at(60, 117.5, 36)} />
            </section>

            {/* ── 02 · AuTour de mon chien ── */}
            <section className={cx(styles.block, styles.project)} id="autour" aria-label={autour.name} style={{ '--trim-d': '5.9cqw', '--trim-s': '9cqw' } as CSSProperties}>
              <div className={cx(styles.art, styles.projectArt)} style={{ height: '128cqw', '--art-m': '99cqw' } as CSSProperties}>
                <Tab label={autour.tab} side="left" top={46} />
                <h2 className={styles.abs} aria-label={autour.name} style={at(4, 9, 92)}>
                  <FitText height={184} y={179} size={234}>AUTOUR</FitText>
                  <span style={{ display: 'block', marginTop: '2cqw' }}>
                    <FitText height={102} y={100} size={130}>DE MON CHIEN</FitText>
                  </span>
                </h2>
                <WaveMotif wave={autourWave} fill="ink" drift style={at(30, 69, 66, 28, { borderRadius: '4cqw' })} />
                <DraggableShot asset="vitrine.autour.desktop" browser side={1} style={at(8, 38.8, 62, 43.55, rot(2, 2))} />
                <DraggableShot asset="vitrine.autour.mobile" side={-1} style={at(73.5, 39.5, 19, 36.25, { ...rot(-4, 3), borderRadius: '2.4cqw' })} />
              </div>
              <ServiceBand p={autour} className={cx(styles.chip, styles.chipBite)} style={at(4, 116.5, 54)} height={69} y={67} size={88} />
              <ProjectText p={autour} style={at(4, 100.5, 44)} />
              <Quote p={autour} right style={at(56, 101, 40)} />
            </section>

            {/* ── 03 · Laeti ── */}
            <section className={cx(styles.block, styles.project)} id="laeti" aria-label={laeti.name} style={{ '--trim-d': '2.3cqw', '--trim-s': '-1.1cqw' } as CSSProperties}>
              {/* Navigateur et téléphone côte à côte (bandeau de prestation posé sur le navigateur),
                  le titre glissé sous les écrans (en partie masqué), texte et témoignage en deux colonnes. */}
              <div className={cx(styles.art, styles.projectArt, styles.laetiArt)} style={{ height: '91cqw', '--art-m': '74cqw' } as CSSProperties}>
                <Tab label={laeti.tab} side="right" top={18} />
                <h2 className={cx(styles.abs, styles.laetiDrop)} aria-label={laeti.name} style={at(4, 39, 92)}>
                  <FitText height={261} y={261} size={348}>LAETI</FitText>
                </h2>
                <DraggableShot asset="vitrine.laeti.desktop" browser side={-1} style={at(4, 4, 60, 40, rot(-3, 2))} />
                <DraggableShot asset="vitrine.laeti.mobile" side={1} className={styles.laetiPhone} style={at(68, 0, 22.5, 47.4, rot(6, 3))} />
                <div className={cx(styles.abs, styles.laetiDrop)} aria-hidden="true" style={at(4, 66.5, 46)}>
                  <FitText height={76} y={75} size={97} extra={<path d="M350 -5L369 -20L384 -20L368 -5Z" />}>
                    BEAUTE DES MAINS
                  </FitText>
                </div>
                {/* Croix tamponnées colonne par colonne */}
                <div className={cx(styles.motif, styles.laetiDrop)} aria-hidden="true" style={at(66, 66, 30, 6)} data-anim="stamp">
                  <svg viewBox="0 0 120 24" preserveAspectRatio="xMinYMin slice">
                    {STAMP_COLUMNS.map((i) => (
                      <path
                        key={i}
                        className={cx(styles.crosses, styles.stampCol)}
                        style={{ '--i': i } as CSSProperties}
                        d={`M${12 * i + 3.5} 3.5l5 5M${12 * i + 8.5} 3.5l-5 5M${12 * i + 3.5} 15.5l5 5M${12 * i + 8.5} 15.5l-5 5`}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        fill="none"
                      />
                    ))}
                  </svg>
                </div>
              </div>
              <ServiceBand p={laeti} style={at(8, 36.5, 40)} height={79} y={77} size={101} accent="M434 -5L455 -21L470 -21L453 -5Z" />
              <ProjectText p={laeti} style={at(4, 76, 44)} />
              <Quote p={laeti} right style={at(56, 76.5, 40)} />
            </section>

            {/* ── 04 · Sismage ── */}
            <section className={cx(styles.block, styles.project)} id="sismage" aria-label={sismage.name} style={{ '--trim-d': '6.5cqw', '--trim-s': '3cqw' } as CSSProperties}>
              <div className={cx(styles.art, styles.projectArt)} style={{ height: '97cqw', '--art-m': '83cqw' } as CSSProperties}>
                <Tab label={sismage.tab} side="left" top={24} />
                <h2 className={styles.abs} aria-label={sismage.name} style={at(4, 65, 92)}>
                  <FitText height={164} y={160} size={208}>SISMAGE</FitText>
                </h2>
                <WaveMotif wave={sismageWave} fill="lime" style={at(56, 47, 40, 15, { borderRadius: '3.5cqw' })} />
                <DraggableShot asset="vitrine.sismage.desktop" browser side={1} style={at(8, 19, 64, 44, rot(-3, 2))} />
                <DraggableShot asset="vitrine.sismage.detail" browser side={-1} style={at(49, 40.5, 34, 26, rot(5, 3))} />
                {/* Fil d'inspection : tiré une fois le détail posé (voisin direct de sa figure) */}
                <svg className={styles.leader} aria-hidden="true" style={at(LEADER.box[0], LEADER.box[1], LEADER.box[2], LEADER.box[3])} viewBox={LEADER.box.join(' ')}>
                  <path d={`M${LEADER.from.join(' ')}L${LEADER.to.join(' ')}`} pathLength={1} />
                  <rect x={LEADER.to[0] - 0.6} y={LEADER.to[1] - 0.6} width="1.2" height="1.2" />
                </svg>
              </div>
              <Pill words={sismage.tags} top={82.5} className={styles.chip} />
              <ServiceBand p={sismage} style={at(23, 3, 54)} height={90} y={88} size={114} accent="M683 -6L706 -24L724 -24L705 -6Z" />
              <ProjectText p={sismage} style={at(77, 18, 19)} />
              <Quote p={sismage} right style={at(52, 89, 44)} />
            </section>

            <OtherProjects />

            {/* ── Offres ── */}
            <section className={cx(styles.section, styles.offersSection)} id="offres" aria-label={offers.kicker}>
              <div className={cx(styles.kicker, styles.row)}>
                <span>{offers.kicker}</span>
                <span>{offers.aside}</span>
              </div>
              <div className={styles.offers}>
                {offers.items.map((o, i) => (
                  <article key={o.id} className={styles.card} data-anim="print">
                    {/* Punaise : l'objet qui arrive ; la carte et son texte restent en place */}
                    <i className={styles.cardPin} aria-hidden="true" data-anim="pop" style={{ '--pin-r': PIN_TILT[i] } as CSSProperties} />
                    <h3 className={cx(styles.keyword, styles.cardTitle)}>{o.title}</h3>
                    <p className={styles.body}>{o.text}</p>
                    <span className={cx(styles.kicker, styles.price)}>{o.price}</span>
                  </article>
                ))}
              </div>
            </section>

            {/* ── Méthode ── */}
            <section className={styles.section} id="methode">
              <h2 className={styles.methodTitle} aria-label={method.titleLabel}>
                <FitText height={128} y={113} size={130} font="condensed">{method.title[0]}</FitText>
              </h2>
              <div className={styles.methodTitle2} aria-hidden="true">
                <FitText height={132} y={131} size={119} font="condensed">{method.title[1]}</FitText>
              </div>
              <div className={styles.frieze} ref={friezeRef}>
                <div className={styles.friezeBar} aria-hidden="true" data-anim="grow" data-frieze="bar" />
                {/* Repère lié au défilement (useFriezeMarker), sous les points qu'il atteint */}
                <i className={cx(styles.marker, styles.friezeMarker)} aria-hidden="true" data-frieze="marker" />
                <ol className={styles.friezeGrid}>
                  {method.steps.map((s, i) => (
                    <li key={s.n} className={styles.step} style={{ '--i': i } as CSSProperties} data-frieze="step">
                      <i className={styles.stepDot} aria-hidden="true" data-anim="pop" data-frieze="dot" />
                      <span className={styles.kicker}>{s.n}</span>
                      <h3 className={cx(styles.keyword, styles.stepTitle)}>{s.title}</h3>
                      <p className={styles.body}>{s.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            {/* ── Contact ── */}
            <section className={styles.section} id="contact">
              <div className={styles.contactCard}>
                <i className={cx(styles.cardPin, styles.contactPin)} aria-hidden="true" data-anim="pop" />
                <h2 className={styles.contactTitle} aria-label={contact.titleLabel}>
                  <FitText height={103} y={100} size={131}>{contact.title}</FitText>
                </h2>
                <p className={cx(styles.lead, styles.contactLead)}>{contact.lead}</p>
                <p className={cx(styles.body, styles.contactText)}>{contact.text}</p>
                <div className={styles.contactRow}>
                  <div className={styles.contactLinks}>
                    <a className={styles.contactLink} href={contact.emailHref}>{contact.email}</a>
                    <a className={styles.contactLink} href={contact.phoneHref}>{contact.phone}</a>
                  </div>
                  <a className={cx(styles.btn, styles.stamp, styles.contactBtn)} href={contact.emailHref}>{contact.cta}</a>
                </div>
              </div>
            </section>
          </main>

          {/* ── Pied de page : la signature de l'affiche ── */}
          <footer className={styles.foot} id={foot.id}>
            <div className={cx(styles.band, styles.footBand)} aria-hidden="true">
              <FitText height={161} y={158} size={210}>{hero.lastName}</FitText>
            </div>
            <div className={styles.footRow}>
              <p className={styles.kicker}>
                {foot.signoff}{'\u00a0· '}{foot.place}{'\u00a0· '}{foot.year}
              </p>
              <a className={cx(styles.stamp, styles.sticker)} href="#top" aria-label={dock.topLabel} data-anim="pop">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </div>
          </footer>
        </div>
      </div>
    </VitrineMotionContext>
  );
}
