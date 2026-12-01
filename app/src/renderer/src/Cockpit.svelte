<script lang="ts">
  // The cockpit (P1): the map fills the window, the widgets of the layout shown float over it, the timeline runs along
  // its foot or its top. Edit layout moves the widgets. Character and the Auction House are sheets over the map (P2), the
  // map dimmed and live above them: Esc, the cross, the dimmed map or their tab again close them.
  import { fade, fly } from 'svelte/transition'
  import { WIDGETS, type WidgetId } from '../../shared/layouts'
  import type { Line, Station } from '../../shared/timeline'
  import type { Companion } from '../../shared/group'
  import { t } from '../../shared/i18n'
  import { add, clear, cockpit, current, edit, guides, host, timelineTo, titleOf } from './cockpit.svelte'
  import Widget from './Widget.svelte'
  import Party from './Party.svelte'
  import Bosses from './Bosses.svelte'
  import Floors from './Floors.svelte'
  import Timeline from './Timeline.svelte'
  import Glyph from './Glyph.svelte'
  import Xp from './Xp.svelte'

  let {
    small,
    group,
    inst,
    kills,
    floors,
    onfloor,
    line,
    onstation,
    experience,
  }: {
    small: boolean
    group: Companion[]
    inst: number | undefined
    kills: unknown
    floors: { levels: number; upTo: number; open: boolean }
    onfloor: (level: number) => void
    line: Line | null
    onstation: (s: Station) => void
    experience: { level: number | undefined; xp: number | undefined; max: number | undefined; percent: number | null; rested: number }
  } = $props()

  // What each widget is: a block of Now moved in (hosted), one that stays in a fight (keep), its width at first.
  const KIND: Record<WidgetId, { hosted?: boolean; keep?: boolean; width?: number; fill?: number }> = {
    next: { hosted: true, keep: true, width: 300 },
    attention: { hosted: true },
    pins: { hosted: true },
    quests: { hosted: true, width: 290 },
    nearby: { hosted: true },
    guide: { hosted: true, width: 300 },
    shopping: { hosted: true, width: 300 },
    party: { keep: true, width: 240 },
    floors: { width: 240 },
    bosses: { width: 250 },
    xp: { width: 320, fill: 52 },
    // The parts of Character and the Auction House: the same live part as on its page, there while the map shows.
    character: { hosted: true, width: 460, fill: 560 },
    bags: { hosted: true, width: 440, fill: 380 },
    bank: { hosted: true, width: 440, fill: 380 },
    inventory: { hosted: true, width: 640, fill: 420 },
    professions: { hosted: true, width: 520, fill: 420 },
    spellbook: { hosted: true, width: 520, fill: 420 },
    talents: { hosted: true, width: 600, fill: 460 },
    search: { hosted: true, width: 760, fill: 480 },
    mine: { hosted: true, width: 600, fill: 420 },
    alerts: { hosted: true, width: 520, fill: 380 },
  }

  let w = $state(0), h = $state(0), tl = $state(0)
  const layout = $derived(current())
  const side = $derived(layout?.timeline ?? 'bottom')
  const lineShown = $derived(line && line.stations.length ? line : null)
  const edge = 16
  // The widgets keep clear of the map's own buttons along its top (continents, Filters, 2D/3D) and of the timeline.
  // While editing, also clear of the edit bar: a widget under it could not be taken again.
  let bar = $state(0)
  const room = $derived({ left: edge, right: w - edge, top: Math.max(64, cockpit.editing ? 12 + bar + 8 : 0) + (lineShown && side === 'top' ? tl + 14 : 0), bottom: h - edge - (lineShown && side === 'bottom' ? tl + 14 : 0) })
  // What lies over the foot of the map lifts its compass and zoom buttons (Map.svelte, --lift).
  // On a small screen the sheet of widgets lies above the timeline, and lifts them too.
  let sheet = $state(0)
  const foot = $derived(lineShown && side === 'bottom' ? tl + 14 : 0)
  const lift = $derived(foot + (small ? sheet : 0))
  const placed = $derived(layout ? (Object.entries(layout.widgets) as [WidgetId, NonNullable<(typeof layout.widgets)[WidgetId]>][]) : [])
  const missing = $derived(layout ? WIDGETS.filter((id) => !layout.widgets[id]) : [])
  let adding = $state(false)

  // Character: its gear and stats, the bags and the bank always; the rest as tabs under them.
  const TABS = ['inventory', 'professions', 'spellbook', 'talents'] as const
  let tab = $state<(typeof TABS)[number]>('inventory')
  const close = (): void => void (cockpit.view = 'map')
  function esc(e: KeyboardEvent): void {
    if (e.key === 'Escape' && cockpit.view !== 'map' && !e.defaultPrevented && !(e.target as Element).closest?.('input, textarea, select, dialog')) close()
  }
