<script lang="ts">
  // The main screen: the top row with the state of the link, the map in its frame, and the Now panel.
  import { travellingOf } from '../../shared/hearth'
  import { experience, keptSections, linkStatus, type LinkSnapshot } from '../../shared/link'
  import { minutesFrom } from '../../shared/light'
  import { groupFrom } from '../../shared/group'
  import { deathFrom, type Place as DeathPlace } from '../../shared/death'
  import { feedbackDetails } from '../../shared/feedback'
  import { tilesHelp, tilesLine, type TilesStatus } from '../../shared/tiles-status'
  import { onMount, tick, untrack } from 'svelte'
  import { fade, fly } from 'svelte/transition'
  import type { LogQuest, QuestPin } from '../../shared/quests'
  import type { FixedPin } from '../../shared/services'
  import { addStop, advance, followed, gameRouteFrom, moveStop, noRoute, removeStop, routeFrom, type Route } from '../../shared/route'
  import { kept } from './kept.svelte'
  import { inApp } from './web'
  import { followFrom, goneFrom, inboxFrom, setFrom } from '../../shared/send'
  import { journeyFrom, type Journey } from '../../shared/journey'
  import Now from './Now.svelte'
  import GuidePanel from './Guide.svelte'
  import { guideFrom, guideMarks, waypointFrom } from '../../shared/guide'
  import Search from './Search.svelte'
  import { WIDGETS } from '../../shared/layouts'
  import type { SetupStatus } from '../../shared/setup'
  import Feedback from './Feedback.svelte'
  import LangAsk from './LangAsk.svelte'
  import WhatsNew from './WhatsNew.svelte'
  import { newsFor, type Go } from '../../shared/news'
  import FirstRun from './FirstRun.svelte'
  import Glyph from './Glyph.svelte'
  import { add as addWidget, cockpit, current as currentLayout, edit, game, hide as hideWidget, titleOf, reach, section, show as showLayout, start as startLayouts, stashIn, type View } from './cockpit.svelte'
  import { CHARACTER } from '../../shared/workspaces'
  import { lineOf, type Station } from '../../shared/timeline'
  import Cockpit from './Cockpit.svelte'
  import LayoutMenu from './LayoutMenu.svelte'
  import Logo from './Logo.svelte'
  import Map from './Map.svelte'
  import { drop, gone, opened, screen } from './motion'
  import Settings from './Settings.svelte'
  import Picker from './Picker.svelte'
  import Items from './Items.svelte'
  import Professions from './Professions.svelte'
  import Spellbook from './Spellbook.svelte'
  import Talents from './Talents.svelte'
  import Auction from './Auction.svelte'
  import { homeOf, houseFrom, houseNumber, houseOf, type Alert, type Home, type House, type PricesTold } from '../../shared/ah'
  import ItemPopup from './ItemPopup.svelte'
  import SpellPopup from './SpellPopup.svelte'
  import NpcPanel from './NpcPanel.svelte'
  import ShoppingList from './ShoppingList.svelte'
  import { addTo, shoppingFrom } from '../../shared/shopping'
  import { firstName, knownOf, shownOf } from '../../shared/characters'
  import type { PortraitsTold } from '../../shared/portrait'
  import type { Sheets } from '../../shared/sheet'
  import { around, langNow, num, t } from '../../shared/i18n'

  // Raw, as tiles and setup: replaced whole, never changed in place. A section that did not arrive again stays the object
  // it was (keptSections), so what is worked out from it does not change at every snapshot.
  let link = $state.raw<LinkSnapshot | null>(null)
  let now = $state(Date.now())
  // Hidden (minimized, or covered by the game: Chromium says so), the window keeps only the last snapshot and takes it when
  // it shows again: nobody sees a map drawn meanwhile. It still says it took each, so main sends at the same pace.
  let held: LinkSnapshot | null = null
  const take = (snapshot: LinkSnapshot): void => {
    link = keptSections(link, snapshot)
    now = Date.now()
  }
  // A listener must give nothing back: what it returns is copied across to the preload script, and a state object cannot be.
  window.twinmap.onLink((snapshot) => {
    held = document.visibilityState === 'hidden' ? snapshot : null
    if (!held) take(snapshot)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' || !held) return
    take(held)
    held = null
  })
  // The pins of the quests Questie shows: they come when they change, not with every reading.
  let quests = $state.raw<QuestPin[]>([])
  // Services, ore and herbs: they come once.
  let fixed = $state.raw<FixedPin[]>([])
  // The map on show: the panel sends it to the place of a row.
  let mapView = $state<Map>()
  let looking = $state<{ zone: string; where: string } | null>(null) // what the map shows while moved away from the character
  // How wide the name of the zone is over the map: the buttons in the other corner make room for it (Map.svelte, .line).
  let readoutWidth = $state(0)
  // The quests of the log, with a pin or without.
  let log = $state.raw<LogQuest[]>([])
  window.twinmap.onQuests((status) => {
    quests = status.pins
    if (status.log) log = status.log
    if (status.fixed) fixed = status.fixed
  })
  // The route: kept by the app, from one run to the next and for every screen that shows it.
  const keptRoute = kept('route', routeFrom)
  const route = $derived(keptRoute.value)
  const setRoute = (to: Route): void => {
    keptRoute.value = to
  }
  // The shopping lists (M10-F4), kept the same way: a + puts a recipe or an item on the list of the character picked.
  const keptShopping = kept('shopping', shoppingFrom)
  const addToList = (item: number, spell?: number): void => {
    if (shown) keptShopping.value = addTo(keptShopping.value, shown.key, item, spell)
  }
  // The vendors of the list whose pins the map shows whatever its filters (M10-F19): turned on, the map comes in view.
  let shopVendors = $state.raw<number[]>([])
  const showVendors = (npcs: number[]): void => {
    if (npcs.length && !shopVendors.length) reach('map')
    shopVendors = npcs
  }
  // Tiles and setup come with every snapshot: taken only when they say something else.
  let tiles = $state.raw<TilesStatus | null>(null)
  window.twinmap.onTiles((status) => {
    if (JSON.stringify(status) !== JSON.stringify(tiles)) tiles = status
  })

  // The first run shows by itself until its steps were all done once; then the app opens on the map.
  let setup = $state.raw<SetupStatus | null>(null)
  // A page loaded again in another language opens where the player chose it: the first run or Settings.
  const keptView = sessionStorage.getItem('view')
  sessionStorage.removeItem('view')
  let onSetup = $state<boolean | null>(keptView === 'setup' ? true : null)
  // Settings lie over the map, which stays as it was underneath.
  let onSettings = $state(keptView === 'settings')
  // Feedback is a small window over whatever is on show.
  let onFeedback = $state(false)
  let langClosed = $state(false) // the same for the language asked after the update
  let newsClosed = $state(false) // the same for What's new
  let newsAll = $state(false) // What's new opened from Settings, with every version
  // The news as the app starts after an update: the versions since the one the player last saw them at (main/setup.ts, newsSinceOf).
  const news = $derived(setup && setup.newsSince != null ? newsFor(langNow(), setup.newsSince, setup.version) : [])
  // Where the link at the end of an entry leads: a tab, Settings, or the Layers menu of the map.
  const go = (to: Go): void => {
    if (to === 'settings') return void (onSettings = true)
    onSettings = false
    reach(to === 'items' ? 'character' : to === 'ah' ? 'search' : 'map')
    if (to === 'layers') void tick().then(() => mapView?.openLayers())
  }
  window.twinmap.onSetup((told) => {
    // Another language chosen (here or on the computer): the page loads again, every text in it.
    if (told.lang && told.lang !== langNow()) {
      sessionStorage.setItem('view', onSetup ? 'setup' : onSettings ? 'settings' : '')
      location.reload()
      return
    }
    if (JSON.stringify(told) !== JSON.stringify(setup)) setup = told
    // On a phone there are no steps to go through, only the wait for them to be done on the computer: it ends by itself.
    if (inApp) onSetup ??= !told.done
    else onSetup = !told.done
  })

  // The opening screen: the mark on the ground of the app, until the first screen is known and drawn
  // under it, and for long enough to see the mark and read the name. Meanwhile the map lays its
  // first tiles, so it is never seen coming in.
  const SETTLE = 1500 // ms
  let opening = $state(true)
  // The window is see-through until the mark is on it, in its own letters and drawn: then it is told to show.
  let seen = $state(false)
  onMount(() => {
    const frame = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => done()))
    void document.fonts.load('40px Marcellus').catch(() => {}).then(frame).then(frame).then(() => {
      window.twinmap.drawn()
      seen = true
    })
  })
  // Told afresh many times a second: only the change from unknown to known may start the wait.
  const known = $derived(seen && !!setup && !!tiles && tiles.state !== 'looking')
  $effect(() => {
    if (!opening || !known) return
    const timer = setTimeout(() => (opening = false), SETTLE)
    return () => clearTimeout(timer)
  })

  const status = $derived(link ? linkStatus(link, now) : null)
  // Paused (the button on the state of the link): the map stays where the character was when it was pressed.
  const paused = $derived(status?.kind === 'paused')
  const setPause = (on: boolean): void => void window.twinmap.setPause(on)
  // The position is shown only while it is coming: an arrow left where the character was an hour ago would lie.
  // Paused, it is the place of the moment the player chose to stop at, and the map says so.
  const live = $derived(status?.kind === 'connected' || status?.kind === 'combat' || paused)
  const pos = $derived(live ? link?.state.sections.pos : undefined)
  // Level and experience stay as last seen.
  const char = $derived(link?.state.sections.char)
  // The way back to the game, as the addon tells it; nothing while the strip is not coming.
  const inbox = $derived(live ? inboxFrom(link?.state.sections.inbox) : null)
  // Where the game is on the route it has: the app's route follows it, and a skip here is told to it.
  const gameRoute = $derived(live ? gameRouteFrom(link?.state.sections.route) : null)
  $effect(() => {
    setRoute(followed(route, gameRoute))
  })
  function skip(): void {
    setRoute(advance(route))
    if (route.sent && route.t) void window.twinmap.sendStep({ t: route.t, at: route.next + 1 })
  }
  function clear(): void {
    if (route.sent) void window.twinmap.sendRoute(false)
    setRoute(noRoute())
  }
  // The journey Shortest Path guides in the game.
  const journey = $derived(live ? journeyFrom(link?.state.sections.journey) : null)
  // The guide the player follows in another addon (M14), whole, with the step it is on; and its places for the map.
  const guide = $derived(live ? guideFrom(link?.state.sections.guide, link?.state.sections.guidelive, link?.state.sections.guides) : undefined)
  const guidePlaces = $derived(guideMarks(guide))
  // The Guide panel is there only with a guide addon in the game: its folder among the AddOns (the game closed too), or
  // the addon of Twinmap telling one. Not known yet (setup not told), nothing is taken away.
  const guideOffered = $derived(!!setup?.guides?.length || guide !== undefined)
  // Where an arrow points with no guide behind it (M14-F6): TomTom's arrow or the game's map pin, only on the map, as a
  // guide's target with no steps. A guide read with a target of its own wins, also when it sends that target to TomTom.
  const waypoint = $derived(live ? waypointFrom(link?.state.sections.waypoint) : null)
  const guideTarget = $derived((guide?.kind === 'guide' || guide?.kind === 'private') && guide.target ? { ...guide.target, source: guide.source } : waypoint && { ...waypoint, source: waypoint.source ?? '', ...(!waypoint.source && { label: t('app.guide.mapPin') }) })
  // Shortest Path is in the game: its API answers, and the addon tells its journey, or that there is none, at least
  // every 30 seconds (Strip.lua, REFRESH). Without it the map plans the journey itself (M24-F5): planned, told in Now.
  const shortestPath = $derived(live && now - (link?.state.updatedAt.journey ?? 0) < 65_000)
  let planned = $state.raw<Journey | null>(null)
  // The companions of the group, where the game tells: gone with the strip, and with a group no longer told of.
  const group = $derived(live ? groupFrom(link?.state.sections.group, now - (link?.state.updatedAt.group ?? 0)) : [])
  const death = $derived(live ? deathFrom(link?.state.sections.dead, now - (link?.state.updatedAt.dead ?? 0)) : null)
  let back = $state.raw<(DeathPlace & { name: string; door: boolean }) | null>(null) // where the ghost walks to, as the map places it
  const xp = $derived(char ? experience(char) : null)
  // The characters the app keeps a sheet of, and the one shown. Picking another changes what the app
  // keeps of a character (bags, bank, spells), never the map, which is the one in game. A character
  // coming into the game is shown again.
  let sheets = $state.raw<Sheets>({})
  window.twinmap.onSheets((all) => {
    sheets = all
  })
  // What the character's sheet says of its flights and its hearthstone (shared/hearth.ts): for the map's flight masters and inn.
  const travelling = $derived(travellingOf(char?.name ? sheets[char.name]?.pieces : undefined))
  // The pictures of the characters, and whose is awaited (Retake).
  let portraits = $state.raw<PortraitsTold>({ taken: {}, retake: null })
  window.twinmap.onPortraits((told) => {
    portraits = told
  })
  const inGame = $derived(live ? (char?.name ?? null) : null)
  let picked = $state<string | null>(null)
  let lastInGame: string | null = null
  $effect(() => {
    if (inGame && inGame !== lastInGame) picked = null
    if (inGame) lastInGame = inGame
  })
  const characters = $derived(knownOf(sheets, inGame))
  // The auction house (M18-F7): the one of the character in game, kept for when the game is closed,
  // unless the player chose another; its prices are asked for at once, wherever the window is.
  const stored = (key: string): House | null => {
    try {
      return houseFrom(JSON.parse(localStorage.getItem(key) ?? 'null'))
    } catch {
      return null
    }
  }
  let seenHouse = $state(stored('ahSeen'))
  let chosenHouse = $state(stored('ahChosen'))
  const liveHouse = $derived(live ? houseOf(char) : null)
  $effect(() => {
    if (!liveHouse || JSON.stringify(liveHouse) === JSON.stringify(seenHouse)) return
    seenHouse = liveHouse
    localStorage.setItem('ahSeen', JSON.stringify(liveHouse))
  })
  const house = $derived(chosenHouse ?? seenHouse)
  $effect(() => {
    if (house) void window.twinmap.ahHouse(house.region, houseNumber(house))
  })
  function chooseHouse(h: House | null): void {
    chosenHouse = h
    if (h) localStorage.setItem('ahChosen', JSON.stringify(h))
    else localStorage.removeItem('ahChosen')
  }
  let prices = $state.raw<PricesTold | null>(null)
  window.twinmap.onPrices((told) => {
    prices = told
  })
  // Alerts on prices (M18-F10), every character's: the met ones show in Now under Attention too, and a click there opens them.
  let alerts = $state.raw<Alert[]>([])
  window.twinmap.onAlerts((all) => {
    alerts = all
  })
  let showAlerts = $state(0)
  // The prices of the house on show only: a house changed a moment ago has none until they come.
  const listing = $derived(house && prices?.house === houseNumber(house) && prices.region === house.region ? prices.listing : null)
  // Each character's own house, as the game told it while it was played: whose items count at the house on show (M18-F8).
  let homes = $state.raw<Record<string, Home>>({})
  try {
    homes = JSON.parse(localStorage.getItem('ahHomes') ?? '{}') as Record<string, Home>
  } catch {
    // none kept
  }
  $effect(() => {
    const name = live ? char?.name : undefined, home = homeOf(char)
    if (!name || !home || JSON.stringify(homes[name]) === JSON.stringify(home)) return
    homes = { ...homes, [name]: home }
    localStorage.setItem('ahHomes', JSON.stringify(homes))
  })
  // The vendor or trainer whose label is open on the map: its panel tops the side panel until closed.
  let npc = $state.raw<FixedPin | null>(null)
  const shown = $derived(shownOf(characters, picked))
  const mapReady = $derived(tiles?.state === 'ready')
  const insideReady = $derived(tiles?.state === 'ready' && !!tiles.interiors && !tiles.interiors.problem)
  let wrong = $state('') // what was wrong with the folder the player picked
  // A small screen (a phone, either way up): the widgets are a list in a sheet over the foot of the map.
  const SMALL = '(max-width: 760px), (max-height: 500px)'
  let small = $state(matchMedia(SMALL).matches)
  matchMedia(SMALL).addEventListener('change', (e) => (small = e.matches))
  // The cockpit (cockpit.svelte.ts): the layouts the window kept, once setup is known; the stash of the sections.
  let stashBox = $state<HTMLElement>()
  const setupKnown = $derived(setup !== null)
  $effect(() => {
    if (setupKnown) untrack(() => startLayouts(setup?.layouts))
  })
  $effect(() => {
    if (stashBox) stashIn(stashBox)
  })
  // What the game tells: in an instance the app may switch layout by itself; in a fight the widgets fade.
  $effect(() => {
    const inside = pos?.inst !== undefined, fight = !!pos?.combat
    untrack(() => game(inside, fight))
  })
  // Ctrl and E: Edit layout. Ctrl with 1 to 9: the layouts by their place in the menu.
  function layoutKey(e: KeyboardEvent): void {
    // / (not while typing) and Ctrl+K: into the search, over the map.
    const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName))
    if (onSetup === false && searchBox && ((e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) || (e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey && !typing))) {
      e.preventDefault()
      onSettings = false
      cockpit.view = 'map'
      return searchBox.focus()
    }
    if (!e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || onSetup !== false) return
    if (e.key === 'e' || e.key === 'E') {
      e.preventDefault()
      onSettings = false
      edit(!cockpit.editing)
      return
    }
    const n = Number(e.key), l = cockpit.layouts?.layouts[n - 1]
    if (!Number.isInteger(n) || !l) return
    e.preventDefault()
    onSettings = false
    showLayout(l.id)
  }
  // The search's commands (P3): the app's, then the map's. Made when typed, so each says what it would do now.
  let searchBox = $state<Search>()
  function commands(): { title: string; run: () => void }[] {
    const shown = currentLayout()
    const away = (run: () => void) => (): void => ((onSettings = false), run())
    return [
      { title: t('app.layout.editKey'), run: away(() => edit(true)) },
      ...(cockpit.layouts?.layouts ?? []).map((l) => ({ title: t('map.search.commands.layout', { name: l.name }), run: away(() => showLayout(l.id)) })),
      ...WIDGETS.map((id) =>
        shown?.widgets[id] ? { title: t('map.search.commands.hideWidget', { name: titleOf(id) }), run: () => hideWidget(id) } : { title: t('map.search.commands.addWidget', { name: titleOf(id) }), run: away(() => ((cockpit.view = 'map'), addWidget(id))) },
      ),
      ...VIEWS.map((v) => ({ title: t('map.search.commands.open', { name: v.name() }), run: away(() => (edit(false), (cockpit.view = v.id))) })),
      { title: t('app.top.settings'), run: () => (onSettings = true) },
      ...(status ? [{ title: paused ? t('app.top.resume') : t('app.top.pause'), run: () => setPause(!paused) }] : []),
      ...(mapView?.commands() ?? []),
    ]
  }
  // The tabs at the top: the map with its widgets, Character, the Auction House.
  const VIEWS: { id: View; glyph: 'pin' | 'bag' | 'coins'; name: () => string }[] = [
    { id: 'map', glyph: 'pin', name: () => t('app.top.map') },
    { id: 'character', glyph: 'bag', name: () => t('app.top.character') },
    { id: 'ah', glyph: 'coins', name: () => t('app.top.auctionHouse') },
  ]
  // The floors of the dungeon on the map (Map.svelte), for the Floor widget.
  let floors = $state({ levels: 0, upTo: 0, open: false })
  // The timeline: the dungeon's bosses, the guide's steps or the route's stops (shared/timeline.ts).
  const line = $derived(lineOf(pos?.inst?.id, live ? link?.state.sections.kills : undefined, guide, route, { killed: t('app.layout.killed'), next: t('app.layout.nextBoss') }))
  function station(s: Station): void {
    if (s.go?.kind === 'floor') mapView?.showFloor(s.go.level)
    else if (s.go?.kind === 'place') mapView?.goToPlace(s.go.at, s.name)
    else if (s.go?.kind === 'stop') mapView?.goTo({ continent: s.go.stop.continent, at: s.go.stop.at, title: s.go.stop.name })
  }
  async function choose(): Promise<void> {
    wrong = (await window.twinmap.chooseGameFolder()) ?? ''
  }
  // Ctrl and the wheel make the whole window bigger or smaller, a step for each turn of a wheel. A touchpad's many
  // small moves add up to one. On the map the wheel stays the map's: it never comes here, or comes taken.
  let turned = 0
  function wheel(e: WheelEvent): void {
    if (!inApp || !e.ctrlKey || e.defaultPrevented) return
    turned += e.deltaY
    if (Math.abs(turned) < 50) return
    void window.twinmap.zoomBy(turned < 0 ? 1 : -1)
    turned = 0
  }
