---
'svelte-third-parties': minor
---

Add `svelte-third-parties/mixpanel`. `MixpanelProvider` loads the core of `mixpanel-browser` after the page is there, a third of the size of the whole library, and the recorder only when a session is recorded. `mixpanel` has all of its functions. Calls from before it has loaded wait, and keep their time and their page. The names and props are those of `react-mixpanel-browser`. `mixpanel-browser` is an optional peer dependency, from version 2.85.0 on.