</script>

<svelte:window onkeydown={esc} />

<div class="cockpit" bind:clientWidth={w} bind:clientHeight={h}>
  <div class="maphost" inert={cockpit.view !== 'map'} style:--lift="{lift}px" use:host={'map'}></div>

  {#if cockpit.view === 'map'}

    {#if small}
      <div class="sheet" style:bottom="{foot}px" bind:offsetHeight={sheet}>
        {#each placed as [id, at] (id)}
          <Widget {id} {at} title={titleOf(id)} {room} size={{ w, h }} stacked hosted={KIND[id].hosted} keep={KIND[id].keep} fill={KIND[id].fill}>
            {@render body(id)}
          </Widget>
        {/each}
      </div>
    {:else}
      <div class="layer">
        {#each placed as [id, at] (id)}
          <Widget {id} {at} title={titleOf(id)} {room} size={{ w, h }} hosted={KIND[id].hosted} keep={KIND[id].keep} width={KIND[id].width} fill={KIND[id].fill}>
            {@render body(id)}
          </Widget>
        {/each}
        {#if guides.x !== null}<span class="guide v" style:left="{guides.x}px"></span>{/if}
        {#if guides.y !== null}<span class="guide h" style:top="{guides.y}px"></span>{/if}
      </div>
    {/if}

    <Timeline line={lineShown} {side} onpick={onstation} bind:height={tl} />

    {#if cockpit.editing && layout && !small}
      <div class="editbar" role="toolbar" aria-label={t('app.layout.editKey')} bind:offsetHeight={bar} in:fly={{ y: -8, duration: 150 }}>
        <span class="hint">{t('app.layout.hint', { name: layout.name })}</span>
        <span class="adding">
          <button class="btn" aria-expanded={adding} onclick={() => (adding = !adding)}><Glyph name="plus" />{t('app.layout.addWidget')}</button>
          {#if adding}
            <div class="menu" role="menu">
              {#each missing as id (id)}<button class="item" role="menuitem" onclick={() => ((adding = false), add(id))}>{titleOf(id)}</button>{:else}<p class="all">{t('app.layout.allIn')}</p>{/each}
            </div>
          {/if}
        </span>
        <button class="btn" onclick={() => timelineTo(side === 'top' ? 'bottom' : 'top')}>{side === 'top' ? t('app.layout.timelineBottom') : t('app.layout.timelineTop')}</button>
        <button class="btn" onclick={clear}>{t('app.layout.clear')}</button>
        <button class="btn filled" onclick={() => ((adding = false), edit(false))}><Glyph name="check" />{t('app.layout.done')}</button>
      </div>
    {/if}
  {:else}
    <button class="scrim" tabindex="-1" aria-label={t('app.panel.close')} onclick={close} transition:fade={{ duration: 150 }}></button>
    <section class="page" aria-label={cockpit.view === 'character' ? t('app.top.character') : t('app.top.auctionHouse')} transition:fly={{ y: 48, duration: 200 }}>
      <header class="pagehead">
        <h2>{cockpit.view === 'character' ? t('app.top.character') : t('app.top.auctionHouse')}</h2>
        <button class="close" title={t('app.panel.close')} aria-label={t('app.panel.close')} onclick={close}><Glyph name="close" size={16} /></button>
      </header>
      <div class="pagebody">
  {#if cockpit.view === 'character'}
    <div class="character surface">
      <div class="cell gear" use:host={'character'}></div>
      <div class="cell bags" use:host={'bags'}></div>
      <div class="cell bank" use:host={'bank'}></div>
      <div class="cell tabs">
        <div class="tabbar" role="tablist">
          {#each TABS as id (id)}<button role="tab" aria-selected={tab === id} onclick={() => (tab = id)}>{titleOf(id)}</button>{/each}
        </div>
        {#key tab}<div class="tabbody" role="tabpanel" use:host={tab}></div>{/key}
      </div>
    </div>
  {:else}
    <div class="ah surface" use:host={'search'}></div>
  {/if}
      </div>
    </section>
  {/if}
</div>

{#snippet body(id: WidgetId)}
  {#if id === 'party'}<Party {group} />{:else if id === 'bosses'}<Bosses {inst} {kills} />{:else if id === 'floors'}<Floors {floors} onpick={onfloor} />{:else if id === 'xp'}<Xp {...experience} />{/if}
{/snippet}

<style>
  .cockpit {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .maphost {
    position: absolute;
    inset: 0;
  }
  /* Character and the Auction House: a sheet up from the foot, the map dimmed above it. */
  .scrim {
    position: absolute;
    inset: 0;
    z-index: 2100;
    border: 0;
    background: color-mix(in srgb, var(--md-scrim) 45%, transparent);
    cursor: pointer;
  }
  .page {
    position: absolute;
    inset: 15% 0 0;
    z-index: 2101;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: var(--md-shape-xl) var(--md-shape-xl) 0 0;
    background: var(--md-surface);
    box-shadow: var(--md-elevation-3);
  }
  .pagehead {
    flex: none;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 8px 8px 20px;
    border-bottom: 1px solid var(--md-outline-variant);
  }
  .pagehead h2 {
    flex: 1;
    margin: 0;
    font: var(--t-title);
  }
  .close {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: var(--md-shape-full);
    background: none;
    color: var(--md-on-surface-variant);
    cursor: pointer;
  }
  .close:hover {
    background: var(--md-surface-container-highest);
  }
  .pagebody {
    position: relative;
    flex: 1;
    min-height: 0;
  }
  .maphost > :global(.mapbox) {
    height: 100%;
    border-radius: 0;
  }
  .layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .layer > :global(.widget) {
    pointer-events: auto;
  }
  .guide {
    position: absolute;
    z-index: 1003;
    background: var(--md-primary);
    pointer-events: none;
  }
  .guide.v {
    top: 0;
    bottom: 0;
    width: 1px;
  }
  .guide.h {
    left: 0;
    right: 0;
    height: 1px;
  }
  .sheet {
    position: absolute;
    left: 0;
    right: 0;
    z-index: 1002;
    display: grid;
    gap: 8px;
    max-height: 40%;
    padding: 12px;
    overflow: auto;
    border-radius: var(--md-shape-xl) var(--md-shape-xl) 0 0;
    background: color-mix(in srgb, var(--md-surface-container-low) 92%, transparent);
    box-shadow: var(--md-elevation-3);
  }
  .editbar {
    position: absolute;
    top: 12px;
    left: 50%;
    translate: -50% 0;
    z-index: 2000;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
    max-width: calc(100% - 32px);
    padding: 8px 10px 8px 16px;
    border-radius: var(--md-shape-l);
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    box-shadow: var(--md-elevation-3);
  }
  .editbar .hint {
    max-width: 46ch;
    font: var(--t-small);
  }
  .editbar .btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .adding {
    position: relative;
  }
  .adding .menu {
    position: absolute;
    top: 40px;
    left: 0;
    color: var(--md-on-surface);
  }
  .all {
    margin: 4px 12px;
    font: var(--t-small);
  }
  /* Character: gear and stats on the left; the bags and the bank, then the tabs, on the right. */
  .character {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-columns: minmax(420px, 1fr) minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: 1px;
    background: var(--md-outline-variant);
  }
  /* Each part fills its cell (App.svelte, .sec): the cell is what it is placed in. */
  .cell,
  .tabbody {
    position: relative;
  }
  .cell {
    min-height: 0;
    overflow: auto;
    background: var(--md-surface);
  }
  .gear {
    grid-row: 1 / 3;
  }
  .tabs {
    grid-column: 2 / 4;
    display: flex;
    flex-direction: column;
  }
  .tabbar {
    flex: none;
    display: flex;
    gap: 4px;
    padding: 0 8px;
    border-bottom: 1px solid var(--md-outline-variant);
  }
  .tabbar button {
    height: 40px;
    padding: 0 16px;
    border: 0;
    background: none;
    font: var(--t-label);
    color: var(--md-on-surface-variant);
    cursor: pointer;
  }
  .tabbar button[aria-selected='true'] {
    color: var(--md-on-surface);
    box-shadow: inset 0 -2px 0 var(--md-primary);
  }
  .tabbody {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  .cell:not(.tabs) > :global(*),
  .tabbody > :global(*),
  .ah > :global(*) {
    height: 100%;
  }
  .ah {
    position: absolute;
    inset: 0;
  }
  @media (max-width: 1100px) {
    .character {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-rows: auto auto minmax(0, 1fr);
      overflow: auto;
    }
    .gear {
      grid-row: auto;
      grid-column: 1 / 3;
    }
    .tabs {
      grid-column: 1 / 3;
      min-height: 60vh;
    }
  }
</style>
