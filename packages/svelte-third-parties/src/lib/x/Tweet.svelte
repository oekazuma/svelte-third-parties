<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { whenNear } from '../load-script.js';
  import { loadWidgets, type Widgets } from './widgets.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'children'> {
    /** The number at the end of the URL of the post. As a string, because it is too large for a number. */
    id: string;
    theme?: 'light' | 'dark';
    /** `none` leaves out the post that this one answers. */
    conversation?: 'none';
    /** `hidden` leaves out photos, videos and link previews. */
    cards?: 'hidden';
    align?: 'left' | 'center' | 'right';
    /** Maximum width in pixels, from 250 to 550. */
    width?: number;
    /** Language code for the texts around the post. */
    lang?: string;
    /** Asks X not to use the visit for personalized suggestions and ads. */
    dnt?: boolean;
    /** CSP nonce for the script element. */
    nonce?: string;
    /** Takes the place of the post until it has loaded, and when it cannot be shown. A link to the post by default. */
    fallback?: Snippet;
    /** Runs when the post is there. */
    onLoad?: () => void;
    /** Runs when the script fails to load, and when the post does not exist or is not public. */
    onError?: (error: Error) => void;
    class?: string;
  }

  let {
    id,
    theme,
    conversation,
    cards,
    align,
    width,
    lang,
    dnt = true,
    nonce,
    fallback,
    onLoad,
    onError,
    class: className = '',
    ...rest
  }: Props = $props();

  let element: HTMLElement;
  let widgets = $state.raw<Widgets>();
  let status = $state<'loading' | 'shown' | 'failed'>('loading');

  const url = $derived(`https://x.com/i/status/${id}`);
  // As text, because all props count as changed when the page spreads a new object with the same values
  const post = $derived(JSON.stringify([id, { theme, conversation, cards, align, width, lang, dnt }]));

  function fail(reason: string) {
    status = 'failed';
    onError?.(new Error(`svelte-third-parties: ${reason}`));
  }

  onMount(() => {
    let removed = false;
    const stop = whenNear(element, () => {
      loadWidgets(nonce).then(
        (result) => {
          if (!removed) widgets = result;
        },
        () => {
          if (!removed) fail('the script of X failed to load');
        }
      );
    });
    return () => {
      removed = true;
      stop();
    };
  });

  /** Each post gets an element of its own, because X cannot remove or change one. */
  function draw(target: HTMLElement) {
    let removed = false;
    const [id, options] = JSON.parse(post);
    status = 'loading';

    // The promise of X stays open for an ID that is no number
    const drawn = /^\d+$/.test(id) ? widgets!.createTweet(id, target, options) : Promise.resolve(undefined);
    drawn
      .catch(() => undefined)
      .then((tweet) => {
        if (removed) return;
        if (!tweet) return fail(`there is no public post with the ID ${id}`);
        status = 'shown';
        onLoad?.();
      });
    return { destroy: () => void (removed = true) };
  }
</script>

<div {...rest} bind:this={element} class={className} class:tweet-loading={status === 'loading'}>
  {#if widgets}
    {#key post}
      <div use:draw></div>
    {/key}
  {/if}
  {#if status !== 'shown'}
    {#if fallback}
      {@render fallback()}
    {:else}
      <a href={url} rel="external">{url}</a>
    {/if}
  {/if}
</div>

<style>
  /* The height of a short post. `:where` lets a class of the page set another one. */
  :where(.tweet-loading) {
    min-height: 225px;
  }
</style>
