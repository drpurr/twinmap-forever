<script lang="ts">
  // The timeline of the cockpit (P1): what comes next, as stations along a line at the foot or the top of the map
  // (shared/timeline.ts). A click on a station, or the arrows on it, takes the map there.
  import type { Line, Station } from '../../shared/timeline'
  import { t } from '../../shared/i18n'

  let { line, side, onpick, height = $bindable(0) }: { line: Line | null; side: 'top' | 'bottom'; onpick: (s: Station) => void; height?: number } = $props()
  const TITLES = { dungeon: () => t('app.layout.bosses'), guide: () => t('app.guide.title'), route: () => t('map.nextStop.title') }

  function key(e: KeyboardEvent, i: number): void {
    if (!line || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return
    e.preventDefault()
    const to = Math.min(line.stations.length - 1, Math.max(0, i + (e.key === 'ArrowRight' ? 1 : -1)))
    const next = (e.currentTarget as HTMLElement).parentElement?.children[to + 1] as HTMLElement | undefined
    next?.focus()
    onpick(line.stations[to]!)
  }
</script>

{#if line}
  <nav class="timeline" class:top={side === 'top'} aria-label={TITLES[line.kind]()} bind:offsetHeight={height}>
    <span class="title">{TITLES[line.kind]()}</span>
    {#each line.stations as s, i (i)}
      <button class="st {s.state}" aria-current={s.state === 'current' ? 'step' : undefined} disabled={!s.go} onclick={() => onpick(s)} onkeydown={(e) => key(e, i)}>
        <i aria-hidden="true"></i><b>{s.name}</b>{#if s.note}<span>{s.note}</span>{/if}
      </button>
    {/each}
  </nav>
{/if}

<style>
  .timeline {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: 14px;
    z-index: 1002;
    display: flex;
    align-items: flex-start;
    padding: 10px 16px;
    border-radius: var(--md-shape-l);
    background: color-mix(in srgb, var(--md-surface-container) 90%, transparent);
    box-shadow: var(--md-elevation-1);
    overflow-x: auto;
    scroll-snap-type: x proximity;
  }
  .timeline.top {
    bottom: auto;
    top: 14px;
  }
  .title {
    flex: none;
    max-width: 120px;
    margin: 12px 6px 0 0;
    padding-right: 14px;
    border-right: 1px solid var(--md-outline-variant);
    font: 500 12px/16px var(--font);
    color: var(--md-on-surface-variant);
  }
  .st {
    position: relative;
    flex: 1 0 128px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
    padding: 22px 10px 0 0;
    border: 0;
    background: none;
    text-align: left;
    color: var(--md-on-surface);
    cursor: pointer;
    scroll-snap-align: start;
  }
  .st:disabled {
    cursor: default;
  }
  .st::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 9px;
    height: 3px;
    background: var(--md-outline-variant);
  }
  .st.done::before {
    background: var(--md-primary);
  }
  .st.current::before {
    background: linear-gradient(90deg, var(--md-primary) 50%, var(--md-outline-variant) 50%);
  }
  .st:last-child::before {
    right: auto;
    width: 14px;
  }
  .st i {
    position: absolute;
    left: 0;
    top: 3px;
    z-index: 1;
    width: 15px;
    height: 15px;
    border: 3px solid var(--md-outline);
    border-radius: 50%;
    background: var(--md-surface-container);
  }
  .st.done i {
    border-color: var(--md-primary);
    background: var(--md-primary);
  }
  .st.current i {
    top: 1px;
    left: -2px;
    width: 19px;
    height: 19px;
    border-color: var(--md-primary);
    background: var(--md-on-primary);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--md-primary) 30%, transparent);
  }
  .st b {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: 500 14px/18px var(--font);
  }
  .st.done b {
    font-weight: 400;
    color: var(--md-on-surface-variant);
  }
  .st span {
    font: var(--t-small);
    color: var(--md-on-surface-variant);
    white-space: nowrap;
  }
</style>
