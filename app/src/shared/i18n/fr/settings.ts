// Le français des options: les notes sur chaque clé sont dans en/settings.ts.
export default {
  // The game's menu entry is "Options" (GS GAMEMENU_OPTIONS), not "Réglages".
  title: 'Options',
  categories: {
    label: 'Catégories',
    general: 'Général',
    appearance: 'Apparence',
    graphics: 'Graphismes',
    game: 'Jeu et addons',
    about: 'À propos de Twinmap',
  },

  gameFolder: {
    title: 'Dossier du jeu',
    notFound: 'Introuvable',
    change: 'Changer de dossier',
    choose: 'Choisir le dossier du jeu',
  },

  distances: {
    label: 'Distances',
    yards: 'Yards',
    metres: 'Mètres',
  },

  layout: {
    label: 'Carte',
    left: 'À gauche',
    right: 'À droite',
    hint: 'M la fait passer de l’autre côté à tout moment.',
    custom: 'Votre disposition place la carte : déplacez-la avec {edit}.',
  },

  mapLook: {
    label: 'Carte 2D',
    tiles: 'Minicarte',
    parchment: 'Carte du monde',
    hint: 'En carte du monde, elle est dessinée comme la carte du jeu, chaque zone comme explorée, sans les noms de lieux de Twinmap. La vue 3D garde la minicarte.',
  },

  arrow: {
    title: 'Flèche',
    colour: 'Couleur',
    size: 'Taille',
    default: 'Par défaut',
  },

  icons: {
    label: 'Icônes de la carte',
    game: 'Jeu',
    hint: 'Pour les quêtes disponibles, les quêtes à rendre et les objectifs. Quand les icônes choisies n’en ont pas, celle de Twinmap s’affiche.',
  },

  objectives: {
    label: 'Objectifs',
    icons: 'Icônes',
    areas: 'Zones',
    hint: 'Les zones, comme sur la carte du jeu, sont tracées autour des lieux où Questie place chaque objectif.',
  },

  graphics: {
    quality: 'Qualité',
    low: 'Basse',
    medium: 'Moyenne',
    high: 'Haute',
    custom: 'Personnalisée',
    qualityHint: 'Règle tout ce qui suit en une fois. Modifier une option la fait passer à Personnalisée.',
    view3d: 'Vue 3D',
    buildings: 'Bâtiments',
    cost: 'Chaque option coûte de la mémoire et du temps à la carte graphique. Propre à cette fenêtre : un téléphone ou une tablette garde son propre choix.',
    trees: 'Arbres',
    density: "Combien d'arbres",
    few: 'Peu',
    some: 'Quelques-uns',
    many: 'Beaucoup',
    treesHint: "Les forêts denses sont éclaircies et aucune feuille n'est dessinée autour du personnage : le sol et les routes restent visibles.",
    objects: 'Objets',
    objectsHint: 'Clôtures, charrettes, lanternes, tentes, braseros.',
    ground: 'Texture du sol de près',
    groundHint: 'De près, le sol est dessiné avec les textures du jeu et reste net.',
    daynight: 'Jour et nuit',
    daynightHint: "La lumière suit l'heure du jour dans le jeu, et les fenêtres s'allument la nuit. L'anneau sous le nom de la zone déplace le soleil ; un clic revient à l'heure du jeu.",
    dungeons: 'Donjon 3D (expérimental)',
    dungeonsHint: 'Donjons et raids dans la vue 3D, salles ouvertes vues d’en haut. Encore en chantier : l’affichage peut être faux ou lent.',
    memory: 'Mémoire de la carte graphique : {amount}',
    amount: 'environ {mb} Mo',
    costMb: '+{mb} Mo',
    card: 'Carte graphique',
  },

  window: {
    onTop: 'Garder Twinmap au-dessus des autres fenêtres',
    textSize: 'Taille du texte',
    gpu: 'Utiliser l’accélération matérielle',
    gpuHint: 'Désactivez-la si la carte clignote ou reste noire. Sans elle, la vue 3D est plus lente.',
    restartNeeded: 'Prend effet au redémarrage de Twinmap.',
    // "Redémarrer maintenant" is long for a button on the same line: the verb alone says it.
    restartNow: 'Redémarrer',
  },

  phone: {
    title: 'Téléphone et tablette',
    share: 'Afficher la carte sur mes autres appareils',
    codeLabel: 'L’adresse ci-contre, sous forme de code pour l’appareil photo d’un téléphone',
    scan: 'Scannez le code, ou ouvrez',
    homeOnly: 'Uniquement pour les appareils de votre réseau domestique. Windows peut demander une fois de l’autoriser.',
  },

  found: {
    inFolder: 'Trouvé dans ce dossier',
    addon: 'Addon Twinmap Forever',
    questie: 'PNJ, services et quêtes',
    optional: 'facultatif',
    installed: 'Installé',
    get: 'Obtenir sur CurseForge',
    map: 'Carte',
    mapLooking: 'Recherche en cours',
    mapNoGame: 'En attente du dossier du jeu',
    // French writes a narrow no-break space before %, as Intl fr-FR does.
    mapBuilding: 'En construction, {percent} %',
    // Feminine: it is "la carte".
    mapFailed: 'Non construite : {message}',
    mapReady: 'Prête, jeu {version}',
  },

  version: {
    updatesWhileOpen: 'Se met à jour toute seule. Une nouvelle version trouvée pendant que Twinmap est ouverte s’installe à sa fermeture. L’addon se met à jour via CurseForge.',
    report: 'Signaler un bug ou une idée',
    firstRun: 'Refaire les premiers pas',
  },

  keys: {
    // Key Bindings in the game: "Raccourcis" (GS KEY_BINDINGS).
    title: 'Raccourcis',
    layers: 'Filtres',
    follow: 'Activer ou désactiver Suivre',
    north: 'La carte tourne avec votre personnage, ou le nord en haut',
    side: 'Carte de l’autre côté du panneau',
    spaces: 'Les dispositions, dans l’ordre de leur menu',
    fullScreen: 'Plein écran',
    ctrl: 'Ctrl',
    zoom: 'Taille du texte, aussi Ctrl et la molette hors de la carte',
    // "ces options": the page is called Options.
    close: 'Ferme une étiquette, les Filtres, ces options',
    arrows: 'Flèches',
    move: 'Déplacer la carte et zoomer',
    // How French players name holding the right button while moving the mouse.
    rightDrag: 'Clic droit maintenu',
    turn: 'Tourner la carte',
    // The game's name of the key (KEY_SPACE).
    space: 'Espace',
    label: 'Étiquette au centre de la carte',
  },

  about: {
    // Product and licence names stay as they are.
    what: 'Une carte en direct de World of Warcraft: Forever pour votre second écran. Logiciel libre sous la GNU General Public License, version 3. Fourni sans aucune garantie.',
    notAffiliated: 'Non affilié à Blizzard Entertainment, ni approuvé par cette société. World of Warcraft est une marque commerciale de Blizzard Entertainment, Inc.',
    // French "one" covers 0 and 1.
    built: {
      one: 'Conçu avec : la licence de {count} projet inclus',
      many: 'Conçu avec : les licences des {count} projets inclus',
      other: 'Conçu avec : les licences des {count} projets inclus',
    },
    seeText: 'Voir le texte',
  },

  feedback: {
    // "Avis", as the button that opens it (fr/app.ts, top.feedback).
    title: 'Avis',
    // A GitHub issue is "ticket", the common French word for it.
    intro: 'Vous avez trouvé un bug ou vous avez une idée ? Ouvrez un ticket sur GitHub. Il s’ouvre avec les détails ci-dessous déjà inclus, et vous voyez chaque mot avant de le publier.',
    github: 'Ouvrir un ticket sur GitHub',
    carries: 'Twinmap n’envoie rien de lui-même : le ticket ne contient que ce que vous écrivez et les détails affichés ici.',
    privacy: 'Confidentialité',
    details: 'Ce que Twinmap ajoute à votre ticket',
    logCopy: 'Pour un bug, le journal aide : c’est le relevé que Twinmap tient de ce qui lui arrive (démarrage, jeu trouvé, carte, liaison). Copiez-le et collez-le dans le ticket, ou joignez le fichier depuis son dossier.',
    log: 'Pour un bug, le journal aide : c’est le relevé que Twinmap tient de ce qui lui arrive (démarrage, jeu trouvé, carte, liaison). Copiez-le dans l’app, sur votre ordinateur.',
    copyDetails: 'Copier les détails',
    copyLog: 'Copier le journal',
    openLogFolder: 'Ouvrir le dossier du journal',
    copied: 'Copié',
    close: 'Fermer',
    letterTop: 'Ce qui s’est passé, ou ce que vous aimeriez :',
  },
}
