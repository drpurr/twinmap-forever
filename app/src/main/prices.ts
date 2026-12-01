// The prices of the auction house the window asks for (M18-F7): from Umbral Market or forever-ah.com
// (prices-umbral.ts, prices-fah.ts) when it is asked, then about once an hour (when the site has its next snapshot), kept on disk so
// they show without the network. Only one house is asked for, never anything about the player. The
// last 24 snapshots of every item are kept here as they come, for the rows' small charts; a page's
// chart asks the site for its item's week (M18-F9). Files older than KEEP_DAYS are taken away at the start.
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { writeAtomic } from './atomic'
import { join } from 'node:path'
import { historyOf, hoursFrom, KEEP_DAYS, listingFrom, nextPrices, withListing, type History, type HoursFile, type PricesTold } from '../shared/ah'
import { t } from '../shared/i18n'
import type { PriceSource } from './prices-fah'
import { bySite } from './prices-umbral'

const AGAIN_SOON = 15 * 60_000 // the next snapshot is late: asked again this much later
const AFTER_FAILURE = 5 * 60_000

export function startPrices(folder: string, tell: (told: PricesTold) => void, source: PriceSource = bySite(), now = Date.now): { want: (region: unknown, house: unknown) => void; again: () => void; told: () => PricesTold; history: (keys: unknown, days?: unknown) => Promise<Record<string, History>>; stop: () => void } {
  mkdirSync(folder, { recursive: true })
  for (const name of readdirSync(folder))
    try {
      const day = name.match(/-(\d{4}-\d\d-\d\d)\.json$/)?.[1] // a day's file goes by its day, whenever it was fetched
      if (now() - Math.min(statSync(join(folder, name)).mtimeMs, day ? Date.parse(day) : Infinity) > KEEP_DAYS * 86_400_000) rmSync(join(folder, name))
    } catch {
      // gone already
    }
  let told: PricesTold = { region: null, house: null, listing: null, checked: null, error: null }
  let timer: ReturnType<typeof setTimeout> | undefined
  let asking = 0 // which asking is the latest: an answer to an older one is thrown away
  const fileOf = (region: string, house: number): string => join(folder, `${region.toLowerCase()}-${house}.json`)
  const say = (next: Partial<PricesTold>): void => tell((told = { ...told, ...next }))

  // The last 24 snapshots of every item, kept beside the listing: the rows' small charts.
  const hoursFile = (region: string, house: number): string => join(folder, `${region.toLowerCase()}-${house}-hours.json`)
  let hours: { file: string; data: HoursFile | null } | null = null
  function hoursOf(region: string, house: number): HoursFile | null {
    const file = hoursFile(region, house)
    if (hours?.file !== file) {
      let data: HoursFile | null = null
      try {
        data = hoursFrom(JSON.parse(readFileSync(file, 'utf8')))
      } catch {
        // none kept yet
      }
      hours = { file, data }
    }
    return hours.data
  }

  async function ask(region: string, house: number): Promise<void> {
    clearTimeout(timer)
    const mine = ++asking, file = fileOf(region, house)
    let wait = AFTER_FAILURE
    try {
      const listing = await source.listing(region, house, told.listing?.snapshot)
      if (mine !== asking) return
      if (!listing) say({ checked: now(), error: null })
      else {
        const added = withListing(hoursOf(region, house), listing)
        hours = { file: hoursFile(region, house), data: added }
        try {
          writeAtomic(file, JSON.stringify(listing))
          writeAtomic(hours.file, JSON.stringify(added))
        } catch {
          // kept for this run only
        }
        say({ listing, checked: now(), error: null })
      }
      const next = told.listing ? nextPrices(told.listing.snapshot) - now() : AGAIN_SOON
      wait = next > 0 ? next : AGAIN_SOON
    } catch (e) {
      if (mine !== asking) return
      say({ error: e instanceof Error ? e.message : t('auction.errors.unreachable') })
    }
    timer = setTimeout(() => void ask(region, house), wait)
  }

  // A page's chart: its item's week from the site, asked for once a snapshot.
  const charts = new Map<string, Promise<History>>()
  let chartsOf = ''
  async function history(keys: unknown, withDays: unknown): Promise<Record<string, History>> {
    const { region, house, listing } = told
    if (!region || !house || !listing || !Array.isArray(keys)) return {}
    if (chartsOf !== listing.snapshot) (charts.clear(), (chartsOf = listing.snapshot))
    const asked = keys.filter((k): k is string => typeof k === 'string')
    if (withDays && asked.length === 1) {
      const key = asked[0]!, id = `${region}-${house}-${key}-${listing.snapshot}`
      if (!charts.has(id)) {
        const going = source.history(region, house, key, listing.snapshot).then((f) => historyOf(key, withListing(f.hours, listing), f.days, listing.snapshot.slice(0, 10)))
        going.catch(() => charts.delete(id))
        charts.set(id, going)
      }
      try {
        return { [key]: await charts.get(id)! }
      } catch {
        return {} // no network: no chart
      }
    }
    const kept = withListing(hoursOf(region, house), listing)
    return Object.fromEntries(asked.map((k) => [k, historyOf(k, kept, {}, null)]))
  }

  return {
    history,
    want(region, house) {
      if (typeof region !== 'string' || !/^[a-z]{2}$/i.test(region) || !Number.isInteger(house)) return
      if (region === told.region && house === told.house) return
      let listing = null
      try {
        listing = listingFrom(JSON.parse(readFileSync(fileOf(region, house as number), 'utf8')))
      } catch {
        // not kept yet
      }
      say({ region, house: house as number, listing, checked: null, error: null })
      void ask(region, house as number)
    },
    // Try again, now: the window's button when the network was not there.
    again: () => {
      if (told.region && told.house) void ask(told.region, told.house)
    },
    told: () => told,
    stop: () => {
      asking++
      clearTimeout(timer)
    },
  }
}
