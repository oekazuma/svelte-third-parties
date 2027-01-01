<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/logo-dark.svg" />
  <img src=".github/logo.svg" alt="svelte-third-parties" width="512" />
</picture>

[![CI](https://github.com/oekazuma/svelte-third-parties/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/oekazuma/svelte-third-parties/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/svelte-third-parties)](https://www.npmjs.com/package/svelte-third-parties)
[![MIT](https://img.shields.io/npm/l/svelte-third-parties)](https://opensource.org/licenses/MIT)

**English** | [日本語](README.ja.md)

Easy-to-add components that load third-party services such as Google Analytics, Meta Pixel, YouTube and Google Maps efficiently, keeping your Svelte and SvelteKit apps fast.

- Analytics and ads: Google Analytics, Google Tag Manager, Meta Pixel, TikTok Pixel, Plausible, Umami, Fathom, Matomo, Microsoft Clarity, Cloudflare Web Analytics, PostHog, Mixpanel, Google AdSense
- Videos and posts: YouTube, Vimeo, X, Instagram
- Maps: Google Maps, as an embed, an image or an interactive map, completion of addresses, and Leaflet
- Forms, sign-in, payments and bookings: Google reCAPTCHA, hCaptcha, Cloudflare Turnstile, Google sign-in, PayPal, Stripe, Calendly, Cal.com, Typeform
- Any other script, with a component like `next/script`

## Set up with an AI agent

Paste this prompt into your coding agent, such as Claude Code, Codex or Cursor:

```text
Set up svelte-third-parties in this project.

1. Install `svelte-third-parties` with the project's package manager.
2. Read `node_modules/svelte-third-parties/skills/svelte-third-parties/SKILL.md` and follow it. If the file is missing, read https://raw.githubusercontent.com/oekazuma/svelte-third-parties/main/packages/svelte-third-parties/skills/svelte-third-parties/SKILL.md instead.
3. Ask me which services I need, such as Google Analytics, YouTube or Google Maps, and for any ID or key you cannot find in the project.
```

The agent also replaces snippets that you wrote by hand, and ports code from Next.js and React, such as code that uses `@next/third-parties` or `next/script`.

To keep the skill in your project, for example to send events later, run `npx skills add oekazuma/svelte-third-parties`. With pnpm 12.11 or later you can run [`pnpm approve`](https://pnpm.io/agent-skills) instead, which links the skill that ships in the package.

## Add analytics with the Svelte CLI

This installs the package, asks for the services and their IDs, and adds them to the root layout:

```sh
npx sv add svelte-third-parties
```

See [the documentation](https://github.com/oekazuma/svelte-third-parties/blob/main/packages/svelte-third-parties/README.md#add-analytics-with-the-svelte-cli) for the services that it knows.

## Links

- [Documentation](https://github.com/oekazuma/svelte-third-parties/blob/main/packages/svelte-third-parties/README.md)
- [Contribution Guide](https://github.com/oekazuma/svelte-third-parties/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/oekazuma/svelte-third-parties/blob/main/LICENSE.md)
