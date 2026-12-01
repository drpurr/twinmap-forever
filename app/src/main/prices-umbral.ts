// The prices of a house from Umbral Market (https://umbralmarket.com/forever/developers), made into
// the files the Auction House tab reads (shared/ah.ts): the whole house in one request, once an hour
// as the site asks, every kind of an item with its bonuses. It covers EU and US; KR and TW come from
// forever-ah.com (prices-fah.ts). No key is needed; the site asks for its name beside the prices
// (auction.tools.credit). Nothing about the player is sent: only the house and, for the chart, the item.
import { chartDays, type Listing } from '../shared/ah'
import { t } from '../shared/i18n'
import { historyFiles, ladderOf, startFah, type PriceSource } from './prices-fah'

export const UMBRAL = 'https://umbralmarket.com/api/forever/v1'
export const UMBRAL_REGIONS = ['eu', 'us'] // priceSiteOf in shared/ah.ts says the same
const WAIT = 30_000
const HOUSES_KEPT = 86_400_000
// The site asks for a User-Agent that names the tool.
const AGENT = 'Twinmap (https://github.com/drpurr/twinmap-forever)'

interface Sets {
  sets: { set: string; houses: Record<'alliance' | 'horde' | 'neutral', number> }[]
}
interface Items {
  ts: number
  fields: string[]
  rows: unknown[][]
}

export function startUmbral(get: typeof fetch = fetch, base = UMBRAL, now = Date.now): PriceSource {
  async function json<T>(path: string): Promise<T> {
    let answer: Response
    try {
      answer = await get(`${base}${path}`, { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(WAIT) })
    } catch {
      throw new Error(t('auction.errors.unreachable'))
    }
    if (!answer.ok) throw new Error(t('auction.errors.answered', { status: answer.status }))
    try {
      return (await answer.json()) as T
    } catch {
      throw new Error(t('auction.errors.notPrices'))
    }
  }

  // Which set (realm type) and side a house is, from the site's list, asked for once a day.
  const sets = new Map<string, { at: number; data: Sets }>()
  async function placeOf(region: string, house: number): Promise<{ set: string; faction: string }> {
    const find = (data?: Sets): { set: string; faction: string } | undefined => {
      for (const s of data?.sets ?? []) for (const [faction, id] of Object.entries(s.houses ?? {})) if (id === house) return { set: s.set, faction }
    }
    const kept = sets.get(region)
    if (kept && now() - kept.at < HOUSES_KEPT && find(kept.data)) return find(kept.data)!
    const data = await json<Sets>(`/houses?region=${region}`)
    if (!Array.isArray(data?.sets)) throw new Error(t('auction.errors.notPrices'))
    sets.set(region, { at: now(), data })
    const found = find(data)
    if (!found) throw new Error(t('auction.errors.noHouse'))
    return found
  }

  return {
    async listing(region, house, known) {
      const r = region.toLowerCase(), { set, faction } = await placeOf(r, house)
      const data = await json<Items>(`/items?region=${r}&set=${set}&faction=${faction}`)
      if (!Array.isArray(data?.fields) || !Array.isArray(data.rows) || !Number.isFinite(data.ts)) throw new Error(t('auction.errors.notPrices'))
      const snapshot = new Date(data.ts * 1000).toISOString()
      if (known && snapshot === known) return null
      const at = (name: string): number => data.fields.indexOf(name)
      const [id, bkey, minp, med, qty] = ['id', 'bkey', 'minp', 'med', 'qty'].map(at)
      if ([id, bkey, minp, med, qty].some((i) => i! < 0)) throw new Error(t('auction.errors.notPrices'))
      const items: Listing['items'] = {}
      for (const row of data.rows) {
        const quantity = Number(row[qty!])
        if (!(quantity > 0)) continue
        const key = row[bkey!] ? `${row[id!]}:${row[bkey!]}` : String(row[id!])
        items[key] = ladderOf({ ts: snapshot, min_unit: Number(row[minp!]), median_unit: Number(row[med!]), quantity })
      }
      return { region: r, house, name: '', snapshot, items }
    },
    async history(region, house, key, snapshot) {
      const [item, bonus] = key.split(':')
      const said = await json<{ points?: number[][] }>(`/history/${Number(item)}?region=${region.toLowerCase()}&house=${house}&period=7d${bonus ? `&bkey=${encodeURIComponent(bonus)}` : ''}`)
      // Each point: [unix seconds, lowest, market, median, how many].
      const points = (Array.isArray(said?.points) ? said.points : []).map(([ts, min, , med, quantity]) => ({ ts: new Date(ts! * 1000).toISOString(), min_unit: min!, median_unit: med!, quantity: quantity! }))
      return historyFiles(key, points, chartDays(snapshot))
    },
  }
}

/** Each region from the site that has it. */
export function bySite(umbral: PriceSource = startUmbral(), fah: PriceSource = startFah()): PriceSource {
  const of = (region: string): PriceSource => (UMBRAL_REGIONS.includes(region.toLowerCase()) ? umbral : fah)
  return {
    listing: (region, house, known) => of(region).listing(region, house, known),
    history: (region, house, key, snapshot) => of(region).history(region, house, key, snapshot),
  }
}
