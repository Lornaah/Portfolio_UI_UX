/**
 * Vitrine « ton sur ton » : portfolio une page pour commerçants, artisans et indépendants.
 * Maquette : artefact Design « Portfolio Justine Herault » (1 · Titres prune moyenne).
 * Les valeurs entre crochets restent à remplir.
 */

export const vitrineNav = {
  kicker: 'Portfolio · Designer UI/UX & développeuse',
  /** Version courte, sur une ligne même sur petit téléphone. */
  kickerShort: 'Designer UI/UX & développeuse',
  links: [
    { href: '#realisations', label: 'Réalisations' },
    { href: '#methode', label: 'Méthode' },
    { href: '#contact', label: 'Contact' },
  ],
};

export interface VitrineChapter {
  /** Ancre de la section. */
  id: string;
  label: string;
}

/**
 * Sommaire flottant : repère « où j'en suis », passage au chapitre suivant ou précédent,
 * et accès direct à chaque projet. Apparaît une fois l'en-tête passé.
 */
export const vitrineDock = {
  label: 'Sommaire du portfolio',
  openLabel: 'Ouvrir le sommaire',
  closeLabel: 'Fermer le sommaire',
  title: 'Sommaire',
  prevLabel: 'Chapitre précédent',
  nextLabel: 'Chapitre suivant',
  topLabel: 'Haut de page',
  chapters: [
    { id: 'realisations', label: 'MT Pilates' },
    { id: 'autour', label: 'AuTour de mon chien' },
    { id: 'laeti', label: 'Laeti, beauté des mains' },
    { id: 'sismage', label: 'Sismage' },
    { id: 'autres', label: 'Autres projets' },
    { id: 'offres', label: 'Offres' },
    { id: 'methode', label: 'Méthode' },
    { id: 'contact', label: 'Contact' },
  ] satisfies VitrineChapter[] as VitrineChapter[],
};

export const vitrineHero = {
  firstName: 'JUSTINE',
  lastName: 'HERAULT',
  fullName: 'Justine Herault',
  traits: ['Joviale', 'Méticuleuse', 'Déterminée'],
  lead: ['Votre commerce a du caractère.', 'Votre site aussi.'],
  cta: { label: 'Racontez-moi votre projet', href: '#contact' },
  aboutKicker: 'Designer & développeuse',
  about: 'Je crée des sites et des applis sur mesure pour les commerçants, artisans et indépendants qui veulent se démarquer.',
  aboutHighlight: 'Pensés, dessinés et codés par la même personne.',
};

export interface VitrineQuote {
  text: string;
  author: string;
}

export interface VitrineNext {
  href: string;
  label: string;
}

export interface VitrineProject {
  id: string;
  tab: string;
  name: string;
  lead: string;
  body: string;
  /** Bandeau en majuscules (type de prestation). */
  service: string;
  tags?: string[];
  quote: VitrineQuote;
  /** Lien vers la suite du parcours, sous le témoignage. */
  next: VitrineNext;
}

export const vitrineProjects = {
  pilates: {
    id: 'pilates',
    tab: '01 · MT Pilates',
    name: 'MT Pilates',
    lead: 'Un studio de Pilates dans la poche de chaque élève.',
    body: 'Réservations, séances à distance, programmes et suivi, réunis dans une appli à ses couleurs. Du premier croquis à la mise en ligne, j’ai tout conçu et développé.',
    service: 'Appli sur mesure',
    tags: ['Coaching', 'Pilates', 'Appli web'],
    quote: {
      text: 'Je suis trop contente, l’appli me ressemble tellement ! Mes élèves l’ont adoptée dès la première semaine.',
      author: 'Marion, coach Pilates',
    },
    next: { href: '#autour', label: 'Projet suivant · AuTour de mon chien' },
  },
  autour: {
    id: 'autour',
    tab: '02 · AuTour de mon chien',
    name: 'AuTour de mon chien',
    lead: 'Un site qui parle comme elle : avec douceur et clarté.',
    body: 'Un site et un logo qui rassurent les propriétaires dès la première visite. Elle publie ses pages et ses articles en toute autonomie.',
    service: 'Site vitrine et logo',
    quote: {
      text: 'Le site représente tellement ma personnalité. On me dit souvent qu’on a l’impression de me connaître avant le premier rendez-vous.',
      author: 'Laurence, éducatrice canine',
    },
    next: { href: '#laeti', label: 'Projet suivant · Laeti' },
  },
  laeti: {
    id: 'laeti',
    tab: '03 · Laeti',
    name: 'Laeti, beauté des mains',
    lead: 'Un quiz chronométré qui a mis l’ambiance au salon.',
    body: 'Un grand écran, un QR code, et ses invitées qui répondent depuis leur téléphone jusqu’au podium.',
    service: 'Identité visuelle',
    quote: {
      text: 'Mes clientes ont adoré le quiz, on en parle encore au salon !',
      author: 'Laeti, prothésiste ongulaire',
    },
    next: { href: '#sismage', label: 'Projet suivant · Sismage' },
  },
  sismage: {
    id: 'sismage',
    tab: '04 · Sismage',
    name: 'Sismage',
    lead: 'Je conçois aussi des logiciels exigeants.',
    body: 'Sismage, logiciel de géosciences, est mon principal client depuis plus de trois ans.',
    service: 'Logiciel métier',
    tags: ['Recherche UX', 'Ateliers', 'Prototypes', 'Composants Java'],
    quote: {
      text: 'Justine comprend nos utilisateurs autant que notre code : les écrans sont enfin simples à prendre en main.',
      author: 'Équipe Sismage, TotalEnergies',
    },
    next: { href: '#autres', label: 'Voir les autres projets' },
  },
} satisfies Record<string, VitrineProject>;

