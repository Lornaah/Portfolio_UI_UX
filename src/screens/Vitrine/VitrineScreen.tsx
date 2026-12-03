import { useRef } from 'react';
import type { CSSProperties } from 'react';
import { ImageSlot } from '../../components/ImageSlot';
import { getImage } from '../../data/assets';
import {
  vitrineContact as contact,
  vitrineHero as hero,
  vitrineMarquee as marquee,
  vitrineMethod as method,
  vitrineNav as nav,
  vitrineOffers as offers,
  vitrineProjects as projects,
} from '../../data/vitrine';
import type { VitrineProject } from '../../data/vitrine';
import { FitText } from './FitText';
import { OtherProjects } from './OtherProjects';
import { useVitrineMotion } from './useVitrineMotion';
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

function Shot({ asset, browser, className, style }: { asset: string; browser?: boolean; className?: string; style: CSSProperties }) {
  const { alt } = getImage(asset);
  return (
    <figure className={cx(styles.shot, browser && styles.browser, className)} style={style} aria-label={alt || undefined}>
      <ImageSlot id={asset} className={styles.fill} placeholder={<span className={styles.shotLabel}>Capture provisoire</span>} />
    </figure>
  );
}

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

function WaveMotif({ wave, fill, className, style }: { wave: Wave; fill: 'ink' | 'lime'; className?: string; style: CSSProperties }) {
  return (
    <div className={cx(styles.motif, styles.wavebox, className)} aria-hidden="true" style={style}>
      <svg viewBox={wave.viewBox} preserveAspectRatio={wave.preserveAspectRatio}>
        <path d={wave.d} className={fill === 'ink' ? styles.waveInk : styles.waveLime} />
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

/** Découpe un texte en mots animables (`--i` : rang, `--p` : avancement 0 → 1). Les espaces restent hors des spans. */
function Words({ text, from = 0 }: { text: string; from?: number }) {
  const words = text.split(' ');
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          <span className={styles.word} style={{ '--i': from + i, '--p': i / Math.max(1, words.length - 1) } as CSSProperties}>{w}</span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </>
  );
}

/** Bandeau défilant : sa vitesse et son inclinaison suivent le scroll (useVitrineMotion). */
function Marquee() {
  const group = (k: number) => (
    <span key={k} className={styles.marqueeGroup}>
      {marquee.map((t) => (
        <span key={t} className={styles.marqueeItem}>
          {t}
          <i className={styles.marqueeMark} />
        </span>
      ))}
    </span>
  );
  return (
    <div className={styles.marquee} aria-hidden="true">
      <div className={styles.marqueeTrack} data-marquee>
        {[0, 1, 2, 3].map(group)}
      </div>
    </div>
  );
}

function ProjectText({ p, style, leadClass }: { p: VitrineProject; style: CSSProperties; leadClass?: string }) {
  return (
    <div className={styles.text} style={style}>
      <p className={cx(styles.lead, styles.scrub, leadClass ?? styles.leadProject)}><Words text={p.lead} /></p>
      <p className={styles.body}>{p.body}</p>
    </div>
  );
}

function Quote({ p, style, right }: { p: VitrineProject; style: CSSProperties; right?: boolean }) {
  return (
    <figure className={cx(styles.text, styles.quoteBlock, right && styles.quoteRight)} style={{ margin: 0, ...style }}>
      <blockquote className={styles.quote}>« {p.quote.text} »</blockquote>
      <figcaption className={styles.kicker}>— {p.quote.author}</figcaption>
    </figure>
  );
}

/* ── Page ───────────────────────────────────────────── */

/** Vitrine « ton sur ton » : portfolio une page, composition éditoriale en aplats prune et citron vert. */
export function VitrineScreen() {
  const { pilates, autour, laeti, sismage } = projects;
  const grain = getImage('vitrine.grain').src;
  const rootRef = useRef<HTMLDivElement>(null);
  useVitrineMotion(rootRef);

  return (
    <div className={styles.page}>
      <link rel="stylesheet" href={FONTS_HREF} precedence="default" />
      <div className={styles.progress} aria-hidden="true" />
      <div className={styles.root} ref={rootRef}>
        {/* Motif de croix (Laeti) */}
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
          <defs>
            <pattern id="vt-crosses" width="12" height="12" patternUnits="userSpaceOnUse">
              <path className={styles.crosses} d="M3.5 3.5l5 5M8.5 3.5l-5 5" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            </pattern>
          </defs>
        </svg>

        {/* ── En-tête ── */}
        <header className={styles.block}>
          <div className={cx(styles.art, styles.heroArt)} style={{ height: '141.5cqw' }}>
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
            <div className={cx(styles.motif, styles.checker, styles.heroDeco)} aria-hidden="true" style={at(74, 74, 22, 34)} />
            <Shot asset="vitrine.hero.desktop" browser className={styles.heroDeco} style={at(4, 73, 54, 37, rot(-3, 2))} />
            <Shot asset="vitrine.hero.mobile-a" className={styles.heroDeco} style={at(61, 60, 28, 59, rot(8, 3))} />
            <Shot asset="vitrine.hero.mobile-b" className={styles.heroDeco} style={at(34, 54, 29.5, 62.3, rot(-3, 6))} />
            <div className={cx(styles.band, styles.heroDeco)} aria-hidden="true" style={{ top: '114cqw', zIndex: 7, padding: '3.6cqw 3cqw 2.2cqw' }}>
              <FitText height={161} y={158} size={210}>{hero.lastName}</FitText>
            </div>
            <div className={cx(styles.abs, styles.desktopOnly)} aria-hidden="true" style={{ left: '46cqw', bottom: '-3cqw', width: '50cqw' }}>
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
              <Words text={hero.lead[0]} />
              <br />
              <Words text={hero.lead[1]} from={hero.lead[0].split(' ').length} />
            </p>
            <a className={styles.btn} href={hero.cta.href} data-magnetic>{hero.cta.label}</a>
          </div>
          <div className={cx(styles.text, styles.about)} style={at(62, 36, 34)}>
            <span className={styles.kicker}>{hero.aboutKicker}</span>
            <p className={styles.body}>{hero.about}</p>
            <p className={styles.aboutHighlight}><mark>{hero.aboutHighlight}</mark></p>
          </div>
        </header>

        <main>
          <Marquee />
          {/* ── 01 · MT Pilates ── */}
          <section className={cx(styles.block, styles.project)} id="realisations" aria-label={pilates.name} style={{ '--trim-d': '9cqw', '--trim-s': '9cqw' } as CSSProperties}>
            <div className={cx(styles.art, styles.projectArt)} style={{ height: '127.5cqw', '--art-m': '118cqw' } as CSSProperties}>
              <Tab label={pilates.tab} side="right" top={12} />
              <h2 className={styles.abs} aria-label={pilates.name} style={at(4, 9, 42)}>
                <FitText height={477} y={477} size={636}>MT</FitText>
              </h2>
              <div className={cx(styles.abs, styles.projectTitle)} aria-hidden="true" style={at(4, 37, 80)}>
                <FitText height={184} y={180} size={234}>PILATES</FitText>
              </div>
              <div className={cx(styles.motif, styles.checker)} aria-hidden="true" style={at(4, 85.5, 62, 10)} />
              <Shot asset="vitrine.pilates.desktop" browser style={at(4, 48, 66, 43, rot(-3, 2))} />
              <Shot asset="vitrine.pilates.mobile" style={at(64, 45, 30, 63.3, rot(5, 3))} />
            </div>
            <Pill words={pilates.tags} top={98.5} />
            <ServiceBand p={pilates} className={styles.bandNudge} style={at(4, 105.5, 54)} height={77} y={75} size={98} />
            <ProjectText p={pilates} style={at(52, 10, 40)} leadClass={styles.leadPilates} />
            <Quote p={pilates} right style={at(60, 117.5, 36)} />
          </section>

          {/* ── 02 · AuTour de mon chien ── */}
          <section className={cx(styles.block, styles.project)} aria-label={autour.name} style={{ '--trim-d': '10.5cqw', '--trim-s': '9cqw' } as CSSProperties}>
            <div className={cx(styles.art, styles.projectArt)} style={{ height: '128cqw', '--art-m': '99cqw' } as CSSProperties}>
              <Tab label={autour.tab} side="left" top={46} />
              <h2 className={styles.abs} aria-label={autour.name} style={at(4, 9, 92)}>
                <FitText height={184} y={179} size={234}>AUTOUR</FitText>
                <span style={{ display: 'block', marginTop: '2cqw' }}>
                  <FitText height={102} y={100} size={130}>DE MON CHIEN</FitText>
                </span>
              </h2>
              <WaveMotif wave={autourWave} fill="ink" style={at(30, 69, 66, 28, { borderRadius: '4cqw' })} />
              <Shot asset="vitrine.autour.desktop" browser style={at(8, 38.8, 62, 43.55, rot(2, 2))} />
              <Shot asset="vitrine.autour.mobile" style={at(73.5, 39.5, 19, 36.25, { ...rot(-4, 3), borderRadius: '2.4cqw' })} />
            </div>
            <ServiceBand p={autour} className={cx(styles.chip, styles.chipBite)} style={at(4, 116.5, 54)} height={69} y={67} size={88} />
            <ProjectText p={autour} style={at(4, 100.5, 44)} />
            <Quote p={autour} right style={at(56, 101, 40)} />
          </section>

          {/* ── 03 · Laeti ── */}
          <section className={cx(styles.block, styles.project)} aria-label={laeti.name} style={{ '--trim-d': '2.3cqw', '--trim-s': '-1.1cqw' } as CSSProperties}>
            {/* Navigateur et téléphone côte à côte (bandeau de prestation posé sur le navigateur),
                le titre glissé sous les écrans (en partie masqué), texte et témoignage en deux colonnes. */}
            <div className={cx(styles.art, styles.projectArt)} style={{ height: '91cqw', '--art-m': '74cqw' } as CSSProperties}>
              <Tab label={laeti.tab} side="right" top={18} />
              <h2 className={styles.abs} aria-label={laeti.name} style={at(4, 39, 92)}>
                <FitText height={261} y={261} size={348}>LAETI</FitText>
              </h2>
              <Shot asset="vitrine.laeti.desktop" browser style={at(4, 4, 60, 40, rot(-3, 2))} />
              <Shot asset="vitrine.laeti.mobile" style={at(68, 0, 22.5, 47.4, rot(6, 3))} />
              <div className={styles.abs} aria-hidden="true" style={at(4, 66.5, 46)}>
                <FitText height={76} y={75} size={97} extra={<path d="M350 -5L369 -20L384 -20L368 -5Z" />}>
                  BEAUTE DES MAINS
                </FitText>
              </div>
              <div className={styles.motif} aria-hidden="true" style={at(66, 66, 30, 6)}>
                <svg viewBox="0 0 120 24" preserveAspectRatio="xMinYMin slice">
                  <rect width="120" height="24" fill="url(#vt-crosses)" />
                </svg>
              </div>
            </div>
            <ServiceBand p={laeti} style={at(8, 36.5, 40)} height={79} y={77} size={101} accent="M434 -5L455 -21L470 -21L453 -5Z" />
            <ProjectText p={laeti} style={at(4, 76, 44)} />
            <Quote p={laeti} right style={at(56, 76.5, 40)} />
          </section>

          {/* ── 04 · Sismage ── */}
          <section className={cx(styles.block, styles.project)} aria-label={sismage.name} style={{ '--trim-d': '7.4cqw', '--trim-s': '3cqw' } as CSSProperties}>
            <div className={cx(styles.art, styles.projectArt)} style={{ height: '97cqw', '--art-m': '83cqw' } as CSSProperties}>
              <Tab label={sismage.tab} side="left" top={24} />
              <h2 className={styles.abs} aria-label={sismage.name} style={at(4, 65, 92)}>
                <FitText height={164} y={160} size={208}>SISMAGE</FitText>
              </h2>
              <WaveMotif wave={sismageWave} fill="lime" style={at(56, 47, 40, 15, { borderRadius: '3.5cqw' })} />
              <Shot asset="vitrine.sismage.desktop" browser style={at(8, 19, 64, 44, rot(-3, 2))} />
              <Shot asset="vitrine.sismage.detail" browser style={at(42, 39.5, 34, 26, rot(5, 3))} />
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
              {offers.items.map((o) => (
                <article key={o.id} className={styles.card}>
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
            <div className={styles.frieze}>
              <div className={styles.friezeBar} aria-hidden="true" />
              <ol className={styles.friezeGrid}>
                {method.steps.map((s, i) => (
                  <li key={s.n} className={styles.step} style={{ '--i': i } as CSSProperties}>
                    <i className={styles.stepDot} aria-hidden="true" />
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
              <h2 className={styles.contactTitle} aria-label={contact.titleLabel}>
                <FitText height={103} y={100} size={131}>{contact.title}</FitText>
              </h2>
              <p className={cx(styles.lead, styles.scrub, styles.contactLead)}><Words text={contact.lead} /></p>
              <p className={cx(styles.body, styles.contactText)}>{contact.text}</p>
              <div className={styles.contactRow}>
                <div className={styles.contactLinks}>
                  <a className={styles.contactLink} href={contact.emailHref}>{contact.email}</a>
                  <a className={styles.contactLink} href={contact.phoneHref}>{contact.phone}</a>
                </div>
                <a className={cx(styles.btn, styles.contactBtn)} href={contact.emailHref} data-magnetic>{contact.cta}</a>
              </div>
            </div>
          </section>
        </main>

        {grain && <div className={styles.grain} aria-hidden="true" style={{ '--grain': `url(${grain})` } as CSSProperties} />}
      </div>
    </div>
  );
}
