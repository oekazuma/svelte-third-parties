<script lang="ts">
	import { onMount } from 'svelte';
	import { GoogleMapsEmbed as TPCGoogleMapEmbed } from 'third-party-capital';
	import type { GoogleMapsEmbedProps } from '../types/google.js';

	let {
		height,
		width,
		mode,
		apiKey,
		style,
		allowfullscreen,
		loading,
		q,
		id,
		center,
		zoom,
		maptype,
		language,
		region
	}: GoogleMapsEmbedProps = $props();

	const formattedProps = {
		height,
		width,
		mode,
		key: apiKey,
		style,
		allowfullscreen,
		loading,
		q,
		id,
		center,
		zoom,
		maptype,
		language,
		region
	};

	const { html } = TPCGoogleMapEmbed(formattedProps);

	onMount(() => {
		if (typeof performance !== 'undefined' && performance.mark) {
			performance.mark('mark_feature_usage', {
				detail: {
					feature: 'svelte-third-parties-GoogleMapsEmbed'
				}
			});
		}
	});
</script>

<div
	data-ntpc="GoogleMapsEmbed"
	style:height={height != null ? `${height}px` : 'auto'}
	style:width={width != null ? `${width}px` : 'auto'}
>
	{@html html}
</div>
