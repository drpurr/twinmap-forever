// Das Deutsch von Twinmap: the notes on every key are in en/, the rules and the glossary in the design notes (l10n.md).
import app from './app'
import map from './map'
import items from './items'
import auction from './auction'
import settings from './settings'

export default {
  common: {
    close: 'Schließen',
  },
  units: {
    yards: '{n} m',
    metres: '{n} m',
  },
  news: {
    title: 'Neu in Twinmap',
    updatedFrom: 'Aktualisiert von {version}.',
    again: 'Wieder anzeigen: {settings}, {button}.',
    button: 'Neuigkeiten',
    changed: 'Geändert',
    fixed: 'Behoben',
    done: 'Verstanden',
    goTo: '{name} öffnen',
  },

  language: {
    step: 'Sprache',
    title: 'Wählt Eure Sprache',
    intro: 'Die Sprache von Twinmap. Namen aus dem Spiel (Zonen, NSC, Gegenstände) bleiben in der Sprache Eures Spiels.',
    game: 'die Sprache Eures Spiels',
    later: 'Ihr könnt sie jederzeit in den Optionen ändern.',
    newTitle: 'Twinmap spricht jetzt Eure Sprache',
    newIntro: 'Wählt die Sprache von Twinmap. Ohne Auswahl bleibt es Englisch.',
    done: 'Fertig',
    label: 'Sprache von Twinmap',
    hint: 'Ändert sich sofort. Namen aus dem Spiel bleiben in der Sprache des Spiels.',
  },
  app,
  map,
  items,
  auction,
  settings,
}
