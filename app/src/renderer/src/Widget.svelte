<script lang="ts">
  // A widget over the map (P1): a light card where the layout put it. In Edit layout it follows the pointer by any part of it
  // and lands where it is let go, lining up with what is near (snap.ts); its corner resizes it; it can be made compact,
  // more or less see-through, or hidden. By keyboard: the arrows move it 8 px, with Shift 32. In a fight it fades, but
  // for what matters then (keep).
  import type { Snippet } from 'svelte'
  import { OPACITY, SIZE, type Placed, type WidgetId } from '../../shared/layouts'
  import { t } from '../../shared/i18n'
  import { cockpit, guides, hide, host, place } from './cockpit.svelte'
  import { snap, type Box, type Room } from './snap'
  import Glyph from './Glyph.svelte'

  let { id, at, title, room, size, keep = false, hosted = false, stacked = false, width = 270, fill, children }: { id: WidgetId; at: Placed; title: string; room: Room; size: { w: number; h: number }; keep?: boolean; hosted?: boolean; stacked?: boolean; width?: number; fill?: number; children?: Snippet } = $props()

  let el = $state<HTMLElement>()
  let w = $state(0), h = $state(0)
  // While dragged: where it is in px; while resized: its width and body height.
  let moving = $state<{ x: number; y: number } | null>(null)
  let sizing = $state<{ w: number; h: number } | null>(null)
  const clampX = (x: number): number => Math.min(Math.max(room.left, x), Math.max(room.left, room.right - w))
  const clampY = (y: number): number => Math.min(Math.max(room.top, y), Math.max(room.top, room.bottom - h))
  const left = $derived(moving?.x ?? clampX(at.x * size.w))
  const top = $derived(moving?.y ?? clampY(at.y * size.h))

  const others = (): Box[] =>
    [...(el?.parentElement?.querySelectorAll<HTMLElement>(':scope > .widget') ?? [])].filter((o) => o !== el).map((o) => ({ x: o.offsetLeft, y: o.offsetTop, w: o.offsetWidth, h: o.offsetHeight }))

  let from: { px: number; py: number; x: number; y: number; w: number; h: number } | null = null
  function down(e: PointerEvent, resize: boolean): void {
    if (!cockpit.editing || e.button !== 0) return
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    from = { px: e.clientX, py: e.clientY, x: left, y: top, w, h: el?.querySelector<HTMLElement>('.body')?.offsetHeight ?? 0 }
    if (resize) sizing = { w: from.w, h: from.h }
    else moving = { x: left, y: top }
  }
  function move(e: PointerEvent): void {
    if (!from) return
    const dx = e.clientX - from.px, dy = e.clientY - from.py
    if (sizing) {
      sizing = { w: Math.min(SIZE.most, Math.max(SIZE.least, from.w + dx)), h: Math.min(SIZE.mostHeight, Math.max(SIZE.leastHeight, from.h + dy)) }
      return
    }
    const s = snap({ x: from.x + dx, y: from.y + dy, w, h }, room, others())
    moving = { x: s.x, y: s.y }
    guides.x = s.lineX
    guides.y = s.lineY
  }
  function up(): void {
    if (!from) return
    if (sizing) place(id, { w: Math.round(sizing.w), h: Math.round(sizing.h) })
    if (moving) place(id, { x: moving.x / size.w, y: moving.y / size.h })
    from = null
    moving = sizing = null
    guides.x = guides.y = null
  }
  function key(e: KeyboardEvent): void {
    if (!cockpit.editing || e.target !== el || !e.key.startsWith('Arrow')) return
    e.preventDefault()
    const d = e.shiftKey ? 32 : 8
    const x = clampX(left + (e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0)), y = clampY(top + (e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0))
    place(id, { x: x / size.w, y: y / size.h })
  }
  const bodyHeight = $derived(sizing?.h ?? at.h)
  // The body's height until the player resizes it: a long list scrolls inside, the map stays in view.
  const BODY = 340
</script>

<!-- Moved by keyboard while editing (the arrows), as by the pointer: a group that takes the focus then. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<section
  class="widget"
  class:compact={at.compact}
  class:faded={cockpit.combat && !keep && !cockpit.editing}
  class:editing={cockpit.editing}
  class:moving={!!moving}
  class:stacked
  bind:this={el}
  bind:offsetWidth={w}
  bind:offsetHeight={h}
  aria-label={title}
  tabindex={cockpit.editing ? 0 : -1}
  onkeydown={key}
  onpointerdown={(e) => down(e, false)}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  style:left="{left}px"
  style:top="{top}px"
  style:width="{sizing?.w ?? at.w ?? width}px"
  style:--o="{at.o ?? OPACITY.start}%"
