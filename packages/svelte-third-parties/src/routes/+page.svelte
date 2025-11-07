<script lang="ts">
	import {
		GoogleAnalytics,
		GoogleTagManager,
		YouTubeEmbed,
		GoogleMapsEmbed,
		sendGAEvent,
		sendGTMEvent
	} from '$lib';

	function handleGAClick() {
		sendGAEvent({ event: 'buttonClicked', value: 'ga_test' });
		alert('GA Event sent!');
	}

	function handleGTMClick() {
		sendGTMEvent({ event: 'buttonClicked', value: 'gtm_test' });
		alert('GTM Event sent!');
	}
</script>

<svelte:head>
	<title>Svelte Third Parties - Demo</title>
</svelte:head>

<!-- Google Analytics & Tag Manager -->
<GoogleAnalytics gaId="G-XXXXXXXXXX" />
<GoogleTagManager gtmId="GTM-XXXXXXX" />

<div class="container">
	<h1>Svelte Third Parties Demo</h1>
	<p>This is a demonstration of the Svelte 5 version of third-party components.</p>

	<section>
		<h2>Google Analytics</h2>
		<p>Google Analytics is loaded on this page.</p>
		<button onclick={handleGAClick}>Send GA Event</button>
	</section>

	<section>
		<h2>Google Tag Manager</h2>
		<p>Google Tag Manager is loaded on this page.</p>
		<button onclick={handleGTMClick}>Send GTM Event</button>
	</section>

	<section>
		<h2>YouTube Embed</h2>
		<p>This YouTube video is embedded using lite-youtube-embed for better performance.</p>
		<YouTubeEmbed videoid="jNQXAC9IVRw" height={400} />
	</section>

	<section>
		<h2>Google Maps Embed</h2>
		<p>This is a Google Maps embed showing the Brooklyn Bridge.</p>
		<GoogleMapsEmbed
			apiKey="AIzaSyDummyKeyForDemo"
			height={400}
			width="100%"
			mode="place"
			q="Brooklyn+Bridge,New+York,NY"
		/>
	</section>
</div>

<style>
	.container {
		max-width: 1200px;
		margin: 0 auto;
		padding: 2rem;
		font-family: system-ui, -apple-system, sans-serif;
	}

	h1 {
		color: #ff3e00;
		font-size: 2.5rem;
		margin-bottom: 1rem;
	}

	h2 {
		color: #333;
		font-size: 1.75rem;
		margin-top: 2rem;
		margin-bottom: 0.5rem;
	}

	section {
		margin-bottom: 3rem;
		padding-bottom: 2rem;
		border-bottom: 1px solid #e0e0e0;
	}

	section:last-child {
		border-bottom: none;
	}

	p {
		color: #666;
		line-height: 1.6;
		margin-bottom: 1rem;
	}

	button {
		background-color: #ff3e00;
		color: white;
		border: none;
		padding: 0.75rem 1.5rem;
		font-size: 1rem;
		border-radius: 4px;
		cursor: pointer;
		transition: background-color 0.2s;
	}

	button:hover {
		background-color: #cc3200;
	}

	button:active {
		transform: scale(0.98);
	}
</style>