</script>

<svelte:window onwheel={wheel} onkeydown={layoutKey} />

{#if opening}
  <div class="opening" out:fade={opened}><Logo size={96} stacked /></div>
{/if}

<!-- The top row is the window's title bar too: it drags the window, a double click maximizes it. -->
<header class="top" class:editing={cockpit.editing}>
  {#if onSetup === false}
    <Picker known={characters} {shown} {now} onpick={(key) => (picked = key)} onforget={(key) => void window.twinmap.forgetSheet(key)} />
  {/if}
  {#if !onSetup}
    <nav aria-label={t('app.top.sections')}>
      {#each VIEWS as v (v.id)}
        <button class="tab" title={v.name()} aria-label={v.name()} aria-current={cockpit.view === v.id ? 'page' : undefined} onclick={() => ((onSettings = false), edit(false), (cockpit.view = cockpit.view === v.id ? 'map' : v.id))}
          ><Glyph name={v.glyph} size={18} />{#if v.id === 'ah'}<span class="word long">{t('app.top.auctionHouse')}</span><span class="word short">{t('app.top.auctionHouseShort')}</span>{:else}<span class="word">{v.name()}</span>{/if}</button
        >
      {/each}
    </nav>
    {#if onSetup === false && cockpit.view === 'map' && !small}
      {@const editName = t('app.layout.edit', { ctrl: t('settings.keys.ctrl') })}
      <LayoutMenu />
      <button class="edit" title={editName} aria-label={editName} aria-pressed={cockpit.editing} onclick={() => ((onSettings = false), edit(!cockpit.editing))}><Glyph name="layout" size={18} /><span class="word">{t('app.layout.editKey')}</span></button>
    {/if}
  {/if}
  {#if onSetup === false && mapReady}
    <Search bind:this={searchBox} {commands} ready={mapReady} {pos} side={char?.side} onadd={shown ? addToList : undefined} onpick={(place) => (reach('map'), mapView?.goTo(place))} />
  {/if}
  {#if status}
    <!-- The state of the link is the Pause button too: two bars to pause, the arrow of play to resume. -->
    <button class="status" class:alone={onSetup !== false || !mapReady} class:paused title={paused ? t('app.top.resume') : t('app.top.pause')} aria-label={paused ? t('app.top.resume') : t('app.top.pause')} aria-pressed={paused} onclick={() => setPause(!paused)}><i class={status.tone}></i><span class="word">{status.word}</span>{#if inbox && !inbox.off && inbox.id === undefined}<span class="left" class:low={inbox.left < 5}>{t('app.top.sendsLeft', { count: inbox.left })}</span>{/if}<span class="toggle"><Glyph name={paused ? 'play' : 'pause'} size={16} /></span></button>
  {/if}
  {#if setup}
    <!-- The bug and the cog say what the words may not, to those who do not know them; in a narrow window they stand alone. The sections have theirs too: the pin of where you are, the bag. -->
    <button class="entry feedback" title={t('app.top.feedbackHint')} aria-label={t('app.top.feedback')} onclick={() => (onFeedback = true)}><Glyph name="bug" size={18} /><span class="word">{t('app.top.feedback')}</span></button>
  {/if}
  {#if onSetup === false}
    <button class="entry" title={t('app.top.settings')} aria-label={t('app.top.settings')} aria-haspopup="dialog" aria-expanded={onSettings} onclick={() => (onSettings = true)}><Glyph name="gear" size={18} /><span class="word">{t('app.top.settings')}</span></button>
  {/if}
</header>

{#if onFeedback && setup}
  <Feedback details={feedbackDetails(setup, tiles, status?.word ?? null)} onclose={() => (onFeedback = false)} />
{/if}
{#if newsAll && setup}
  <WhatsNew releases={newsFor(langNow(), 'all', setup.version)} all onclose={() => (newsAll = false)} ongo={go} />
{/if}
<!-- The language after the update, then What's new: each asked once, on this computer only, after the first run and never over another window. -->
{#if inApp && setup?.askLang && !langClosed && onSetup === false && !onFeedback}
  <LangAsk {setup} onclose={() => (langClosed = true)} />
{:else if inApp && news.length && !newsClosed && onSetup === false && !onFeedback}
  <WhatsNew releases={news} since={setup?.newsSince || undefined} onclose={() => (newsClosed = true)} ongo={go} />
{/if}
{#if onSetup && setup}
  <div class="whole" out:fade={gone}>
    {#if inApp}
      <FirstRun {setup} {tiles} link={status} onclose={() => (onSetup = false)} />
    {:else}
      <!-- The game folder, the map and the addon are the computer's to set up: here there is only the wait. -->
      <main class="elsewhere surface">
        <span class="mark"><Logo size={72} /></span>
        <h1>{t('app.elsewhere.title')}</h1>
        <p>{t('app.elsewhere.text')}</p>
      </main>
    {/if}
  </div>
{/if}
<!-- Settings is a window over what is on screen: the map, Items or the Auction House stay under it. -->
{#if onSettings && setup && onSetup === false}
  <Settings {setup} {tiles} onback={() => (onSettings = false)} onfeedback={() => (onFeedback = true)} onfirstrun={() => ((onSettings = false), (onSetup = true))} onnews={() => (newsAll = true)} />
{/if}
{#if onSetup === false}
<!-- The cockpit: the map and its widgets, or Character, or the Auction House; the sections made once, in the stash until
     a host of the cockpit takes them (cockpit.svelte.ts). -->
<div class="work" in:fade={screen}>
  <Cockpit {small} {group} inst={pos?.inst?.id} kills={live ? link?.state.sections.kills : undefined} {floors} onfloor={(level) => mapView?.showFloor(level)} {line} onstation={station} experience={{ level: char?.level, xp: char?.xp, max: char?.max, percent: xp ? xp.percent : null, rested: xp?.rested ?? 0 }} />
  {#if (inGame && shown && !shown.live) || npc}
    <!-- Over the map's corner: another character than the one in game, and the panel of an NPC clicked on the map. -->
    <div class="floats">
      {#if inGame && shown && !shown.live}
        {@const showing = around('app.panel.showing', 'name')}
        <p class="viewing" role="status">
          <span>{showing[0]}<b style:color={shown.color}>{shown.key}</b>{showing[1]}</span>
          <button class="btn back" onclick={() => (picked = null)}>{t('app.panel.backTo', { name: firstName(inGame) })}</button>
        </p>
      {/if}
      {#if npc}
        {#key npc}<NpcPanel pin={npc} {sheets} {shown} {now} {listing} onclose={() => (npc = null)} onadd={addToList} />{/key}
      {/if}
    </div>
  {/if}
</div>
<div class="stash" inert bind:this={stashBox}>
  <div class="mapbox" style:--readout="{readoutWidth}px" use:section={'map'}>
    {#if mapReady}
      <Map bind:floors savedFilters={setup?.mapFilters} flights={travelling.flights} bind={travelling.bind} stone={travelling.stone} fast={travelling.fast} {shortestPath} bind:planned {pos} {group} {death} noted={!!(setup?.gameFolder && !setup.addon) || (paused && mapReady) || (!!status?.line && mapReady)} level={char?.level} parchment={tiles?.state === 'ready' ? tiles.parchment : undefined} gameTime={live ? minutesFrom(link?.state.sections.time) : null} gameTimeAt={link?.state.updatedAt.time} skills={char?.name ? sheets[char.name]?.pieces.skills : undefined} xpLevel={char ? (xp ? char.level : null) : undefined} bind:back kills={live ? link?.state.sections.kills : undefined} bind:looking at={link?.state.updatedAt.pos} bind:this={mapView} {insideReady} {quests} {fixed} side={char?.side} {live} {inbox} removed={live ? goneFrom(link?.state.sections.marks) : []} set={live ? setFrom(link?.state.sections.marks) : []} gameFollows={live ? followFrom(link?.state.sections.follow) : null} {journey} {route} {guidePlaces} {guideTarget} marked={shopVendors} onroute={(stop) => setRoute(addStop(route, stop))} onnpc={(pin) => (npc = pin)} onsettings={(category) => (sessionStorage.setItem('settings', category), (onSettings = true))} />
    {:else if tiles}
      <div class="making" class:failed={tiles.state === 'failed' || tiles.state === 'no-game'}>
        <p>{tilesLine(tiles)}</p>
        {#if tilesHelp(tiles)}<p class="help">{tilesHelp(tiles)}</p>{/if}
        {#if tiles.state === 'no-game' && inApp}
          {#if wrong}<p>{wrong}</p>{/if}
          <button class="btn" onclick={choose}>{t('app.tiles.chooseFolder')}</button>
        {/if}
        {#if tiles.state === 'failed'}
          <button class="btn" onclick={() => window.twinmap.retryTiles()}>{t('app.tiles.retry')}</button>
        {/if}
      </div>
    {/if}
    {#if looking}
      <!-- The map was moved by hand: the zone and the coordinates of its middle. -->
      <div class="readout" bind:clientWidth={readoutWidth}>
        <b>{looking.zone}</b>
        {looking.where}
      </div>
    {:else if pos}
      <div class="readout" bind:clientWidth={readoutWidth}>
        <b>{pos.zone ?? t('app.map.unknownZone')}</b>
        {pos.sub ?? ''}
        {pos.x !== undefined && pos.y !== undefined ? `${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}` : ''}
      </div>
    {/if}
    {#if setup?.gameFolder && !setup.addon}
      <p class="map-note with-button" role="status">{t('app.map.addonMissing')} <button class="btn" onclick={() => window.twinmap.openCurseForge()}>{t('app.map.getAddon')}</button></p>
    {:else if paused && mapReady}
      <p class="map-note with-button" role="status" in:fly={drop(8)} out:fade={gone}>{t('app.map.paused')} <button class="btn" onclick={() => setPause(false)}>{t('app.map.resume')}</button></p>
    {:else if status?.line && mapReady}
      {#key status.line}<p class="map-note" role="status" in:fly={drop(8)} out:fade={gone}>{status.line}</p>{/key}
    {/if}
  </div>

  <!-- The home of the blocks of Now, out of sight: each shows in its widget while the layout has it. -->
  <aside class="panel" aria-label={t('app.top.now')} use:section={'now'}>
    <!-- The shopping list (M10-F4), above Now: a block taken out into a panel of its own as the others are. -->
    <div class="block-home"><div class="block surface" use:section={'shopping'}>
      <ShoppingList lists={keptShopping.value} onchange={(to) => (keptShopping.value = to)} {sheets} {shown} side={char?.side} {pos} {now} onvendors={showVendors} onroute={(stops) => setRoute(stops.reduce(addStop, route))} />
      {#if !keptShopping.value[shown?.key ?? '']?.length}<p class="block-empty"><b>{t('items.shopping.title')}</b> {t('items.shopping.empty')}</p>{/if}
    </div></div>
    <Now
      {pos}
      {quests}
    {log}
      {fixed}
      side={char?.side}
      xpLevel={char ? (xp ? char.level : null) : undefined}
      ready={mapReady}
      live={!!live}
      {inbox}
      {route}
      inGame={route.sent && gameRoute?.t === route.t}
      journey={journey ?? planned}
      back={death ? back : null}
      met={alerts.filter((a) => a.met)}
      onalerts={() => ((onSettings = false), reach('alerts') || reach('search'), showAlerts++)}
      onsent={(t) => setRoute({ ...route, sent: true, t })}
      onskip={skip}
      onarrive={() => setRoute(advance(route))}
      onclear={clear}
      onend={() => setRoute(noRoute())}
      onremove={(index) => setRoute(removeStop(route, index))}
      onmove={(from, to) => setRoute(moveStop(route, from, to))}
      onstop={(stop) => mapView?.goTo({ continent: stop.continent, at: stop.at, title: stop.name })}
      onpick={(row) => mapView?.goTo({ continent: row.continent, at: row.at, title: row.name })} onpoint={(row) => mapView?.pointAt(row)} />
    <!-- The guide of another addon (M14), under Now as the preview of M14-F2 chose, a block taken out as the others are. -->
    {#if guideOffered}
      <div class="block-home guide-home"><div class="block surface" use:section={'guide'}>
        <GuidePanel {guide} />
      </div></div>
    {/if}
  </aside>
  {#each CHARACTER as part (part)}
    <div class="sec" use:section={part}><Items {part} {sheets} {portraits} {shown} known={characters} {now} {listing} onpick={(key) => (picked = key)} /></div>
  {/each}
  <div class="sec" use:section={'professions'}><Professions {sheets} {shown} ready={mapReady} onadd={shown ? addToList : undefined} /></div>
  <div class="sec" use:section={'spellbook'}><Spellbook {sheets} {shown} ready={mapReady} /></div>
  <div class="sec" use:section={'talents'}><Talents {sheets} {shown} ready={mapReady} /></div>
  <div class="sec" use:section={'search'}><Auction {house} chosen={!!chosenHouse} hints={char ?? null} who={char?.name ?? null} {prices} {listing} {sheets} known={characters} {homes} {now} {alerts} {showAlerts} onchoose={chooseHouse} /></div>
</div>
{/if}

<!-- The popup of the item under the pointer, over everything (M10-F15). -->
<ItemPopup {sheets} known={characters} side={char?.side} {pos} {listing} />
<SpellPopup />

<style>
  /* Over everything, the top row too; it drags the window as the top row does. */
  .opening {
    position: fixed;
    inset: 0;
    z-index: 3000;
    display: grid;
    place-content: center;
    background: var(--stone-900);
    color: var(--gold);
    -webkit-app-region: drag;
  }

  .top {
    display: flex;
    align-items: center;
    gap: 24px;
    height: 46px;
    /* Room on the right for the three buttons Windows draws. An M3 top app bar: the container surface, a hairline under it. */
    padding: 0 154px 0 16px;
    background: var(--md-surface-container);
    border-bottom: 1px solid var(--md-outline-variant);
    white-space: nowrap;
    -webkit-app-region: drag;
  }

  /* An entry of the top row. The section on show is an M3 navigation pill in the secondary container. */
  .tab,
  .entry {
    padding: 0 16px;
    border: 0;
    border-radius: var(--md-shape-full);
    background: none;
    font: var(--t-nav);
    color: var(--nav-rest);
    cursor: pointer;
    -webkit-app-region: no-drag;
  }
  .tab:hover,
  .entry:hover {
    color: var(--md-on-surface);
    background: color-mix(in srgb, var(--md-on-surface) var(--md-hover), transparent);
  }
  .tab[aria-current] {
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
  }
  /* Settings sit at the far end, after the state of the link. */
  .entry {
    margin-left: 12px;
  }
  /* Each with its glyph before the word. */
  .tab,
  .entry {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 32px; /* the line of the entries, also when the glyph stands alone */
  }
  /* The sections and the entries keep their width: the search and the name of the character give (Search, Picker). */
  nav,
  .entry {
    flex: none;
  }
  nav {
    display: flex;
  }

  .status {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    line-height: 31px; /* on the line of the entries beside it */
  }
  /* The state of the link is a button: pause and resume. Quiet until the pointer is on it. */
  button.status {
    height: 27px;
    margin-top: 2px;
    padding: 0 6px 0 10px;
    line-height: 1;
    border: 0;
    border-radius: var(--md-shape-full);
    background: none;
    font: var(--t-nav);
    color: var(--nav-rest);
    cursor: pointer;
    -webkit-app-region: no-drag;
  }
  button.status:hover {
    background: color-mix(in srgb, var(--md-on-surface) var(--md-hover), transparent);
    color: var(--md-on-surface);
  }
  button.status .toggle {
    display: inline-flex;
    margin-left: 4px;
    padding-left: 7px;
    border-left: 1px solid var(--md-outline-variant);
    color: var(--text-dim);
  }
  button.status:hover .toggle,
  button.status.paused .toggle {
    color: var(--gold);
  }
  /* Without the search before it, the state of the link is what goes to the right. */
  .status.alone {
    margin-left: auto;
  }
  .status .left {
    margin-left: 6px;
    color: var(--text-dim);
  }
  .status .left.low {
    color: var(--objective);
  }
  .status i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .status .done {
    background: var(--done);
  }
  .status .gold {
    background: var(--gold);
  }
  .status .objective {
    background: var(--objective);
  }
  .status .dim {
    background: var(--text-off);
  }

  /* The workspaces at the top while the layout is unlocked: a cross on each tab, a + after them, a tab dragged faint with a
     gold line where it would land, and the name as a field. A workspace the player made has the first letter of its name. */
  .letter {
    display: inline-grid;
    place-items: center;
    width: 18px;
    height: 18px;
    border: 1.5px solid currentColor;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 700;
    line-height: 1;
  }
  .tab .word {
    max-width: 14em;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* The cockpit under the top row (Cockpit.svelte). */
  .work {
    position: absolute;
    inset: 46px 0 0;
  }
  /* Edit layout: a text button after the layouts, in the secondary container while on. */
  .edit {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 14px;
    border: 0;
    border-radius: var(--md-shape-full);
    background: none;
    font: var(--t-label);
    color: var(--nav-rest);
    cursor: pointer;
    -webkit-app-region: no-drag;
  }
  .edit:hover {
    background: color-mix(in srgb, var(--md-on-surface) var(--md-hover), transparent);
    color: var(--md-on-surface);
  }
  .edit[aria-pressed='true'] {
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
  }
  @media (max-width: 1280px) {
    .edit .word {
      display: none;
    }
  }
  /* Over the map's corner: another character shown, the panel of an NPC. */
  .floats {
    position: absolute;
    left: 16px;
    top: 72px;
    z-index: 1500;
    display: grid;
    gap: 8px;
    width: 340px;
    max-height: calc(100% - 160px);
    overflow: auto;
  }
  .floats > :global(*) {
    border-radius: var(--md-shape-m);
    background: var(--md-surface-container);
    box-shadow: var(--md-elevation-2);
  }
  /* The sections no panel of the open workspace holds: out of sight, at the size they had. */
  .stash {
    position: fixed;
    left: -20000px;
    top: 0;
    width: 1600px;
    height: 900px;
    visibility: hidden;
  }
  /* Items and the Auction House, made to lie under the top row, fill their panel. */
  .sec {
    position: absolute;
    inset: 0;
  }
  .sec > :global(main) {
    inset: 0;
  }

  .mapbox {
    position: relative;
    height: 100%;
    overflow: hidden;
    background: var(--md-surface-container-lowest);
    border-radius: var(--md-shape-m);
    /* What lies over the map asks how wide and how tall it is: on a narrow one things move out of each other's way, on a
       low one the menus scroll inside it. */
    container-type: size;
  }
  /* The map's keyboard ring, drawn just inside its rounded box. */
  .mapbox:has(:global(.map:focus-visible))::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1100;
    pointer-events: none;
    border-radius: var(--md-shape-m);
    box-shadow: inset 0 0 0 3px var(--md-secondary);
  }

  /* Zone and coordinates, written on the map with no box. */
  .readout {
    position: absolute;
    left: 24px;
    top: 20px;
    z-index: 1200;
    pointer-events: none;
    color: #fff;
    /* A real edge under the letters, as on the names hung over the map: a blur alone gives way on snow. */
    -webkit-text-stroke: 3px #000;
    paint-order: stroke fill;
    text-shadow:
      0 1px 2px #000,
      0 4px 12px #000c;
  }
  .readout b {
    display: block;
    font: var(--t-zone);
    color: var(--gold);
  }
  /* On a narrow map the zone goes under the buttons of the map, which keep the top (Map.svelte). */
  @container (max-width: 640px) {
    .readout {
      top: 108px;
    }
  }

  .making {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 12px;
    color: var(--text-dim);
  }
  .making p {
    max-width: min(60ch, 100% - 32px);
    margin: 0;
    overflow-wrap: anywhere;
    text-align: center;
  }
  .making.failed p {
    color: var(--objective);
  }
  /* A note that carries a button takes the pointer, which a plain note lets through to the map. */
  .mapbox :global(.map-note.with-button) {
    pointer-events: auto;
  }
  .mapbox :global(.map-note.with-button .btn) {
    margin-left: 8px;
  }
  .making p.help {
    max-width: 46ch;
    padding: 0 16px;
    color: var(--text-dim);
    text-align: center;
  }

  .panel {
    display: flex;
    flex-direction: column;
  }
  /* In its own panel, as tall as it; over the map (closed, or a small screen) as tall as it has to be. */
  .panel:not(.over) {
    height: 100%;
  }
  .dim {
    color: var(--text-dim);
  }

  /* In place of the first run, in a browser: one thing said, in the middle of the screen. */
  .elsewhere {
    position: absolute;
    inset: 46px 0 0;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 12px;
    padding: 24px;
    text-align: center;
  }
  .elsewhere .mark {
    color: var(--gold);
  }
  .elsewhere h1 {
    margin: 0;
    font: var(--t-zone);
    color: var(--md-on-surface);
  }
  .elsewhere p {
    max-width: 44ch;
    margin: 0;
    text-wrap: pretty;
    color: var(--text-dim);
  }

  /* Outside the app's own window no buttons of Windows lie over the top row. */
  :global(html.web) .top {
    padding-right: 16px;
  }
  /* Another character shown: a band in the primary container, along the top of the panel. */
  .viewing {
    flex: none;
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 7px 12px 7px 16px;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    font: var(--t-small);
  }
  .viewing b {
    font-weight: 600;
  }
  .viewing .back {
    margin-left: auto;
    padding: 0 10px;
    height: 24px;
    font: 500 12px/24px var(--font);
    white-space: nowrap;
  }
  /* The name of the Auction House gives before the others: AH where the row runs short, then the
     glyph alone, before the row would reach under the three buttons of Windows. */
  .word.short {
    display: none;
  }
  @media (max-width: 1280px) {
    :global(html:not(.web)) .word.long {
      display: none;
    }
  }
  @media (max-width: 1280px) and (min-width: 801px) {
    :global(html:not(.web)) .word.short {
      display: inline;
    }
  }
  /* The app's window narrower than its top row at full size: nothing may go under the three buttons of Windows.
     The entries are their glyphs alone first; then the state of the link is its light alone. */
  @media (max-width: 1100px) {
    :global(html:not(.web)) .entry .word {
      display: none;
    }
    :global(html:not(.web)) .entry {
      margin-left: 0;
      padding: 0 8px;
    }
  }
  @media (max-width: 900px) {
    :global(html:not(.web)) .status .word {
      display: none;
    }
    :global(html:not(.web)) .status {
      height: 33px; /* the light alone keeps the line of the words it stands for */
    }
  }
  /* The top row of a narrow screen: the search between the section and the state of the link. */
  @media (max-width: 760px) {
    /* Feedback leaves the row to the search: on a narrow screen it is reached from the settings. */
    .entry.feedback {
      display: none;
    }
    .top {
      gap: 8px;
      padding-left: 8px;
    }
    :global(html.web) .top {
      padding-right: 8px;
    }
    .tab,
    .entry {
      padding: 0 8px;
    }
    .entry {
      margin-left: 0;
    }
    /* The sections and Settings are their glyphs alone, on a phone too. */
    .tab .word,
    .entry .word {
      display: none;
    }
    .status .left {
      display: none;
    }
  }
  /* Narrower still, the state of the link is its light alone: when there is something to do, the map says it in words. */
  @media (max-width: 480px) {
    .status .word {
      display: none;
    }
    .status {
      height: 33px; /* the light alone keeps the line of the words it stands for */
    }
  }
  /* A phone on its side: the panel stands on the left, as wide as on a desk, and nothing is lifted. */
  @media (max-height: 500px) and (min-width: 560px) {
    .work :global(.mapbox),
    .work.shut :global(.mapbox) {
      --lift: 0px;
    }
    .panel,
    .panel.closed {
      right: auto;
      width: 340px;
      max-height: 100%;
    }
    .panel:not(.closed) {
      top: 0;
    }
    /* The line at the foot of the map keeps clear of the closed panel. */
    .mapbox :global(.map-note) {
      left: 362px;
    }
  }
  /* Under a finger the entries of the top row are pressed on the whole height of the row. */
  @media (pointer: coarse) {
    .grip {
      height: 44px;
    }
    .tab,
    .entry {
      position: relative;
    }
    .tab::after,
    .entry::after {
      content: '';
      position: absolute;
      inset: -9px -4px -6px;
    }
  }
</style>
