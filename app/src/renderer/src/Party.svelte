<script lang="ts">
  // The party (P1 widget): each member's role, name in their class's colour. The game tells no health to addons'
  // group data (shared/group.ts), so none is shown.
  import { coloursFor, type Companion } from '../../shared/group'
  import { t } from '../../shared/i18n'

  let { group }: { group: Companion[] } = $props()
  const colours = $derived(coloursFor(group))
</script>

{#if group.length}
  <ul>
    {#each group as c (c.name)}
      <li><span class="role">{c.role ?? ''}</span><span class="name" style:color={colours.get(c.name)}>{c.name}</span></li>
    {/each}
  </ul>
{:else}
  <p class="none">{t('app.layout.noParty')}</p>
{/if}

<style>
  ul {
    margin: 0;
    padding: 0 14px;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 18px minmax(0, 1fr);
    gap: 8px;
    padding: 3px 0;
    font: var(--t-body);
  }
  .role {
    font: var(--t-small);
    line-height: 20px;
    color: var(--md-on-surface-variant);
    text-align: center;
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .none {
    margin: 0;
    padding: 4px 14px;
    color: var(--md-on-surface-variant);
  }
</style>
