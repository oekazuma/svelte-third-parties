<script lang="ts">
  import SchedulingPage, { type SchedulingPageProps } from './SchedulingPage.svelte';

  interface Props extends SchedulingPageProps {
    /** For the element around the booking page. The class must be in global CSS. */
    class?: string;
    /** For the element around the booking page, which is 630 pixels high unless you set a `height`. */
    style?: string;
  }

  let { class: className = '', style, ...options }: Props = $props();
</script>

<div class="widget {className}" {style}>
  <SchedulingPage {...options} embedType="Inline" />
</div>

<style>
  /* `:where` lets a class of the page set the size */
  :where(.widget) {
    position: relative;
    min-width: 320px;
    height: 630px;
  }
</style>
