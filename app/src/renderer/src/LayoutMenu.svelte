<script lang="ts">
  // The layouts of the cockpit, at the top (P1): the one shown, and a menu to switch, make, copy, rename and delete them,
  // and to choose the one shown by itself in dungeons, raids and battlegrounds.
  import { fly } from 'svelte/transition'
  import { t } from '../../shared/i18n'
  import { cockpit, create, current, remove, rename, setDungeon, show } from './cockpit.svelte'
  import Glyph from './Glyph.svelte'

  let open = $state(false)
  let naming = $state(false)
  const shown = $derived(current())
  const ctrl = t('settings.keys.ctrl')

  function chosen(node: HTMLInputElement): void {
    node.focus()
    node.select()
  }
  function named(value: string | null): void {
    if (value !== null && shown) rename(shown.id, value)
    naming = false
  }
</script>

<svelte:window onclick={(e) => open && !(e.target as Element).closest?.('.layouts') && (e.target as Element).isConnected && ((open = false), (naming = false))} />

{#if cockpit.layouts && shown}
  <div class="layouts">
    <button class="chip" aria-haspopup="menu" aria-expanded={open} aria-label="{t('app.layout.menu')}: {shown.name}" title={cockpit.before ? t('app.layout.autoHint') : undefined} onclick={() => ((open = !open), (naming = false))}>
      <span class="name">{shown.name}</span>
      {#if cockpit.before}<small>{t('app.layout.auto')}</small>{/if}
      <Glyph name="menu" size={14} />
    </button>
    {#if open}
      <div class="menu" role="menu" in:fly={{ y: -6, duration: 150 }}>
        {#each cockpit.layouts.layouts as l, i (l.id)}
          <button class="item" role="menuitemradio" aria-checked={l.id === shown.id} onclick={() => ((open = false), show(l.id))}>
            <span class="tick">{#if l.id === shown.id}<Glyph name="check" size={14} />{/if}</span>{l.name}<span class="num">{i < 9 ? `${ctrl}+${i + 1}` : ''}</span>
          </button>
        {/each}
        <hr />
        {#if naming}
          <input class="field" value={shown.name} maxlength="24" aria-label={t('app.layout.nameField')} use:chosen onblur={(e) => named(e.currentTarget.value)} onkeydown={(e) => (e.key === 'Enter' ? named(e.currentTarget.value) : e.key === 'Escape' ? (e.stopPropagation(), named(null)) : undefined)} />
        {:else}
          <button class="item" role="menuitem" onclick={() => (naming = true)}>{t('app.layout.renameLayout', { name: shown.name })}</button>
        {/if}
        <button class="item" role="menuitem" onclick={() => (create(false), (naming = true))}>{t('app.layout.newLayout')}</button>
        <button class="item" role="menuitem" onclick={() => (create(true), (naming = true))}>{t('app.layout.copyLayout')}</button>
        <button class="item" role="menuitem" disabled={cockpit.layouts.layouts.length < 2} onclick={() => remove(shown.id)}>{t('app.layout.deleteLayout', { name: shown.name })}</button>
        <hr />
        <label class="item auto"><input type="checkbox" class="check" checked={cockpit.layouts.dungeonAuto} onchange={(e) => setDungeon(e.currentTarget.checked, cockpit.layouts!.dungeonLayout)} />{t('app.layout.dungeon')}</label>
        <select class="field pick" aria-label={t('app.layout.dungeon')} disabled={!cockpit.layouts.dungeonAuto} value={cockpit.layouts.dungeonLayout} onchange={(e) => setDungeon(true, e.currentTarget.value)}>
          {#each cockpit.layouts.layouts as l (l.id)}<option value={l.id}>{l.name}</option>{/each}
        </select>
        <p class="hint">{t('app.layout.dungeonHint')}</p>
      </div>
    {/if}
  </div>
{/if}

<style>
  .layouts {
    position: relative;
    flex: none;
    -webkit-app-region: no-drag;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 32px;
    max-width: 220px;
    padding: 0 12px 0 14px;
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
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  small {
    font: var(--t-small);
    color: var(--md-primary);
  }
  .menu {
    position: absolute;
    top: 40px;
    left: 0;
    z-index: 2500;
    width: 270px;
  }
  .item {
    gap: 8px;
  }
  .item:disabled {
    color: color-mix(in srgb, var(--md-on-surface) 38%, transparent);
    cursor: default;
  }
  .tick {
    display: grid;
    width: 14px;
    color: var(--md-primary);
  }
  .num {
    font: var(--t-small);
  }
  hr {
    margin: 6px 0;
    border: 0;
    border-top: 1px solid var(--md-outline-variant);
  }
  .field {
    display: block;
    width: calc(100% - 24px);
    margin: 4px 12px;
  }
  .auto {
    height: auto;
    min-height: 32px;
  }
  .hint {
    margin: 4px 12px 8px;
    white-space: normal;
    font: var(--t-small);
    color: var(--md-on-surface-variant);
  }
</style>
