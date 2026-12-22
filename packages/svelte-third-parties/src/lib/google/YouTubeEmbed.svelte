<script lang="ts">
  import 'lite-youtube-embed/src/lite-yt-embed.css';
  import { untrack } from 'svelte';
  import type { Action } from 'svelte/action';
  import type { HTMLAttributes } from 'svelte/elements';
  import { withSizes } from './css-size.js';
  import { loadLiteYouTube } from './lite-youtube.js';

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
    /** Makes `getYTPlayer()` of the `<lite-youtube>` element return the player of the YouTube IFrame Player API. */
    'js-api'?: boolean;
  }

  let { videoid, playlabel, params, width, height, style, 'js-api': jsApi, ...rest }: Props = $props();

  const id = $derived(encodeURIComponent(videoid));
  const poster = $derived(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
  // The poster comes first, so that a `background-image` in `style` replaces it.
  const css = $derived(
    withSizes([`background-image: url("${poster}")`, style].filter(Boolean).join('; '), {
      width,
      height,
      'max-width': width
    })
  );

  // An action rather than `{@attach}`, which needs Svelte 5.29.
  const load: Action<HTMLElement & { upgradePosterImage?: () => void }> = (element) => {
    loadLiteYouTube(element).then(() => {
      // lite-youtube looks for a sharper poster only when it has set the first one itself.
      if (element.style.backgroundImage.includes(poster)) element.upgradePosterImage?.();
    });
  };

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
{#key [videoid, playlabel, params, style, jsApi]}
  {@const initialCss = untrack(() => css)}
  <lite-youtube
    use:load
    use:restyle={css}
    {...rest}
    {videoid}
    {playlabel}
    {params}
    js-api={jsApi || undefined}
    data-title={rest.title}
    style={initialCss}
  >
    <!-- lite-youtube turns the link into a button -->
    <a href="https://www.youtube.com/watch?v={id}" class="lyt-playbtn">
      <span class="lyt-visually-hidden">{playlabel || 'Play'}</span>
    </a>
  </lite-youtube>
{/key}
