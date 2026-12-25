---
'svelte-third-parties': patch
---

Fix three problems of `ReCAPTCHA`. Its element no longer has the class `checkbox`, which daisyUI styles. The checkbox keeps its token when the page spreads a new object with the same props. A call of `executeAsync()` in an `$effect` of the page no longer runs twice.
