<script lang="ts">
  import 'lite-youtube-embed/src/lite-yt-embed.css';
  import { untrack } from 'svelte';
  import type { Action } from 'svelte/action';
  import type { HTMLAttributes } from 'svelte/elements';
  import { withSizes } from './css-size.js';

  interface Props extends HTMLAttributes<HTMLElement> {
    /** YouTube video ID. */
    videoid: string;
    /** Visually hidden label of the play button. */
    playlabel?: string;
    /** [Player parameters](https://developers.google.com/youtube/player_parameters#Parameters) as a query string. */
    params?: string;
    /** A number is used as pixels, a string such as `100%` as is. */
    width?: number | string;
    /** A number is used as pixels, a string such as `100%` as is. */
    height?: number | string;
    style?: string;
  }

  let { videoid, playlabel, params, width, height, style, ...rest }: Props = $props();

  const css = $derived(withSizes(style, { width, height, 'max-width': width }));

  // An action rather than `{@attach}`, which needs Svelte 5.29.
  function load(element: HTMLElement) {
    // Imported on the client only, because the module extends `HTMLElement` as soon as it is evaluated.
    // @ts-expect-error the package has no type definitions
    import('lite-youtube-embed').then(() => {
      // Safari leaves elements cloned from a template before the definition without a registry and never upgrades them.
      customElements.initialize?.(element);
    });
  }

  // lite-youtube writes its poster into `style`, so Svelte must not rewrite the attribute.
  const restyle: Action<HTMLElement, string | undefined> = (element) => ({
    update(css) {
      const poster = element.style.backgroundImage;
      element.style.cssText = css ?? '';
      element.style.backgroundImage = poster;
    }
  });
</script>

<!-- lite-youtube reads its attributes once, so changes need a new element -->
{#key [videoid, playlabel, params, style]}
  {@const initialCss = untrack(() => css)}
  <lite-youtube
    use:load
    use:restyle={css}
    {...rest}
    {videoid}
    {playlabel}
    {params}
    data-title={rest.title}
    style={initialCss}
  ></lite-youtube>
{/key}
