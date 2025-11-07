<script lang="ts">
	import { onMount } from 'svelte';
	import type { GAParams } from '../types/google.js';

	let { gaId, debugMode = false, dataLayerName = 'dataLayer', nonce }: GAParams = $props();

	let currDataLayerName = dataLayerName;

	onMount(() => {
		// Feature usage tracking for analytics
		if (typeof performance !== 'undefined' && performance.mark) {
			performance.mark('mark_feature_usage', {
				detail: {
					feature: 'svelte-third-parties-ga'
				}
			});
		}
	});
</script>

<svelte:head>
	<script id="_svelte-ga-init" {nonce}>
		window['{dataLayerName}'] = window['{dataLayerName}'] || [];
		function gtag() {
			window['{dataLayerName}'].push(arguments);
		}
		gtag('js', new Date());
		gtag('config', '{gaId}'{debugMode ? ", { 'debug_mode': true }" : ''});
	</script>
	<script id="_svelte-ga" src="https://www.googletagmanager.com/gtag/js?id={gaId}" {nonce}></script>
</svelte:head>