>
  <header>
    {#if cockpit.editing}<span class="grip" aria-hidden="true"><Glyph name="grip" size={14} /></span>{/if}
    <h3>{title}</h3>
    {#if cockpit.editing}
      <span class="tools" onpointerdown={(e) => e.stopPropagation()} role="group" aria-label={title}>
        <button class="tool" onclick={() => place(id, { compact: !at.compact })}>{at.compact ? t('app.layout.full') : t('app.layout.compact')}</button>
        <input class="see" type="range" min={OPACITY.least} max={OPACITY.most} value={at.o ?? OPACITY.start} aria-label={t('app.layout.opacity')} onchange={(e) => place(id, { o: Number(e.currentTarget.value) })} />
        <button class="tool icon" title={t('app.layout.hide', { name: title })} aria-label={t('app.layout.hide', { name: title })} onclick={() => hide(id)}><Glyph name="close" size={12} /></button>
      </span>
    {/if}
  </header>
  <!-- fill: a body of a set height that its content fills (a page's part, the experience bar), resized as the others. -->
  <div class="body" class:fill={!!fill} style:max-height={fill ? undefined : `${bodyHeight ?? BODY}px`} style:height={fill ? `${bodyHeight ?? fill}px` : undefined}>
    {#if hosted}<div class="hosted" use:host={id}></div>{/if}
    {@render children?.()}
  </div>
  {#if cockpit.editing}<span class="corner" aria-hidden="true" onpointerdown={(e) => (e.stopPropagation(), down(e, true))}></span>{/if}
</section>

<style>
  .widget {
    position: absolute;
    z-index: 1000;
    display: flex;
    flex-direction: column;
    max-height: calc(100% - 32px);
    border-radius: var(--md-shape-m);
    background: color-mix(in srgb, var(--md-surface-container) var(--o), transparent);
    box-shadow: var(--md-elevation-1);
    transition: opacity 250ms var(--ease);
  }
  /* On a small screen the widgets are a list in a sheet over the foot of the map, not floating. */
  .widget.stacked {
    position: static;
    width: auto !important;
    max-height: none;
  }
  .widget.faded {
    opacity: 0.12;
    pointer-events: none;
  }
  .widget.editing {
    outline: 1px dashed var(--md-outline);
    box-shadow: var(--md-elevation-2);
  }
  .widget.moving {
    z-index: 1001;
    box-shadow: var(--md-elevation-3);
  }
  .widget:focus-visible {
    outline: 3px solid var(--md-secondary);
  }
  header {
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 28px;
    padding: 6px 12px 0 14px;
  }
  /* While editing, the whole card is the handle: no text selected, nothing inside clicked. */
  .widget.editing {
    cursor: grab;
    touch-action: none;
    user-select: none;
  }
  .widget.moving {
    cursor: grabbing;
  }
  .editing .body {
    pointer-events: none;
  }
  h3 {
    flex: 1;
    min-width: 0;
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: 500 12px/16px var(--font);
    color: var(--md-on-surface-variant);
  }
  .editing h3 {
    color: var(--md-on-surface);
  }
  /* Compact: the title only while editing, the body a few lines high. */
  .compact:not(.editing) header {
    display: none;
  }
  .compact .body {
    max-height: 120px !important;
  }
  .grip {
    display: grid;
    color: var(--md-outline);
  }
  .tools {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .tool {
    height: 24px;
    padding: 0 8px;
    border: 0;
    border-radius: var(--md-shape-full);
    background: var(--md-surface-container-highest);
    font: 500 12px/24px var(--font);
    color: var(--md-on-surface);
    cursor: pointer;
  }
  .tool.icon {
    display: grid;
    place-items: center;
    width: 24px;
    padding: 0;
  }
  .see {
    width: 56px;
    accent-color: var(--md-primary);
  }
  .body {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 2px 0 8px;
  }
  .hosted {
    display: contents;
  }
  /* Its own height, not a share of the card's: the card is as tall as it. */
  .body.fill {
    flex: none;
    position: relative;
    overflow: hidden;
  }
  /* A page's part fills the body, as it filled its page (App.svelte, .sec). */
  .body.fill > .hosted > :global(.sec) {
    position: absolute;
    inset: 0;
  }
  /* A block of Now inside: its own title band is the widget's title now. */
  .hosted :global(.block) {
    display: block;
  }
  .hosted :global(.block > .band:first-of-type),
  .hosted :global(.block-empty b) {
    display: none;
  }
  /* An empty block says what to do in the game, in a widget as it did alone in a panel. */
  .hosted :global(.block > .block-empty) {
    display: block;
    padding: 4px 14px;
  }
  /* Next stop says it has none itself. */
  .hosted :global([data-section='next'] > .block-empty) {
    display: none;
  }
  .corner {
    position: absolute;
    right: 2px;
    bottom: 2px;
    width: 16px;
    height: 16px;
    border-right: 3px solid var(--md-outline);
    border-bottom: 3px solid var(--md-outline);
    border-radius: 0 0 var(--md-shape-m) 0;
    cursor: nwse-resize;
    touch-action: none;
  }
</style>
