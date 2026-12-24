<script lang="ts">
  import { PopupButton, PopupModal, PopupWidget } from 'svelte-third-parties/calendly';

  const url = 'https://calendly.com/you/30min';
  const prefill = { name: 'Ada' };
  let open = $state(false);
  let bound = $state(false);
  let closed = $state(0);
  let clicks = $state(0);
</script>

<p>Book <PopupButton {url} {prefill} text="here" class="mine" onclick={() => clicks++} />.</p>
<PopupWidget {url} text="Talk to us" color="#123456" textColor="#fedcba" branding iframeTitle="Our calendar" />

<button onclick={() => (open = true)}>Open mine</button>
<PopupModal
  {url}
  {open}
  onModalClose={() => {
    open = false;
    closed++;
  }}
/>

<button
  onclick={() => {
    bound = true;
    setTimeout(() => (bound = false), 1000);
  }}>Open for a moment</button
>
<PopupModal {url} bind:open={bound} onModalClose={() => closed++} />

<output>{open} {bound} {closed} {clicks}</output>
<div style="height: 3000px"></div>
