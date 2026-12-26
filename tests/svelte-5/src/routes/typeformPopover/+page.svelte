<script lang="ts">
  import { page } from '$app/state';
  import { Popover, PopupButton, Sidetab, SliderButton } from 'svelte-third-parties/typeform';

  let log = $state<string[]>([]);
  let popover = $state<Popover>();
  let shown = $state(true);
  let first = $state('first');

  const params = page.url.searchParams;
  const kind = params.get('kind');
  const respect = params.get('respect') as 'all' | 'same' | null;
  let opening = $state({
    open: (params.get('open') ?? undefined) as 'load' | 'exit' | 'scroll' | 'time' | undefined,
    openValue: params.has('value') ? Number(params.get('value')) : undefined,
    preventReopenOnClose: params.has('prevent'),
    respectOpenModals: respect ?? undefined
  });
  const onClose = () => log.push('close');
</script>

<label>Page <input /></label>
<button onclick={() => popover?.open()}>Open it</button>
<button onclick={() => (opening = { ...opening })}>New props</button>
<button onclick={() => (shown = false)}>Remove</button>
<button onclick={() => (first = 'other')}>Other form</button>

{#if !shown}
  <p>Removed</p>
{:else if kind === 'popover'}
  <Popover id="abc" notificationDays={7} {...opening} {onClose} />
{:else if kind === 'sidetab'}
  <Sidetab id="abc" {...opening} {onClose} />
{:else if kind === 'popup'}
  <PopupButton id="abc" {...opening} {onClose} />
{:else if kind === 'slider'}
  <SliderButton id="abc" {...opening} {onClose}>Slide</SliderButton>
{:else if kind === 'two'}
  <Popover id={first} open="load" autoClose={1000} {onClose} />
  <Sidetab id={params.get('id')!} {...opening} {onClose} />
{:else if params.has('custom')}
  <Popover
    bind:this={popover}
    id="abc"
    width={300}
    height="200px"
    buttonColor={params.get('custom')!}
    buttonProps={{ 'aria-label': 'Ask us', class: 'mine', onclick: () => log.push('click') }}
    customIcon="/icon.svg"
    keepSession
    enableSandbox
    notificationDays={7}
    tooltip="<b>Hi</b>"
    {onClose}
  />
  <Sidetab
    id="tab"
    width={300}
    height={200}
    top={40}
    buttonText="Feedback"
    buttonColor="#ffee00"
    buttonTextColor="rgb(1, 2, 3)"
    buttonTextSize={14}
    buttonWidth={30}
    buttonHeight={120}
    buttonAlign="top"
    autoClose
    {onClose}
  >
    {#snippet customIcon()}<i>!</i>{/snippet}
  </Sidetab>
{:else}
  <Popover
    bind:this={popover}
    id="abc"
    notificationDays={7}
    onReady={() => log.push('ready')}
    onSubmit={() => log.push('submit')}
    {onClose}
  >
    {#snippet tooltip()}Any <b>questions</b>?{/snippet}
  </Popover>
  <Sidetab id="tab" {onClose} />
{/if}

<output>{log.join(' ')}</output>
<div style="height: 3000px"></div>
