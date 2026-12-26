<script lang="ts">
  import { tick } from 'svelte';
  import { PopupButton, SliderButton } from 'svelte-third-parties/typeform';

  let log = $state<string[]>([]);
  let clicks = $state(0);
  let popup = $state<PopupButton>();
  let late = $state<PopupButton>();
  let shown = $state(true);

  async function reopen() {
    late?.close();
    await tick();
    late?.open();
  }
</script>

<p>
  Answer <PopupButton
    id="abc"
    class="mine"
    buttonProps={{ onclick: () => clicks++, 'aria-describedby': 'hint' }}
    onReady={() => log.push('ready')}
    onSubmit={() => log.push('submit')}
    onClose={() => log.push('close')}>here</PopupButton
  >.
</p>
<form onsubmit={(event) => (event.preventDefault(), log.push('page submitted'))}>
  <PopupButton id="keep" size={80} keepSession>Keep</PopupButton>
  <PopupButton id="auto" width={500} height="400px" autoClose onClose={() => log.push('closed itself')}
    >Auto</PopupButton
  >
</form>
{#if shown}
  <PopupButton bind:this={late} id="late" autoClose={1000} onClose={() => log.push('late')}>Late</PopupButton>
{/if}
<PopupButton id="link" as="a" buttonProps={{ href: '#link' }}>Link</PopupButton>
<PopupButton id="text" as="span">Text</PopupButton>
<SliderButton id="right">Slide</SliderButton>
<SliderButton id="left" position="left" width={400}>Slide from the left</SliderButton>

<PopupButton bind:this={popup} id="mine" class="hidden">Not used</PopupButton>
<button onclick={() => popup?.open()}>Open mine</button>
<button onclick={() => (popup?.toggle(), setTimeout(() => popup?.close(), 800))}>Open for a moment</button>
<button onclick={reopen}>Open again</button>
<button onclick={() => (shown = false)}>Remove</button>

<output>{clicks} {log.join(' ')}</output>
<div style="height: 3000px"></div>
