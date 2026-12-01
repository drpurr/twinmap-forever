import { existsSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import type { PricesTold } from '../shared/ah'
import { startPrices } from './prices'
import { historyFiles, ladderOf, startFah, type PriceSource } from './prices-fah'
import { bySite, startUmbral } from './prices-umbral'

// A server on this computer plays forever-ah.com: nothing in these tests leaves it.
const HOUSES = [
  { house_key: 33, region: 'eu', house_id: 0, name: 'All Auction Houses', last_snapshot: '' },
  { house_key: 19, region: 'eu', house_id: 111, name: 'Alliance Auction House', last_snapshot: '' },
]
const snap = (ts: string, min: number, median: number, quantity: number): { ts: string; min_unit: number; median_unit: number; quantity: number } => ({ ts, min_unit: min, median_unit: median, quantity })

async function fakeFah(answer: (url: URL, res: ServerResponse, req: IncomingMessage) => unknown): Promise<{ base: string; asked: string[]; close: () => void }> {
  const asked: string[] = []
  const server = createServer((req, res) => {
    const url = new URL(req.url!, 'http://x')
    asked.push(url.pathname + url.search)
    const body = answer(url, res, req)
    if (body === undefined) return
    if (body === null) return void res.writeHead(404).end('{"error":"not found"}')
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(body))
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  return { base: `http://127.0.0.1:${(server.address() as { port: number }).port}`, asked, close: () => server.close() }
}
const until = async (ok: () => boolean): Promise<void> => {
  for (let i = 0; !ok(); i++) {
    if (i > 200) throw new Error('never')
    await new Promise((r) => setTimeout(r, 10))
  }
}

test("an item's lots from the site's figures keep its lowest, its typical price and how many", () => {
  expect(ladderOf(snap('', 20, 39, 100))).toEqual([[20, 1], [39, 99]])
  expect(ladderOf(snap('', 39, 39, 5))).toEqual([[39, 5]])
  expect(ladderOf(snap('', 20, 20, 1))).toEqual([[20, 1]])
})

test("the chart's hours and days from the site's hourly history", () => {
  const points = [snap('2026-11-20T10:00:00Z', 9, 10, 20), snap('2026-11-20T11:00:00Z', 11, 12, 30), snap('2026-11-21T10:00:00Z', 8, 9, 10)]
  const { hours, days } = historyFiles('2589', points, ['2026-11-20', '2026-11-21', '2026-11-22'])
  expect(hours).toEqual({ hours: points.map((p) => p.ts), keys: { '2589': [[9, 10, 20], [11, 12, 30], [8, 9, 10]] } })
  expect(days['2026-11-20']!.keys['2589']).toEqual([9, 11, 25, 2])
  expect(days['2026-11-22']).toEqual({ day: '2026-11-22', hours: [], keys: {} })
})

test('a listing is every page of one snapshot; a page of a newer one starts them again; a refusal waits for Retry-After', async () => {
  let snapshot = '2026-11-21T18:23:00Z', turned = false, refused = false
  const fah = await fakeFah((url, res) => {
    if (url.pathname === '/houses') return HOUSES
    if (url.pathname !== '/houses/19/market') return null
    const offset = Number(url.searchParams.get('offset'))
    if (offset === 200 && !refused) return void ((refused = true), res.writeHead(429, { 'retry-after': '0' }).end())
    // The site takes a new snapshot between the first page and the second, once.
    if (offset === 200 && !turned) (turned = true), (snapshot = '2026-11-21T19:23:00Z')
    const rows = offset === 0 ? [{ item: { item_id: 2589 }, current: snap(snapshot, 20, 39, 100) }] : [{ item: { item_id: 2592 }, current: snap(snapshot, 50, 50, 3) }, { item: { item_id: 1 }, current: null }]
    return { house: { ...HOUSES[1], last_snapshot: snapshot }, total: 201, rows }
  })
  try {
    const source = startFah(fetch, fah.base, 0)
    const listing = await source.listing('EU', 111)
    expect(listing).toEqual({ region: 'eu', house: 111, name: 'Alliance Auction House', snapshot: '2026-11-21T19:23:00Z', items: { '2589': [[20, 1], [39, 99]], '2592': [[50, 3]] } })
    expect(await source.listing('EU', 111, '2026-11-21T19:23:00Z'), 'unchanged: one page asked, nothing made').toBeNull()
    await expect(source.listing('EU', 999)).rejects.toThrow('This house has no prices.')
  } finally {
    fah.close()
  }
})

test('the prices of a house stay on disk for when the network is gone, and its hours grow with each snapshot', async () => {
  let up = true, snapshot = new Date().toISOString()
  const fah = await fakeFah((url, res, req) => {
    if (!up) return void req.socket.destroy()
    if (url.pathname === '/houses') return HOUSES
    if (url.pathname === '/houses/19/market') return { house: { ...HOUSES[1], last_snapshot: snapshot }, total: 1, rows: [{ item: { item_id: 2589 }, current: snap(snapshot, 12, 12, 40) }] }
    return null
  })
  const folder = mkdtempSync(join(tmpdir(), 'twinmap-prices-'))
  // A file from more than KEEP_DAYS ago is taken away at the start.
  writeFileSync(join(folder, 'eu-110.json'), '{}')
  utimesSync(join(folder, 'eu-110.json'), new Date(Date.now() - 31 * 86_400_000), new Date(Date.now() - 31 * 86_400_000))
  let told: PricesTold | null = null
  try {
    const prices = startPrices(folder, (t) => (told = t), startFah(fetch, fah.base, 0))
    expect(existsSync(join(folder, 'eu-110.json'))).toBe(false)
    prices.want('EU', 111)
    await until(() => !!told?.listing)
    const first = told!.listing!
    expect(first.items).toEqual({ '2589': [[12, 40]] })
    expect(JSON.parse(readFileSync(join(folder, 'eu-111.json'), 'utf8'))).toEqual(first)
    prices.stop()

    // The next start: what is on disk at once; a new snapshot adds an hour to the rows' charts.
    told = null
    snapshot = new Date(Date.now() + 3_600_000).toISOString()
    const again = startPrices(folder, (t) => (told = t), startFah(fetch, fah.base, 0))
    again.want('EU', 111)
    expect(told!.listing).toEqual(first)
    await until(() => told!.listing?.snapshot === snapshot)
    expect((await again.history(['2589'], false))['2589']!.hours.map((h) => h.at)).toEqual([first.snapshot, snapshot])
    // Without the network: the prices kept, and what went wrong.
    up = false
    again.again()
    await until(() => told!.error !== null)
    expect(told!.error).toBe('Twinmap could not reach the price site.')
    expect(told!.listing?.snapshot).toBe(snapshot)
    // A house the site does not have.
    up = true
    again.want('EU', 112)
    await until(() => told!.error !== null)
    expect([told!.house, told!.listing, told!.error]).toEqual([112, null, 'This house has no prices.'])
    again.stop()
  } finally {
    fah.close()
  }
})

test("a page's chart asks the site for its item's week once a snapshot; a kind with bonuses asks nothing", async () => {
  const snapshot = '2026-11-21T18:23:00Z'
  const fah = await fakeFah((url) => {
    if (url.pathname === '/houses') return HOUSES
    if (url.pathname === '/houses/19/market') return { house: { ...HOUSES[1], last_snapshot: snapshot }, total: 1, rows: [{ item: { item_id: 2589 }, current: snap(snapshot, 12, 12, 40) }] }
    if (url.pathname === '/houses/19/items/2589/history') return { points: [snap('2026-11-20T12:00:00Z', 9, 10, 20), snap(snapshot, 12, 12, 40)] }
    return null
  })
  let told: PricesTold | null = null
  try {
    const prices = startPrices(mkdtempSync(join(tmpdir(), 'twinmap-chart-')), (t) => (told = t), startFah(fetch, fah.base, 0), () => Date.parse('2026-11-21T19:00:00Z'))
    prices.want('EU', 111)
    await until(() => !!told?.listing)
    const chart = await prices.history(['2589'], true)
    expect(chart['2589']!.days).toEqual([{ day: '2026-11-20', p: [9, 10, 20, 1] }, { day: '2026-11-21', p: [12, 12, 40, 1] }])
    expect(fah.asked.filter((u) => u.includes('/history'))).toEqual(['/houses/19/items/2589/history?resolution=hour&from=2026-11-15T00:00:00Z'])
    expect(await prices.history(['2589'], true)).toEqual(chart)
    expect(await prices.history(['6567:12718'], true)).toEqual({ '6567:12718': { hours: [], days: [] } })
    expect(fah.asked.filter((u) => u.includes('/history'))).toHaveLength(1)
    prices.stop()
  } finally {
    fah.close()
  }
})

test('Umbral Market gives a whole house in one request, every kind with its bonuses, and its week for the chart', async () => {
  const ts = Date.parse('2026-11-21T18:00:00Z') / 1000
  const fah = await fakeFah((url, _res, req) => {
    if (url.pathname === '/houses') return { sets: [{ set: 'B', houses: { alliance: 111, horde: 114, neutral: 117 } }] }
    if (url.pathname === '/items') {
      expect(req.headers['user-agent']).toMatch(/Twinmap/)
      const fields = ['id', 'bkey', 'sfx', 'name', 'minp', 'mkt', 'med', 'qty']
      return { ts, fields, rows: [[2589, '', '', 'Linen Cloth', 21, 25, 35, 11350], [727, '12718', 'of the Eagle', 'Notched Shortsword', 900, 900, 900, 1], [728, '', '', 'Gone', 5, 5, 5, 0]] }
    }
    if (url.pathname === '/history/2589') return { points: [[Date.parse('2026-11-20T12:00:00Z') / 1000, 9, 10, 11, 20], [ts, 21, 25, 35, 11350]] }
    return null
  })
  try {
    const source = startUmbral(fetch, fah.base)
    const listing = (await source.listing('US', 114))!
    expect(listing).toEqual({ region: 'us', house: 114, name: '', snapshot: '2026-11-21T18:00:00.000Z', items: { '2589': [[21, 1], [35, 11349]], '727:12718': [[900, 1]] } })
    expect(fah.asked).toContain('/items?region=us&set=B&faction=horde')
    expect(await source.listing('US', 114, listing.snapshot)).toBeNull()
    await expect(source.listing('US', 999)).rejects.toThrow('This house has no prices.')
    const { days } = await source.history('us', 114, '2589', listing.snapshot)
    expect(days['2026-11-20']!.keys['2589']).toEqual([9, 11, 20, 1])
    expect(fah.asked).toContain('/history/2589?region=us&house=114&period=7d')
  } finally {
    fah.close()
  }
})

test('EU and US come from Umbral Market, the other regions from forever-ah.com', async () => {
  const asked: string[] = []
  const fake = (name: string): PriceSource => ({ listing: async (region) => (asked.push(`${name} ${region}`), null), history: async () => ({ hours: { hours: [], keys: {} }, days: {} }) })
  const source = bySite(fake('umbral'), fake('fah'))
  for (const region of ['EU', 'us', 'KR', 'tw']) await source.listing(region, 111)
  expect(asked).toEqual(['umbral EU', 'umbral us', 'fah KR', 'fah tw'])
})
