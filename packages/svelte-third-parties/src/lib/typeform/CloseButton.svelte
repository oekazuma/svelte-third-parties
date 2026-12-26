<script lang="ts">
  let { onclick }: { onclick: () => void } = $props();
</script>

<button type="button" aria-label="Close" {onclick}>
  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m2 2 16 16M18 2 2 18" /></svg>
</button>

<style>
  button {
    position: absolute;
    z-index: 1;
    top: var(--top, 6px);
    right: var(--right, 8px);
    left: var(--left, auto);
    width: 24px;
    height: 24px;
    padding: 4px;
    border: 0;
    background: none;
    color: var(--color, #000);
    cursor: pointer;
  }

  button:focus-visible {
    outline: 2px solid #fff;
    box-shadow: 0 0 0 4px #1f1f1f;
  }

  svg {
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
    stroke-linecap: round;
  }
</style>
