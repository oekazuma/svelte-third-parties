<script lang="ts">
  import { page } from '$app/state';
  import { Widget } from 'svelte-third-parties/typeform';

  // `?set=…` picks the props of a test
  const SETS = {
    resize: { autoResize: '300,600' },
    phone: { forceTouch: true },
    phoneKeep: { forceTouch: true, keepSession: true },
    phoneInline: { forceTouch: true, inlineOnMobile: true },
    full: { fullScreen: true },
    focus: { autoFocus: true },
    ending: { onEndingButtonClick: () => log.push('ending') },
    ga: { shareGaInstance: true },
    self: { redirectTarget: '_self' },
    touch: { id: 'https://form.typeform.com/to/abc?force-touch=true' },
    noTouch: { id: 'https://form.typeform.com/to/abc?force-touch=true', forceTouch: false },
    moved: { id: 'https://you.typeform.com/to/abc' }
  } as const;

  let log = $state<string[]>([]);
  let user = $state({ name: 'Ada' });
  let renders = $state(0);
  let shown = $state(true);
  let widget = $state<Widget>();

  const set = $derived(SETS[page.url.searchParams.get('set') as keyof typeof SETS]);
  const report = (name: string) => (data?: object) => log.push(`${name} ${JSON.stringify(data)}`);
</script>

<h1>Forms</h1>
<button onclick={() => (user = { ...user })}>Same name</button>
<button onclick={() => (user = { name: 'Grace' })}>Change name</button>
<button onclick={() => (user = { name: 'Ada' })}>Former name</button>
<button onclick={() => renders++}>Change handler</button>
<button onclick={() => (shown = false)}>Remove</button>
<button onclick={() => widget?.refresh()}>Refresh</button>
<button onclick={() => widget?.focus()}>Focus</button>
<output>{log.join('\n')}</output>

{#if shown}
  <Widget
    bind:this={widget}
    id="abc"
    hidden={{ ...user }}
    iframeProps={{ title: 'Survey' }}
    class="survey"
    style="height: 400px"
    onReady={report('ready')}
    onStarted={report('started')}
    onSubmit={(data) => log.push(`submit ${renders} ${JSON.stringify(data)}`)}
    onQuestionChanged={report('question')}
    onHeightChanged={report('height')}
    onDuplicateDetected={report('duplicate')}
    onClose={report('close')}
    {...set}
  />
{/if}

<div style="height: 6000px"></div>
<Widget id="later" />
<Widget id="now" lazy={false} width={300} height="200" />
