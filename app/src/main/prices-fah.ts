// The prices of a house from forever-ah.com (https://forever-ah.com/api/) for the regions Umbral Market
// does not cover (KR, TW: prices-umbral.ts), made into the files the Auction House tab reads (shared/ah.ts). No key is needed; the site asks for about one request a
// second, so every request waits its turn here, and the chart's requests go before a listing's pages.
// Nothing about the player is sent: only the house and, for the chart, the item.
import { chartDays, type DayFile, type HoursFile, type Listing, type Point } from '../shared/ah'
import { t } from '../shared/i18n'

export const FAH = 'https://forever-ah.com/v1'
const GAP = 1100 // ms between two requests: the site asks for about one a second
const PAGE = 200 // rows of the market one page gives at most
const WAIT = 30_000
const HOUSES_KEPT = 86_400_000 // the list of houses is asked for again after a day
const TRIES = 3 // a request refused (429) or failed by the site (5xx) is sent again after Retry-After, this many times at most

interface HouseRow {
  house_key: number
  region: string
  house_id: number
  name: string
  last_snapshot: string
}
/** One snapshot of an item: copper per unit, and how many were on sale. */
interface Snap {
  ts: string
  min_unit: number
  median_unit: number
  quantity: number
}
interface Market {
  house: HouseRow
  total: number
  rows: { item: { item_id: number }; current: Snap | null }[]
}

/**
 * The lots of an item from the site's figures: the lowest one alone, the rest at the median.
 * shortcut: the site gives figures per item, not each price on sale; ask /items/{id}/auctions when
 * the shopping list needs exact costs. Lowest, typical and available stay exact.
 */
export function ladderOf(s: Snap): [number, number][] {
  if (s.quantity <= 1 || s.min_unit === s.median_unit) return [[s.median_unit, s.quantity]]
  return [
    [s.min_unit, 1],
    [s.median_unit, s.quantity - 1],
  ]
}

const pointOf = (s: Snap): Point => [s.min_unit, s.median_unit, s.quantity]

/** The last 24 snapshots and every day of the chart, for one key, from the site's hourly history. */
export function historyFiles(key: string, points: Snap[], days: string[]): { hours: HoursFile; days: Record<string, DayFile> } {
  const last = points.slice(-24)
  const hours: HoursFile = { hours: last.map((p) => p.ts), keys: { [key]: last.map(pointOf) } }
  const out: Record<string, DayFile> = {}
  for (const day of days) {
    const of = points.filter((p) => p.ts.startsWith(day))
    const file: DayFile = { day, hours: of.map((p) => p.ts), keys: {} }
    if (of.length) {
      const mean = (f: (p: Snap) => number): number => Math.round(of.reduce((n, p) => n + f(p), 0) / of.length)
      file.keys[key] = [Math.min(...of.map((p) => p.min_unit)), mean((p) => p.median_unit), mean((p) => p.quantity), of.length]
    }
    out[day] = file
  }
  return { hours, days: out }
}

export interface PriceSource {
  /** The listing of a house; null when its snapshot is still `known`. */
  listing: (region: string, house: number, known?: string) => Promise<Listing | null>
  /** One key's hours and days for the chart; empty for a kind the site does not have (an item with bonuses). */
  history: (region: string, house: number, key: string, snapshot: string) => Promise<{ hours: HoursFile; days: Record<string, DayFile> }>
}

export function startFah(get: typeof fetch = fetch, base = FAH, gap = GAP, now = Date.now): PriceSource {
  // One request at a time, `gap` apart; an urgent one (the chart) goes before the pages of a listing.
  let free = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const lines: { urgent: boolean; go: () => void }[] = []
  const next = (): void => {
    if (timer || !lines.length) return
    const i = lines.findIndex((l) => l.urgent)
    const [line] = lines.splice(i >= 0 ? i : 0, 1)
    timer = setTimeout(
      () => {
        timer = undefined
        free = now() + gap
        line!.go()
        next()
      },
      Math.max(0, free - now()),
    )
  }
  const turn = (urgent: boolean): Promise<void> => new Promise((go) => (lines.push({ urgent, go }), next()))

  async function json<T>(path: string, urgent = false): Promise<T> {
    for (let tries = 1; ; tries++) {
      await turn(urgent)
      let answer: Response
      try {
        answer = await get(`${base}${path}`, { signal: AbortSignal.timeout(WAIT) })
      } catch {
        throw new Error(t('auction.errors.unreachable'))
      }
      // Too many requests, or the site busy for a moment: the same request again, later.
      if ((answer.status === 429 || answer.status >= 500) && tries < TRIES) {
        const after = Number(answer.headers.get('retry-after') ?? NaN)
        free = Math.max(free, now() + (Number.isFinite(after) && after >= 0 ? after : 5) * 1000)
        continue
      }
      if (!answer.ok) throw new Error(t('auction.errors.answered', { status: answer.status }))
      try {
        return (await answer.json()) as T
      } catch {
        throw new Error(t('auction.errors.notPrices'))
      }
    }
  }

  let houses: { at: number; rows: HouseRow[] } | null = null
  async function keyOf(region: string, house: number, urgent = false): Promise<HouseRow> {
    const find = (): HouseRow | undefined => houses?.rows.find((h) => h.region === region.toLowerCase() && h.house_id === house)
    if (!houses || now() - houses.at > HOUSES_KEPT || !find()) {
      const rows = await json<HouseRow[]>('/houses', urgent)
      if (!Array.isArray(rows)) throw new Error(t('auction.errors.notPrices'))
      houses = { at: now(), rows }
    }
    const found = find()
    if (!found) throw new Error(t('auction.errors.noHouse'))
    return found
  }

  return {
    async listing(region, house, known) {
      const h = await keyOf(region, house)
      // The pages of one snapshot: a page of a newer one starts them again, once.
      for (let tries = 0; tries < 2; tries++) {
        const first = await json<Market>(`/houses/${h.house_key}/market?limit=${PAGE}&offset=0`)
        if (!first?.house || !Array.isArray(first.rows)) throw new Error(t('auction.errors.notPrices'))
        const snapshot = first.house.last_snapshot
        if (known && snapshot === known) return null
        const rows = [...first.rows]
        let same = true
        for (let offset = PAGE; offset < first.total && same; offset += PAGE) {
          const page = await json<Market>(`/houses/${h.house_key}/market?limit=${PAGE}&offset=${offset}`)
          same = page?.house?.last_snapshot === snapshot && Array.isArray(page.rows)
          if (same) rows.push(...page.rows)
        }
        if (!same) continue
        const items: Listing['items'] = {}
        for (const r of rows) if (r.current && r.current.quantity > 0) items[String(r.item.item_id)] = ladderOf(r.current)
        return { region: region.toLowerCase(), house, name: h.name, snapshot, items }
      }
      throw new Error(t('auction.errors.notPrices'))
    },
    async history(region, house, key, snapshot) {
      const days = chartDays(snapshot)
      if (key.includes(':')) return historyFiles(key, [], days) // the site has items, not their kinds with bonuses
      const h = await keyOf(region, house, true)
      const said = await json<{ points?: Snap[] }>(`/houses/${h.house_key}/items/${Number(key)}/history?resolution=hour&from=${days[0]}T00:00:00Z`, true)
      return historyFiles(key, Array.isArray(said?.points) ? said.points : [], days)
    },
  }
}
