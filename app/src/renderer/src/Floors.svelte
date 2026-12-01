<script lang="ts">
  // The floors of the dungeon on the map (P1 widget): the same as the map's own floor buttons, bigger, where the
  // player put them. The floor the character is on shows by itself; one picked here stays until that changes.
  import { t } from '../../shared/i18n'

  let { floors, onpick }: { floors: { levels: number; upTo: number; open: boolean }; onpick: (level: number) => void } = $props()
</script>

{#if floors.open && floors.levels > 0}
  <div class="floors" role="group" aria-label={t('app.layout.floors')}>
    {#each Array.from({ length: floors.levels + 1 }, (_, i) => i) as level (level)}
      <button class="chip" aria-pressed={floors.upTo === level} onclick={() => onpick(level)}>{t('app.layout.floor', { n: level + 1 })}</button>
    {/each}
  </div>
{:else}
  <p class="none">{t('app.layout.outside')}</p>
{/if}

<style>
  .floors {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 2px 14px;
  }
  .chip {
    height: 32px;
    padding: 0 14px;
    border: 1px solid var(--md-outline);
    border-radius: var(--md-shape-s);
    background: none;
    font: var(--t-label);
    color: var(--md-on-surface);
    cursor: pointer;
  }
  .chip:hover {
    background: color-mix(in srgb, var(--md-on-surface) var(--md-hover), transparent);
  }
  .chip[aria-pressed='true'] {
    border-color: transparent;
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
  }
  .none {
    margin: 0;
    padding: 4px 14px;
    color: var(--md-on-surface-variant);
  }
</style>
