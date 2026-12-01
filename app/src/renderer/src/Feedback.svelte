<script lang="ts">
  // Feedback: a small window over the app with the way to tell us something. Nothing here is
  // sent by the app: the player opens an issue on GitHub, filled with what the app adds about
  // itself, shown here first.
  import { onMount } from 'svelte'
  import { type FeedbackWay } from '../../shared/feedback'
  import { t } from '../../shared/i18n'
  import { inApp } from './web'

  let { details, onclose }: { details: string; onclose: () => void } = $props()
  // The browser's own dialog: it keeps the keyboard inside, closes on Escape, and dims what is under it.
  let dialog: HTMLDialogElement
  onMount(() => dialog.showModal())
  const open = (way: FeedbackWay): void => void window.twinmap.openFeedback(way, details)

  // Copying asks for a page the browser trusts: the app's window is one, a phone on the home network is not.
  const canCopy = !!navigator.clipboard
  let copied = $state<'details' | 'log' | null>(null)
  async function copy(what: 'details' | 'log'): Promise<void> {
    await navigator.clipboard.writeText(what === 'details' ? details : await window.twinmap.readLog())
    copied = what
  }
</script>

<dialog bind:this={dialog} class="surface" aria-labelledby="feedback-title" {onclose} onclick={(e) => e.target === dialog && dialog.close()}>
  <h1 id="feedback-title">{t('settings.feedback.title')}</h1>
  <p>{t('settings.feedback.intro')}</p>
  <div class="ways">
    <button class="btn filled" type="button" onclick={() => open('github')}>{t('settings.feedback.github')}</button>
  </div>
  <p class="dim">{t('settings.feedback.carries')} <button class="link" onclick={() => open('privacy')}>{t('settings.feedback.privacy')}</button></p>
  <h2>{t('settings.feedback.details')}</h2>
  <pre>{details}</pre>
  <p class="dim log">{canCopy ? t('settings.feedback.logCopy') : t('settings.feedback.log')}</p>
  <div class="foot">
    {#if canCopy}
      <button class="btn" onclick={() => copy('details')}>{copied === 'details' ? t('settings.feedback.copied') : t('settings.feedback.copyDetails')}</button>
      <button class="btn" onclick={() => copy('log')}>{copied === 'log' ? t('settings.feedback.copied') : t('settings.feedback.copyLog')}</button>
    {/if}
    {#if inApp}
      <button class="btn" onclick={() => void window.twinmap.openLogFolder()}>{t('settings.feedback.openLogFolder')}</button>
    {/if}
    <button class="btn" onclick={() => dialog.close()}>{t('settings.feedback.close')}</button>
  </div>
</dialog>

<style>
  dialog {
    width: min(480px, calc(100vw - 32px));
    max-height: calc(100vh - 32px);
    padding: 24px;
    border: 0;
    border-radius: var(--md-shape-xl);
    background: var(--md-surface-container-high);
    box-shadow: var(--md-elevation-3);
    overflow: auto;
    color: var(--text);
  }
  dialog::backdrop {
    background: color-mix(in srgb, var(--md-scrim) 32%, transparent);
  }
  h1 {
    margin: 0 0 12px;
    font: 400 24px/32px var(--font);
    color: var(--md-on-surface);
  }
  h2 {
    margin: 20px 0 8px;
    font: inherit;
    color: var(--text-dim);
  }
  p {
    margin: 0 0 12px;
  }
  .dim {
    color: var(--text-dim);
  }
  .log {
    margin: 12px 0 0;
  }
  .link {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: var(--gold);
    text-decoration: underline;
    cursor: pointer;
  }
  .ways {
    margin-bottom: 12px;
  }
  .ways,
  .foot {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .foot {
    justify-content: flex-end;
    margin-top: 16px;
  }
  pre {
    margin: 0;
    padding: 10px 12px;
    border: 1px solid var(--bronze-700);
    background: var(--stone-950);
    font: inherit;
    font-size: 0.9em;
    color: var(--text-dim);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    user-select: text;
  }
</style>
