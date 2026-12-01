<script lang="ts">
  // Experience (P1 widget): the level and how far through it, the experience in numbers, and the bar: bordered, a tick at
  // every twentieth, the rested part after the filled one. Resized, the bar takes the height it is given.
  import { num, t } from '../../shared/i18n'

  let { level, xp, max, percent, rested }: { level: number | undefined; xp: number | undefined; max: number | undefined; percent: number | null; rested: number } = $props()
</script>

{#if level === undefined}
  <p class="none">{t('app.panel.emptyExperience')}</p>
{:else}
  <div class="xpw">
    <p>
      <span>{percent !== null ? t('app.panel.levelPercent', { level, percent: Math.floor(percent) }) : t('app.panel.level', { level })}</span>
      {#if percent !== null && xp !== undefined && max !== undefined}<span class="dim">{t('app.panel.xp', { xp: num(xp), max: num(max) })}</span>{/if}
    </p>
    {#if percent !== null}
      <div class="bar" role="progressbar" aria-label={t('app.panel.experience')} aria-valuenow={Math.floor(percent)} style:--v="{percent}%" style:--rest="{rested}%"></div>
    {/if}
  </div>
{/if}

<style>
  .xpw {
    display: flex;
    flex-direction: column;
    gap: 6px;
    height: 100%;
    padding: 0 14px 4px;
  }
  p {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin: 0;
    font: var(--t-body);
    white-space: nowrap;
  }
  .dim {
    color: var(--md-on-surface-variant);
  }
  /* The bar: an outline, the filled part in the game's purple, the rested part after it, a tick at every 5%. */
  .bar {
    position: relative;
    flex: 1;
    min-height: 12px;
    overflow: hidden;
    border: 1px solid var(--md-outline);
    border-radius: var(--md-shape-xs);
    background: var(--md-surface-container-highest);
  }
  .bar::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: var(--v, 0%);
    background: var(--xp-top);
  }
  .bar::after {
    content: '';
    position: absolute;
    inset: 0;
    background:
      repeating-linear-gradient(90deg, transparent 0 calc(5% - 1px), color-mix(in srgb, var(--md-surface) 70%, transparent) calc(5% - 1px) 5%),
      linear-gradient(var(--rested), var(--rested)) var(--v, 0%) 0 / var(--rest, 0%) 100% no-repeat;
  }
  .none {
    margin: 0;
    padding: 4px 14px;
    color: var(--md-on-surface-variant);
  }
</style>
