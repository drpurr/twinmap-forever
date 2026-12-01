<script lang="ts">
  // The bosses of the dungeon the character is in (P1 widget), in the order of its route: killed, next, the rest.
  import { t } from '../../shared/i18n'
  import { dungeonStations } from '../../shared/timeline'

  let { inst, kills }: { inst: number | undefined; kills: unknown } = $props()
  const bosses = $derived(inst === undefined ? [] : dungeonStations(inst, kills, { killed: t('app.layout.killed'), next: t('app.layout.nextBoss') }))
</script>

{#if bosses.length}
  <ul>
    {#each bosses as b (b.name)}
      <li class={b.state}><span class="name">{b.name}</span><span class="note">{b.note}</span></li>
    {/each}
  </ul>
{:else}
  <p class="none">{t('app.layout.outside')}</p>
{/if}

<style>
  ul {
    margin: 0;
    padding: 0 14px;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    padding: 3px 0;
    font: var(--t-body);
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .note {
    font: var(--t-small);
    line-height: 20px;
    color: var(--md-on-surface-variant);
  }
  .done .name {
    color: var(--md-on-surface-variant);
  }
  .done .note {
    color: var(--done);
  }
  .current .name {
    color: var(--md-primary);
  }
  .none {
    margin: 0;
    padding: 4px 14px;
    color: var(--md-on-surface-variant);
  }
</style>
