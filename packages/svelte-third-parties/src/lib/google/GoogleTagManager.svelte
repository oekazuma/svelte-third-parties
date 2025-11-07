<script lang="ts">
	import { onMount } from 'svelte';
	import type { GTMParams } from '../types/google.js';

	let {
		gtmId,
		gtmScriptUrl,
		dataLayerName = 'dataLayer',
		auth,
		preview,
		dataLayer,
		nonce
	}: GTMParams = $props();

	const scriptUrl = new URL(gtmScriptUrl || 'https://www.googletagmanager.com/gtm.js');
	if (gtmId) {
		scriptUrl.searchParams.set('id', gtmId);
	}
	if (dataLayerName !== 'dataLayer') {
		scriptUrl.searchParams.set('l', dataLayerName);
	}
	if (auth) {
		scriptUrl.searchParams.set('gtm_auth', auth);
	}
	if (preview) {
		scriptUrl.searchParams.set('gtm_preview', preview);
		scriptUrl.searchParams.set('gtm_cookies_win', 'x');
	}

	onMount(() => {
		// Feature usage tracking
		if (typeof performance !== 'undefined' && performance.mark) {
			performance.mark('mark_feature_usage', {
				detail: {
					feature: 'svelte-third-parties-gtm'
				}
			});
		}
	});
</script>

<svelte:head>
	<script id="_svelte-gtm-init" {nonce}>
		(function (w, l) {
			w[l] = w[l] || [];
			w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
			{dataLayer ? `w[l].push(${JSON.stringify(dataLayer)})` : ''}
		})(window, '{dataLayerName}');
	</script>
	<script id="_svelte-gtm" data-ntpc="GTM" src={scriptUrl.href} {nonce}></script>
</svelte:head>
