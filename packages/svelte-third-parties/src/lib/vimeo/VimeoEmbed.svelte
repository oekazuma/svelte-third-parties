<script lang="ts">
  import { onMount, tick } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { withSizes } from '../css-size.js';
  import {
    createPlayer,
    fetchVideo,
    getEventName,
    listen,
    send,
    type VimeoPlayer,
    type VimeoPlayerEvents,
    type VimeoVideo
  } from './player.js';
  import { getVimeoUrls } from './vimeo-url.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** Vimeo video ID. */
    videoid: string | number;
    /** Accessible name of the play button. */
    playlabel?: string;
    /** [Player parameters](https://help.vimeo.com/hc/en-us/articles/12426260232977) as a query string. An unlisted video needs its hash as `h`. */
    params?: string;
    /** URL of an image to show instead of the thumbnail from Vimeo. */
    poster?: string;
    /** Title of the iframe. The title of the video by default. */
    title?: string;
    /** A number is used as pixels, a string such as `100%` as is. */
    width?: number | string;
    /** A number is used as pixels, a string such as `100%` as is. */
    height?: number | string;
    class?: string;
    style?: string;
    /** Handlers for the events of the Vimeo Player SDK, such as `ended`. */
    events?: VimeoPlayerEvents;
  }

  let {
    videoid,
    playlabel = 'Play',
    params,
    poster,
    title,
    width,
    height,
    class: className = '',
    style,
    events,
    ...rest
  }: Props = $props();

  const urls = $derived(getVimeoUrls(videoid, params));
  const src = $derived(urls.player);
  // A new object for each change of the URL, so a click does not count again when the same video comes back later.
  const current = $derived({ src });

  let root: HTMLElement;
  let iframe = $state.raw<HTMLIFrameElement>();
  let player: VimeoPlayer | undefined;
  let video = $state.raw<VimeoVideo>();
  let mounted = $state(false);
  let approached = $state(false);

  // They hold what they are about, so another video starts from the beginning.
  let activatedVideo = $state.raw<object>();
  let readyIframe = $state.raw<HTMLIFrameElement>();
  let listeningIframe = $state.raw<HTMLIFrameElement>();
  let startedIframe: HTMLIFrameElement | undefined;

  const image = $derived(poster ?? video?.thumbnail_url);
  const activated = $derived(activatedVideo === current);
  const ready = $derived(!!iframe && readyIframe === iframe && (!events || listeningIframe === iframe));
  // On iPhone and iPad a video that the page starts is often muted, also when a tap on the page made it do so.
  // The visitor has to tap the player itself, so it loads ahead of the tap and then takes the place of the button.
  const prepared = $derived(mounted && navigator.vendor.includes('Apple') && navigator.maxTouchPoints > 0);
  const shown = $derived(activated || (prepared && ready));

  onMount(() => {
    mounted = true;
    for (const type of ['pointerover', 'focusin']) {
      root.addEventListener(type, () => (approached = true), { once: true });
    }
  });

  $effect(() => {
    video = undefined;
    if (poster !== undefined) return;
    const controller = new AbortController();
    fetchVideo(urls.page, root.clientWidth * devicePixelRatio, controller.signal).then(
      (result) => (video = result),
      // The video may be private or may not exist. The player tells the visitor.
      () => {}
    );
    return () => controller.abort();
  });

  $effect(() => {
    const element = iframe;
    if (!element || !events) return;
    const handlers = events;
    let removed = false;
    let remove: (() => void) | undefined;

    connect(element)
      .then(async (player) => {
        await player.ready();
        if (!removed) remove = listen(player, handlers);
      })
      .catch((error: unknown) => {
        // A content blocker may stop the SDK. The video can still play, only without events.
        if (!removed) console.warn('svelte-third-parties: the Vimeo player API is not available', error);
      })
      .finally(() => {
        if (!removed) listeningIframe = element;
      });

    return () => {
      removed = true;
      remove?.();
    };
  });

  // `ready` waits for the handlers too, so that they get the first events.
  $effect(() => {
    if (!iframe || !activated || !ready || startedIframe === iframe) return;
    startedIframe = iframe;
    send(iframe, 'play');
  });

  $effect(() => {
    if (!iframe) return;
    return () => {
      player?.destroy();
      player = undefined;
    };
  });

  async function connect(element: HTMLIFrameElement) {
    return (player = await createPlayer(element));
  }

  async function onclick() {
    activatedVideo = current;
    await tick();
    iframe?.focus();
  }

  function onmessage(event: MessageEvent) {
    if (!iframe || event.source !== iframe.contentWindow) return;
    const name = getEventName(event);
    if (name === 'ready') {
      readyIframe = iframe;
      send(iframe, 'addEventListener', 'play');
    }
    if (name === 'play') startedIframe = iframe;
  }

  /** Starts the video, if the visitor has not done so yet, and returns the [player](https://github.com/vimeo/player.js#methods). */
  // oxlint-disable-next-line typescript/no-explicit-any
  export async function getPlayer(): Promise<any> {
    const requested = current;
    activatedVideo = requested;
    await tick();
    if (!iframe || requested !== current) throw new Error('svelte-third-parties: the Vimeo video has changed');
    return connect(iframe);
  }
</script>

<svelte:window {onmessage} />

<svelte:head>
  {#if approached}
    <link rel="preconnect" href="https://player.vimeo.com" />
    <link rel="preconnect" href="https://f.vimeocdn.com" />
  {/if}
</svelte:head>

<div {...rest} bind:this={root} class="embed {className}" style={withSizes(style, { width, height })}>
  {#if activated || prepared}
    {#key src}
      <iframe
        bind:this={iframe}
        {src}
        title={title ?? video?.title ?? playlabel}
        inert={!shown}
        loading={activated ? 'eager' : 'lazy'}
        allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
      ></iframe>
    {/key}
  {/if}

  {#if !shown}
    {#if image}<img src={image} alt="" loading="lazy" decoding="async" />{/if}
    {#if mounted}
      <button type="button" class="play" aria-label={playlabel} {onclick}></button>
    {:else}
      <a href={urls.page} rel="external" class="play" aria-label={playlabel}></a>
    {/if}
  {/if}
</div>

<style>
  .embed {
    position: relative;
    aspect-ratio: 16 / 9;
    max-width: 100%;
    overflow: hidden;
    background: #000;
  }

  .embed > * {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border: 0;
  }

  img {
    object-fit: cover;
  }

  .play {
    display: grid;
    place-items: center;
    padding: 0;
    background: none;
    cursor: pointer;
  }

  .play::before,
  .play::after {
    grid-area: 1 / 1;
    content: '';
  }

  .play::before {
    width: 65px;
    height: 40px;
    border-radius: 5px;
    background: rgb(23 35 34 / 75%);
    transition: background 0.2s;
  }

  .play::after {
    width: 18px;
    height: 20px;
    background: #fff;
    clip-path: polygon(0 0, 100% 50%, 0 100%);
  }

  .play:hover::before,
  .play:focus-visible::before {
    background: #00adef;
  }

  .play:focus-visible {
    outline: 3px solid #fff;
    outline-offset: -6px;
  }
</style>
