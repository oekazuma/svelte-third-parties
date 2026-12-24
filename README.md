<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/logo-dark.svg" />
  <img src=".github/logo.svg" alt="svelte-third-parties" width="512" />
</picture>

[![CI](https://github.com/oekazuma/svelte-third-parties/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/oekazuma/svelte-third-parties/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/svelte-third-parties)](https://www.npmjs.com/package/svelte-third-parties)
[![MIT](https://img.shields.io/npm/l/svelte-third-parties)](https://opensource.org/licenses/MIT)

**English** | [日本語](README.ja.md)

Easy-to-add components that load Google Analytics, Tag Manager, Meta Pixel, TikTok Pixel, YouTube, Vimeo, interactive Google Maps, reCAPTCHA and Calendly efficiently, keeping your Svelte and SvelteKit apps fast.

- Google Tag Manager
- Google Analytics
- Meta Pixel
- TikTok Pixel
- YouTube Embed
- Vimeo Embed
- Google Maps Embed
- Interactive Google Maps with markers, clusters, info windows, shapes and your own controls
- Google Maps as an image
- Google reCAPTCHA, as a checkbox, invisible or with a score
- Calendly booking pages, inline or in a popup
- Any other script, with a component like `next/script`

## Set up with an AI agent

Paste this prompt into your coding agent, such as Claude Code, Codex or Cursor:

```text
Set up svelte-third-parties in this project.

1. Install `svelte-third-parties` with the project's package manager.
2. Read `node_modules/svelte-third-parties/skills/svelte-third-parties/SKILL.md` and follow it. If the file is missing, read https://raw.githubusercontent.com/oekazuma/svelte-third-parties/main/packages/svelte-third-parties/skills/svelte-third-parties/SKILL.md instead.
3. Ask me which of Google Analytics, Google Tag Manager, Meta Pixel, TikTok Pixel, YouTube, Vimeo, Google Maps, reCAPTCHA, Calendly and other services I need, and for any ID or key you cannot find in the project.
```

The agent also replaces snippets that you wrote by hand, and ports code that uses `@next/third-parties`, `next/script`, `@vis.gl/react-google-maps`, `react-google-recaptcha`, `react-google-recaptcha-v3` or `react-calendly`.

To keep the skill in your project, for example to send events later, run `npx skills add oekazuma/svelte-third-parties`. With pnpm 12.11 or later you can run [`pnpm approve`](https://pnpm.io/agent-skills) instead, which links the skill that ships in the package.

## Links

- [Documentation](https://github.com/oekazuma/svelte-third-parties/blob/main/packages/svelte-third-parties/README.md)
- [Contribution Guide](https://github.com/oekazuma/svelte-third-parties/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/oekazuma/svelte-third-parties/blob/main/LICENSE.md)
