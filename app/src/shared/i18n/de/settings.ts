// Das Deutsch der Optionen: the notes on every key are in en/settings.ts.
export default {
  // The game's menu entry is "Optionen" (GS GAMEMENU_OPTIONS), not "Einstellungen".
  title: 'Optionen',
  categories: {
    label: 'Kategorien',
    general: 'Allgemein',
    appearance: 'Darstellung',
    graphics: 'Grafik',
    game: 'Spiel und Addons',
    about: 'Über Twinmap',
  },

  gameFolder: {
    title: 'Spielordner',
    notFound: 'Nicht gefunden',
    change: 'Ordner ändern',
    choose: 'Spielordner wählen',
  },

  distances: {
    label: 'Entfernungen',
    yards: 'Yards',
    metres: 'Meter',
  },

  layout: {
    label: 'Karte',
    left: 'Links',
    right: 'Rechts',
    hint: 'Mit M wechselt sie jederzeit die Seite.',
    custom: 'Eure Anordnung legt die Karte fest: Verschiebt sie mit {edit}.',
  },

  mapLook: {
    label: '2D-Karte',
    tiles: 'Minikarte',
    parchment: 'Weltkarte',
    hint: 'Als Weltkarte wird sie wie die Karte des Spiels gezeichnet, jede Zone wie erkundet, ohne die Ortsnamen von Twinmap. Die 3D-Ansicht bleibt bei der Minikarte.',
  },

  arrow: {
    title: 'Pfeil',
    colour: 'Farbe',
    size: 'Größe',
    default: 'Standard',
  },

  icons: {
    label: 'Kartensymbole',
    game: 'Spiel',
    hint: 'Für verfügbare Quests, Quests zum Abgeben und Questziele. Wo die gewählten Symbole keines haben, erscheint das von Twinmap.',
  },

  objectives: {
    label: 'Questziele',
    icons: 'Symbole',
    areas: 'Bereiche',
    hint: 'Die Bereiche werden wie auf der Spielkarte um die Orte gezeichnet, an denen Questie jedes Questziel zeigt.',
  },

  graphics: {
    quality: 'Qualität',
    low: 'Niedrig',
    medium: 'Mittel',
    high: 'Hoch',
    custom: 'Benutzerdefiniert',
    qualityHint: 'Stellt alles darunter auf einmal ein. Wird eine Option geändert, steht hier Benutzerdefiniert.',
    view3d: '3D-Ansicht',
    buildings: 'Gebäude',
    cost: 'Jede Option kostet Speicher und Zeit der Grafikkarte. Gilt nur für dieses Fenster: Handy und Tablet haben ihre eigene Einstellung.',
    trees: 'Bäume',
    density: 'Wie viele Bäume',
    few: 'Wenige',
    some: 'Einige',
    many: 'Viele',
    treesHint: 'Dichte Wälder werden ausgedünnt und um die Figur herum fehlen die Blätter: Boden und Wege bleiben sichtbar.',
    objects: 'Objekte',
    objectsHint: 'Zäune, Karren, Laternen, Zelte, Feuerschalen.',
    ground: 'Bodentextur aus der Nähe',
    groundHint: 'Aus der Nähe wird der Boden mit den Texturen des Spiels gezeichnet und bleibt scharf.',
    daynight: 'Tag und Nacht',
    daynightHint: 'Das Licht folgt der Tageszeit im Spiel, nachts leuchten die Fenster. Der Ring unter dem Namen der Zone verschiebt die Sonne, ein Klick kehrt zur Spielzeit zurück.',
    dungeons: '3D-Dungeon (experimentell)',
    dungeonsHint: 'Dungeons und Schlachtzüge in der 3D-Ansicht, die Räume von oben offen. Noch im Aufbau: Die Darstellung kann falsch oder langsam sein.',
    memory: 'Grafikspeicher: {amount}',
    amount: 'etwa {mb} MB',
    costMb: '+{mb} MB',
    card: 'Grafikkarte',
  },

  window: {
    // "Immer im Vordergrund" is how Windows and German apps name it.
    onTop: 'Twinmap immer im Vordergrund',
    // The game's "Schriftgröße" (GS FONT_SIZE).
    textSize: 'Schriftgröße',
    gpu: 'Hardwarebeschleunigung verwenden',
    gpuHint: 'Deaktiviert sie, wenn die Karte flimmert oder schwarz bleibt. Ohne sie ist die 3D-Ansicht langsamer.',
    // As the game's CLIENT_RESTART_ALERT.
    restartNeeded: 'Wird erst nach dem Neustart von Twinmap wirksam.',
    // The game's "Neu starten" (GS RESTART): "Jetzt neu starten" is long beside restartNeeded.
    restartNow: 'Neu starten',
  },

  phone: {
    // "Handy" is what German players say for a phone.
    title: 'Handy und Tablet',
    share: 'Karte auf anderen Geräten anzeigen',
    codeLabel: 'Die Adresse daneben als Code für die Kamera eines Handys',
    scan: 'Scannt den Code oder öffnet',
    homeOnly: 'Nur für Geräte in Eurem Heimnetz. Windows bittet eventuell einmal um Erlaubnis.',
  },

  found: {
    inFolder: 'Darin gefunden',
    addon: 'Twinmap-Forever-Addon',
    // "Dienste" as the services layer (de/map.ts).
    questie: 'NSC, Dienste und Quests',
    optional: 'optional',
    installed: 'Installiert',
    get: 'Von CurseForge laden',
    map: 'Karte',
    mapLooking: 'Wird gesucht',
    mapNoGame: 'Wartet auf den Spielordner',
    // A no-break space before %, as Intl de-DE writes it.
    mapBuilding: 'Wird erstellt, {percent} %',
    mapFailed: 'Nicht erstellt: {message}',
    mapReady: 'Bereit, Spiel {version}',
  },

  version: {
    updatesWhileOpen: 'Aktualisiert sich selbst. Eine neue Version, die gefunden wird, während Twinmap offen ist, wird beim Schließen installiert. Das Addon wird über CurseForge aktualisiert.',
    report: 'Fehler oder Idee melden',
    firstRun: 'Erste Schritte wiederholen',
  },

  keys: {
    // Key Bindings in the game (GS KEY_BINDINGS).
    title: 'Tastaturbelegung',
    layers: 'Filter',
    // The game's "ein/aus" (GS BINDING_NAME_TOGGLEWORLDMAP "Weltkarte ein/aus").
    follow: 'Folgen ein/aus',
    // "genordet" is the German word for a map with north up.
    north: 'Karte dreht sich mit Eurem Charakter oder ist genordet',
    side: 'Karte auf die andere Seite',
    spaces: 'Die Anordnungen, in der Reihenfolge ihres Menüs',
    fullScreen: 'Vollbild',
    // German keyboards say Strg, as the game (GS CTRL_KEY_TEXT).
    ctrl: 'Strg',
    zoom: 'Schriftgröße, auch Strg und Mausrad außerhalb der Karte',
    // Our word for the label of a point: "Infofeld". "diese Optionen": the page is called Optionen.
    close: 'Schließt ein Infofeld, die Filter, diese Optionen',
    // Not "Pfeile": the Arrow of the route is "Pfeil".
    arrows: 'Pfeiltasten',
    move: 'Karte verschieben und zoomen',
    // The game's name of the button (GS KEY_BUTTON2): the drag goes in turn.
    rightDrag: 'Rechte Maustaste',
    turn: 'Halten und ziehen: Karte drehen',
    // The game's name of the key (GS KEY_SPACE).
    space: 'Leertaste',
    label: 'Infofeld in der Kartenmitte',
  },

  about: {
    // Product and licence names stay as they are.
    what: 'Eine Live-Karte von World of Warcraft: Forever für Euren zweiten Bildschirm. Freie Software unter der GNU General Public License, Version 3. Ohne jegliche Gewährleistung.',
    notAffiliated: 'Steht in keiner Verbindung zu Blizzard Entertainment und wird nicht von Blizzard Entertainment unterstützt. World of Warcraft ist eine Marke von Blizzard Entertainment, Inc.',
    built: {
      one: 'Erstellt mit {count} Projekt: seine Lizenz',
      other: 'Erstellt mit {count} Projekten: ihre Lizenzen',
    },
    seeText: 'Text anzeigen',
  },

  feedback: {
    title: 'Feedback',
    // A GitHub issue is "Issue", as German developers call it.
    intro: 'Einen Fehler gefunden oder eine Idee? Eröffnet ein Issue auf GitHub. Es öffnet sich mit den Details unten, und Ihr seht jedes Wort, bevor Ihr es veröffentlicht.',
    github: 'Issue auf GitHub eröffnen',
    carries: 'Twinmap sendet von selbst nichts: Das Issue enthält nur, was Ihr schreibt, und die hier gezeigten Details.',
    privacy: 'Datenschutz',
    details: 'Was Twinmap Eurem Issue hinzufügt',
    logCopy: 'Bei einem Fehler hilft das Protokoll: Darin hält Twinmap fest, was mit ihm passiert ist (Start, Spiel gefunden, Karte, Verbindung). Kopiert es und fügt es in das Issue ein, oder hängt die Datei aus ihrem Ordner an.',
    log: 'Bei einem Fehler hilft das Protokoll: Darin hält Twinmap fest, was mit ihm passiert ist (Start, Spiel gefunden, Karte, Verbindung). Kopiert es in der App auf Eurem Computer.',
    copyDetails: 'Details kopieren',
    copyLog: 'Protokoll kopieren',
    openLogFolder: 'Protokollordner öffnen',
    copied: 'Kopiert',
    close: 'Schließen',
    letterTop: 'Was passiert ist oder was Ihr Euch wünscht:',
  },
}
