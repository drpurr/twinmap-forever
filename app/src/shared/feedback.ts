// Feedback from the player: a bug, an idea, a word. Nothing of it is sent by the app. The player
// opens an issue on GitHub, already filled with what the app knows about itself, and sees every
// word before it leaves.
import { tilesLine, type TilesStatus } from './tiles-status'
import type { SetupStatus } from './setup'
import { t } from './i18n'

export const FEEDBACK = { github: 'https://github.com/drpurr/twinmap-forever/issues/new', privacy: 'https://github.com/drpurr/twinmap-forever/blob/main/docs/PRIVACY.md' } as const
export type FeedbackWay = keyof typeof FEEDBACK

/** A text with the name of the account left out of any folder it names: under Users on Windows and macOS, under home on Linux. */
export const nameless = (text: string): string => text.replace(/([\\/](?:Users|home)[\\/])[^\\/\s']+/gi, '$1...')

const LONGEST = 1500 // characters of details an address may carry: a browser cuts longer ones as it likes

/** What the app knows about itself, for whoever reads the report. Nothing of the player: no folder, no name, no character.
 * In English whatever the language: the developer reads it. */
export function feedbackDetails(setup: SetupStatus, tiles: TilesStatus | null, link: string | null): string {
  const has = (there: boolean): string => (there ? 'installed' : 'not installed') // for the developer
  // A fault's message may name a folder of the player.
  return nameless(
    [
      `Twinmap ${setup.version}`,
      `Twinmap Forever addon: ${setup.addon ?? 'not installed'}`,
      `Game folder: ${setup.gameFolder ? 'found' : 'not found'}`, // for the developer
      `Map: ${tiles ? tilesLine(tiles) : 'unknown'}`,
      `Link: ${link ?? 'unknown'}`,
      `QuestieDB: ${has(setup.questie)}`,
      `Shortest Path: ${has(setup.shortestPath)}`,
    ].join('\n'),
  )
}

/** The address that opens the report, with the details under the room for the player's words, or the privacy page. `details` may come from anywhere: only its text is used, cut short. */
export function feedbackLink(way: unknown, details: unknown): string | null {
  if (way === 'privacy') return FEEDBACK.privacy
  if (way !== 'github') return null
  const body = encodeURIComponent(`${t('settings.feedback.letterTop')}\n\n\n\n---\n${typeof details === 'string' ? details.slice(0, LONGEST) : ''}`)
  return `${FEEDBACK.github}?body=${body}`
}
