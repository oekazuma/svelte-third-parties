---
'svelte-third-parties': minor
---

`createProxy` also sends the requests of Mixpanel through your own domain: events, profiles, groups, feature flags and session recordings. Set `mixpanel: { path, api_host }`, and the path as `api_host` of `MixpanelProvider`. With the name `events` in `api_routes`, common block lists let the events through. The proxy still passes on no cookies of your site, and no credentials except the project token of Mixpanel.
