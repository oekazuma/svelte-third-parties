<script lang="ts">
	import { onMount } from 'svelte';
	import { YouTubeEmbed as TPCYouTubeEmbed } from 'third-party-capital';
	import type { YouTubeEmbedProps } from '../types/google.js';

	let { height, width, videoid, playlabel, params, style }: YouTubeEmbedProps = $props();

	const result = TPCYouTubeEmbed({
		height,
		width,
		videoid,
		playlabel,
		params,
		style
	});

	const { html, scripts, stylesheets } = result as {
		html: string;
		scripts?: Array<{ url: string; strategy: string }>;
		stylesheets?: Array<string>;
	};

	onMount(() => {
		if (typeof performance !== 'undefined' && performance.mark) {
			performance.mark('mark_feature_usage', {
				detail: {
					feature: 'svelte-third-parties-YouTubeEmbed'
				}
			});
		}
	});
</script>

<svelte:head>
	{#if stylesheets}
		{#each stylesheets as stylesheet}
			<link rel="stylesheet" href={stylesheet} />
		{/each}
	{/if}
	{#if scripts}
		{#each scripts as script}
			{#if script.strategy === 'server'}
				<script src={script.url}></script>
			{/if}
		{/each}
	{/if}
</svelte:head>

<div
	data-ntpc="YouTubeEmbed"
	style:height={height != null ? `${height}px` : 'auto'}
	style:width={width != null ? `${width}px` : 'auto'}
>
	{@html html}
</div>

{#if scripts}
	{#each scripts as script}
		{#if script.strategy === 'client'}
			<svelte:element this={'script'} src={script.url}></svelte:element>
		{/if}
	{/each}
{/if}
