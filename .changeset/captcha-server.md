---
'svelte-third-parties': minor
---

Add functions that check the token of a captcha on the server: `verifyReCaptchaToken` from `svelte-third-parties/google-recaptcha/server`, `verifyHCaptchaToken` from `svelte-third-parties/hcaptcha/server` and `verifyTurnstileToken` from `svelte-third-parties/turnstile/server`. They never throw, and nobody passes when a key is missing or the service cannot be reached. `verifyTurnstileToken` has the name, the options and the reasons of the one in `@marsidev/react-turnstile/server`, apart from `region`.
