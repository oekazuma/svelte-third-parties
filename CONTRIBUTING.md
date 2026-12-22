# svelte-third-parties Contributing Guide

Hi! We are really excited that you are interested in contributing to svelte-third-parties. Before submitting your contribution, please make sure to take a moment and read through the following guide:

## Project Set Up

It requires the [Vite+](https://viteplus.dev/) `vp` CLI. It reads the Node.js and pnpm versions from `package.json` and runs pnpm for you, so you don't need to install pnpm yourself. See [its guide](https://viteplus.dev/guide/) for how to install it.

1. Pull the repo and install the dependencies:

```
git clone git@github.com:oekazuma/svelte-third-parties.git
cd svelte-third-parties
vp install
```

2. Make your modifications / additions
3. Update / Add Documentation in `packages/svelte-third-parties/README.md`
4. Write / Update Tests. End to end tests are required for all changes and new features.
5. Run the same checks CI runs before opening a pull request:

```bash
vp run lint      # Oxfmt + Oxlint (via Vite+) + ESLint for Svelte templates
vp run package   # svelte-package && publint (the example and the end-to-end tests use the built package)
vp run check     # svelte-kit sync && svelte-check
vp run --filter example build
vp run test      # Vitest + Playwright
```

Run `vp run format` to auto-fix formatting issues found by `vp run lint`. The first time, install the browsers for Playwright with `vp exec playwright install` in `tests/svelte-5`.

6. For a user-facing change, add a changeset with `vp exec changeset`
7. Open pull request

## Work with svelte-third-parties

All the code for the library is located in the `packages/svelte-third-parties/src/lib` directory.

The `tests/svelte-5/src/routes` directory contains a SvelteKit app for end-to-end testing, and `example` contains a small demo.

## Releases

The [Changesets GitHub action](https://github.com/changesets/action#with-publishing) will create and update a PR that applies changesets and publishes new versions of changed packages to npm.