export interface OtherProject {
  id: string;
  title: string;
  desc: string;
  tags: string[];
}

/** Carrousel « Autres projets » : la numérotation suit les quatre réalisations (05 → 10). */
export const otherProjectsCopy = {
  title: 'AUTRES PROJETS',
  titleLabel: 'Autres projets',
  intro: 'Des sites, des applis, des interfaces métier et quelques projets pour le plaisir.',
  carouselLabel: 'Autres projets, carrousel en cascade',
  prev: 'Projet précédent',
  next: 'Projet suivant',
  firstNumber: 5,
  total: 10,
};

export const otherProjects: OtherProject[] = [
  { id: 'sismage-charte', title: 'Charte graphique Sismage', desc: 'Couleurs, icônes et composants partagés par toute l’équipe.', tags: ['Design system', 'Figma'] },
  { id: 'autre-06', title: '[Projet 06]', desc: '[Description courte]', tags: ['[Tag]'] },
  { id: 'autre-07', title: '[Projet 07]', desc: '[Description courte]', tags: ['[Tag]'] },
  { id: 'autre-08', title: '[Projet 08]', desc: '[Description courte]', tags: ['[Tag]'] },
  { id: 'autre-09', title: '[Projet 09]', desc: '[Description courte]', tags: ['[Tag]'] },
  { id: 'autre-10', title: '[Projet 10]', desc: '[Description courte]', tags: ['[Tag]'] },
];

export const vitrineOffers = {
  kicker: 'Ce que je peux faire pour vous',
  aside: 'Trois formules, sur mesure',
  items: [
    { id: 'vitrine', title: 'Site vitrine', text: 'Pour être trouvé et donner envie de pousser la porte.', price: 'À partir de [prix] €' },
    { id: 'appli', title: 'Appli sur mesure', text: 'Réservations, quiz, suivi client : l’outil qui vous simplifie la vie.', price: 'À partir de [prix] €' },
    { id: 'identite', title: 'Identité visuelle', text: 'Logo, couleurs, réseaux sociaux : une image qui vous ressemble.', price: 'À partir de [prix] €' },
  ],
};

export const vitrineMethod = {
  title: ['L’AUDACE DU DESIGN,', 'LA PRÉCISION DU CODE.'],
  titleLabel: 'L’audace du design, la précision du code.',
  steps: [
    { n: '01', title: 'J’écoute', text: 'Votre métier, vos clients, ce qui vous rend unique. Je repars avec votre vision, pas la mienne.' },
    { n: '02', title: 'J’imagine', text: 'Des pistes franches et colorées, qui ne ressemblent pas au site du voisin. On choisit ensemble.' },
    { n: '03', title: 'J’organise', text: 'Une grille, des règles, un planning. Sous l’apparence joyeuse, chaque détail est à sa place.' },
    { n: '04', title: 'Je concrétise', text: 'Je développe, je teste, je mets en ligne. Et je reste là après : votre réussite compte plus que la date de remise.' },
  ],
};

export const vitrineContact = {
  title: 'ON EN PARLE ?',
  titleLabel: 'On en parle ?',
  lead: 'Une idée, un projet, une envie de changement ?',
  text: 'Racontez-moi tout autour d’un café près de Pau, ou en visio. Je vous réponds sous 48 h, avec un avis franc et des idées.',
  email: '[votre e-mail]',
  phone: '[votre téléphone]',
  /** À renseigner : adresse et numéro réels (liens mailto: et tel:). */
  emailHref: 'mailto:',
  phoneHref: 'tel:',
  cta: 'Écrivez-moi',
};

/**
 * Pied de page : la signature de l'affiche (reprise du bandeau HERAULT), une pastille
 * « haut de page » et une ligne d'atelier. Le sommaire s'efface quand il est à moitié visible.
 */
export const vitrineFoot = {
  /** Ancre du pied de page (le sommaire la surveille). */
  id: 'fin',
  signoff: 'Pensé, dessiné, développé par Justine Herault',
  place: 'France',
  year: 2026,
};
