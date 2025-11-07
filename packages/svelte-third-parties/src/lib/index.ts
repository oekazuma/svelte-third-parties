// Google Third-Parties
export { default as GoogleAnalytics } from './google/GoogleAnalytics.svelte';
export { default as GoogleTagManager } from './google/GoogleTagManager.svelte';
export { default as YouTubeEmbed } from './google/YouTubeEmbed.svelte';
export { default as GoogleMapsEmbed } from './google/GoogleMapsEmbed.svelte';

// Google Functions
export { sendGAEvent } from './google/ga.js';
export { sendGTMEvent } from './google/gtm.js';

// Types
export type {
	GAParams,
	GTMParams,
	GoogleMapsEmbedProps,
	YouTubeEmbedProps
} from './types/google.js';
