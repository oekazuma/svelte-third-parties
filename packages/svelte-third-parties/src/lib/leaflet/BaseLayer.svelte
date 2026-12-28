<script lang="ts">
  import ControlledLayer, { type ControlledLayerProps } from './ControlledLayer.svelte';

  let props: ControlledLayerProps = $props();
</script>

<ControlledLayer {...props} add="addBaseLayer" />
