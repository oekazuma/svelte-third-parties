---
'svelte-third-parties': minor
---

`createProxy` also sends Matomo and the containers of its Tag Manager through your own domain. Set `matomo: { path, url, token_auth }`, and pass the path as `url` with `jsTrackerFile="script.js"` and `phpTrackerFile="send"`. With the token, which never reaches the browser, Matomo takes the address of the visitor from the proxy.
