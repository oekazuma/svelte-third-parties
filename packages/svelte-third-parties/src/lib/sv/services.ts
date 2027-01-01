interface Field {
  prop: string;
  question: string;
  placeholder: string;
  /** Filled in, and left out of the tag when it stays as it is. */
  default?: string;
  url?: boolean;
}

export interface Service {
  /** Also the name of the section in the README. */
  label: string;
  /** Entry point of this package. */
  from: string;
  component: string;
  /** Questions, by the name of the option. The first value tells whether the project has the service already. */
  fields: Record<string, Field>;
  regions?: { option: string; hosts: Record<string, string> };
  /** Attributes that follow the region. */
  settings?: (host: string, isKit: boolean) => string;
  /** What SvelteKit needs to count a navigation: a function of the entry point, and the code that calls it. */
  navigation?: { uses: string; code: string };
  /** Package that the project needs beside this one. */
  peer?: 'posthog-js' | 'mixpanel-browser';
}

export const services: Record<string, Service> = {
  'google-analytics': {
    label: 'Google Analytics',
    from: 'google',
    component: 'GoogleAnalytics',
    fields: { gaId: { prop: 'gaId', question: 'measurement ID', placeholder: 'G-XXXXXXXXXX' } }
  },
  'google-tag-manager': {
    label: 'Google Tag Manager',
    from: 'google',
    component: 'GoogleTagManager',
    fields: { gtmId: { prop: 'gtmId', question: 'container ID', placeholder: 'GTM-XXXXXXX' } }
  },
  'meta-pixel': {
    label: 'Meta Pixel',
    from: 'meta',
    component: 'MetaPixel',
    fields: { metaPixelId: { prop: 'pixelId', question: 'pixel ID', placeholder: '1234567890' } }
  },
  'tiktok-pixel': {
    label: 'TikTok Pixel',
    from: 'tiktok',
    component: 'TikTokPixel',
    fields: { tiktokPixelId: { prop: 'pixelId', question: 'pixel ID', placeholder: 'ABC123' } }
  },
  plausible: {
    label: 'Plausible',
    from: 'plausible',
    component: 'PlausibleProvider',
    fields: {
      plausibleSrc: {
        prop: 'src',
        question: 'URL of your script',
        placeholder: 'https://plausible.io/js/pa-XXXXX.js',
        url: true
      }
    }
  },
  umami: {
    label: 'Umami',
    from: 'umami',
    component: 'UmamiAnalytics',
    fields: {
      umamiWebsiteId: {
        prop: 'websiteId',
        question: 'website ID',
        placeholder: 'XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX'
      },
      umamiSrc: {
        prop: 'src',
        question: 'URL of the script',
        placeholder: 'https://umami.example.com/script.js',
        default: 'https://cloud.umami.is/script.js',
        url: true
      }
    }
  },
  clarity: {
    label: 'Microsoft Clarity',
    from: 'clarity',
    component: 'MicrosoftClarity',
    fields: { clarityProjectId: { prop: 'projectId', question: 'project ID', placeholder: 'XXXXXXXXXX' } }
  },
  'cloudflare-web-analytics': {
    label: 'Cloudflare Web Analytics',
    from: 'cloudflare-web-analytics',
    component: 'CloudflareWebAnalytics',
    fields: {
      cloudflareToken: { prop: 'token', question: 'token', placeholder: 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX' }
    }
  },
  fathom: {
    label: 'Fathom',
    from: 'fathom',
    component: 'FathomAnalytics',
    fields: { fathomSiteId: { prop: 'siteId', question: 'site ID', placeholder: 'ABCDEFGH' } },
    navigation: {
      uses: 'trackPageview',
      code: `// \`enter\` is the first page, which Fathom counts itself
afterNavigate(({ type }) => {
	if (type !== 'enter') trackPageview();
});`
    }
  },
  matomo: {
    label: 'Matomo',
    from: 'matomo',
    component: 'MatomoAnalytics',
    fields: {
      matomoUrl: {
        prop: 'url',
        question: 'address of your Matomo',
        placeholder: 'https://matomo.example.com',
        url: true
      },
      matomoSiteId: { prop: 'siteId', question: 'site ID', placeholder: '1' }
    },
    navigation: {
      uses: 'trackPageView',
      code: `// \`enter\` is the first page, which the component counts
afterNavigate(({ type }) => {
	if (type !== 'enter') trackPageView();
});`
    }
  },
  posthog: {
    label: 'PostHog',
    from: 'posthog',
    component: 'PostHogProvider',
    fields: { posthogKey: { prop: 'apiKey', question: 'project token', placeholder: 'phc_…' } },
    regions: {
      option: 'posthogRegion',
      hosts: { us: 'https://us.i.posthog.com', eu: 'https://eu.i.posthog.com' }
    },
    settings: (host, isKit) =>
      isKit
        ? `
	options={{
		api_host: '${host}',
		defaults: '2026-08-30',
		capture_pageview: false,
		capture_pageleave: true
	}}
`
        : ` options={{ api_host: '${host}', defaults: '2026-08-30' }}`,
    navigation: { uses: 'posthog', code: "afterNavigate(() => {\n\tposthog.capture('$pageview');\n});" },
    peer: 'posthog-js'
  },
  mixpanel: {
    label: 'Mixpanel',
    from: 'mixpanel',
    component: 'MixpanelProvider',
    fields: { mixpanelToken: { prop: 'token', question: 'project token', placeholder: 'YOUR_PROJECT_TOKEN' } },
    regions: {
      option: 'mixpanelRegion',
      hosts: { us: '', eu: 'https://api-eu.mixpanel.com', in: 'https://api-in.mixpanel.com' }
    },
    settings: (host, isKit) => {
      const config = [host && `api_host: '${host}'`, !isKit && 'track_pageview: true'].filter(Boolean);
      return config.length ? ` config={{ ${config.join(', ')} }}` : '';
    },
    navigation: { uses: 'mixpanel', code: 'afterNavigate(() => {\n\tmixpanel.track_pageview();\n});' },
    peer: 'mixpanel-browser'
  }
};
