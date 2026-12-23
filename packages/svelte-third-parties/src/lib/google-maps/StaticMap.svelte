<script lang="ts">
  import type { HTMLImgAttributes } from 'svelte/elements';

  interface Props extends Omit<HTMLImgAttributes, 'src'> {
    /** URL of the image, from `createStaticMapsUrl`. */
    url: string;
    /** Defaults to `Google Maps`. Say what the map shows. */
    alt?: string;
  }

  let { url, alt = 'Google Maps', loading = 'lazy', width = '100%', ...rest }: Props = $props();
</script>

<!-- svelte:element: for an <img> with spread attributes Svelte renders inline `onload` handlers, which a strict CSP blocks. -->
<!-- referrerpolicy: API key restrictions need the referrer even when the page itself sends none. -->
<svelte:element
  this={"img"}
  referrerpolicy="strict-origin-when-cross-origin"
  {...rest}
  {alt}
  {loading}
  {width}
  src={url}
/>
