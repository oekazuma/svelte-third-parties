---
'svelte-third-parties': minor
---

`createProxy` also sends Google Analytics, Google Tag Manager and Google Ads through your own domain, with the Google tag gateway. Set `google: { path, id }`, and pass the path with a slash at the end as `gaScriptUrl` or `gtmScriptUrl`. The proxy exchanges with Google only the cookies of its own tags, and on Vercel and Cloudflare it tells Google the country of the visitor for consent per region. Blockers that go by the domain let the reports of Google Analytics through then. Lists such as EasyPrivacy still stop most of them, and Google Ads sends most of its reports directly.
