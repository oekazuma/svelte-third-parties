<script lang="ts">
  import { onMount, untrack, type Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { withSizes } from '../css-size.js';
  import { whenNear } from '../load-script.js';
  import { getInstagramUrls, INSTAGRAM_ORIGIN } from './instagram-url.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** Address of a public post, reel or profile, with `https://`. */
    url: string;
    /** Shows the text of the post as well. */
    captioned?: boolean;
    /** A number is used as pixels, a string such as `100%` as is. The post is up to 540 pixels wide by default. */
    width?: number | string;
    /** The post scrolls in it. By default the element is as high as the post. */
    height?: number | string;
    /** Text of the link that takes the place of the post until it has loaded, and when it cannot be shown. */
    linkText?: string;
    /** Takes the place of the link. */
    fallback?: Snippet;
    /** Title of the iframe. */
    title?: string;
    /** Runs when the post is there. */
    onLoad?: () => void;
    /** Runs when Instagram does not show the post, for example because it is gone, not public or blocked. */
    onError?: (error: Error) => void;
    class?: string;
    style?: string;
  }

  let {
    url,
    captioned = false,
    width,
    height,
    linkText = 'View post on Instagram',
    fallback,
    title = 'Instagram post',
    onLoad,
    onError,
    class: className = '',
    style,
    ...rest
  }: Props = $props();

  let element: HTMLElement;
  let near = $state(false);
  let status = $state<'loading' | 'shown' | 'failed'>('loading');
  let postHeight = $state<number>();

  const urls = $derived(getInstagramUrls(url, captioned));
  const src = $derived(urls.embed);
  const refused = $derived(src ? undefined : url);

  onMount(() => whenNear(element, () => (near = true)));

  function fail() {
    status = 'failed';
    onError?.(new Error(`svelte-third-parties: Instagram does not show ${url}`));
  }

  $effect(() => {
    if (near && refused !== undefined) untrack(fail);
  });

  /** Instagram reports the height of what it shows, and nothing for a post that is gone. */
  function watch(iframe: HTMLIFrameElement) {
    let answered = false;
    status = 'loading';
    postHeight = undefined;

    const giveUp = () => {
      if (!answered && status === 'loading') fail();
    };
    // Safari and Firefox tell nothing when something blocks the address. A post that comes later is still shown.
    let timer = setTimeout(giveUp, 10_000);
    const onload = () => {
      clearTimeout(timer);
      // In Safari and Firefox the messages can come after this event
      timer = setTimeout(giveUp, 3000);
    };

    function onmessage({ source, origin, data }: MessageEvent) {
      if (source !== iframe.contentWindow || origin !== INSTAGRAM_ORIGIN) return;
      let message;
      try {
        message = JSON.parse(data);
      } catch {
        return;
      }
      const height = message?.type === 'MEASURE' && message.details?.height;
      if (typeof height !== 'number') return;
      answered = true;
      // A profile first reports 0, and in Chromium its height only when it is on the screen
      if (height <= 0) return;
      postHeight = height;
      if (status === 'shown') return;
      status = 'shown';
      onLoad?.();
    }

    window.addEventListener('message', onmessage);
    iframe.addEventListener('load', onload);
    return {
      destroy() {
        clearTimeout(timer);
        window.removeEventListener('message', onmessage);
      }
    };
  }
</script>

<div
  {...rest}
  bind:this={element}
  class="instagram-embed {className}"
  class:sized={width !== undefined}
  class:reserved={src && status === 'loading' && height === undefined}
  style={withSizes(style, { width, height })}
>
  {#if near && src}
    <!-- A new iframe for another post, because a new `src` would add an entry to the history. -->
    {#key src}
      <iframe
        use:watch
        {src}
        {title}
        class:shown={status === 'shown'}
        inert={status !== 'shown'}
        style:height={postHeight && `${postHeight}px`}
        scrolling="no"
        allowfullscreen
      ></iframe>
    {/key}
  {/if}
  {#if !src || status !== 'shown'}
    {#if fallback}
      {@render fallback()}
    {:else}
      <a href={urls.page} rel="external">{linkText}</a>
    {/if}
  {/if}
</div>

<style>
  /* `:where` lets a class of the page set another size */
  :where(.instagram-embed) {
    position: relative;
    display: flow-root;
    max-width: 540px;
    overflow: auto;
  }

  :where(.sized) {
    max-width: 100%;
  }

  /* A photo or video of 4:5 between the bars of Instagram, which are 208 pixels high together, in a border of 1 pixel. */
  .reserved::before {
    content: '';
    float: left;
    padding-bottom: calc(125% + 207.5px);
  }

  iframe {
    display: block;
    width: calc(100% - 2px);
    border: 1px solid #dbdbdb;
    border-radius: 3px;
  }

  /* Not `visibility: hidden`, with which Chromium does not draw the frame, and a profile then reports no height */
  iframe:not(.shown) {
    position: absolute;
    height: calc(100% - 2px);
    opacity: 0;
    pointer-events: none;
  }
</style>
