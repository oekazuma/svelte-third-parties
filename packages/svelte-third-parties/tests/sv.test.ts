import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { add, create } from 'sv';
import { compile } from 'svelte/compiler';
import { afterAll, describe, expect, test, vi } from 'vite-plus/test';
import addon from '#lib/sv/index.ts';
import pkg from '../package.json' with { type: 'json' };

const LAYOUT = 'src/routes/+layout.svelte';

const all = {
  services: [
    'google-analytics',
    'google-tag-manager',
    'meta-pixel',
    'tiktok-pixel',
    'plausible',
    'umami',
    'clarity',
    'cloudflare-web-analytics',
    'fathom',
    'matomo',
    'posthog',
    'mixpanel'
  ],
  gaId: 'G-TEST',
  gtmId: 'GTM-TEST',
  metaPixelId: '1234567890',
  tiktokPixelId: 'TTTEST',
  plausibleSrc: 'https://plausible.io/js/pa-TEST.js',
  umamiWebsiteId: 'b0f8a1d2-0000-4000-8000-000000000000',
  umamiSrc: 'https://umami.example.com/script.js',
  clarityProjectId: 'claritytest',
  cloudflareToken: '0123456789abcdef0123456789abcdef',
  fathomSiteId: 'FATHOMID',
  matomoUrl: 'https://matomo.example.com',
  matomoSiteId: '7',
  posthogKey: 'phc_test',
  posthogRegion: 'eu',
  mixpanelToken: 'mixpaneltest',
  mixpanelRegion: 'in'
};
type Options = Partial<typeof all>;

const root = mkdtempSync(join(tmpdir(), 'svelte-third-parties-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
let count = 0;

/** Creates a project. `files` replaces files of it, and `null` removes one. */
function project(files: Record<string, string | null> = {}, template: 'minimal' | 'svelte' = 'minimal') {
  const cwd = join(root, String(count++));
  create({ cwd, name: 'app', template, types: 'typescript' });
  for (const [name, content] of Object.entries(files)) {
    if (content === null) rmSync(join(cwd, name));
    else {
      mkdirSync(dirname(join(cwd, name)), { recursive: true });
      writeFileSync(join(cwd, name), content);
    }
  }
  const read = (name = LAYOUT) => readFileSync(join(cwd, name), 'utf8');
  const run = async (options: Options, packageManager: 'npm' | 'pnpm' = 'npm') => {
    const { status } = await add({
      cwd,
      addons: { addon },
      options: { 'svelte-third-parties': options as never },
      packageManager
    });
    return status['svelte-third-parties'];
  };
  return { cwd, read, run };
}

describe('the root layout', () => {
  test('gets the component of a service', async () => {
    const { read, run } = project();
    expect(await run({ services: ['google-analytics'], gaId: 'G-TEST' })).toBe('success');
    expect(read()).toBe(`<script lang="ts">
	import { GoogleAnalytics } from 'svelte-third-parties/google';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<GoogleAnalytics gaId="G-TEST" />

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
`);
  });

  test('can have every service, with names that the package exports', async () => {
    const { read, run } = project();
    expect(await run(all)).toBe('success');
    const layout = read();
    expect(() => compile(layout, { filename: '+layout.svelte' })).not.toThrow();

    const imports = [...layout.matchAll(/import \{ ([^}]+) \} from 'svelte-third-parties\/([^']+)';/g)];
    expect(imports).toHaveLength(12);
    for (const [, names, entry] of imports) {
      const module = await import(`../src/lib/${entry}/index.ts`);
      for (const name of names!.split(', ')) expect(module).toHaveProperty(name);
      expect(pkg.exports).toHaveProperty([`./${entry}`]);
    }
    expect(layout.slice(layout.indexOf('</script>'))).toBe(`</script>

<GoogleAnalytics gaId="G-TEST" />

<GoogleTagManager gtmId="GTM-TEST" />

<MetaPixel pixelId="1234567890" />

<TikTokPixel pixelId="TTTEST" />

<PlausibleProvider src="https://plausible.io/js/pa-TEST.js" />

<UmamiAnalytics websiteId="b0f8a1d2-0000-4000-8000-000000000000" src="https://umami.example.com/script.js" />

<MicrosoftClarity projectId="claritytest" />

<CloudflareWebAnalytics token="0123456789abcdef0123456789abcdef" />

<FathomAnalytics siteId="FATHOMID" />

<MatomoAnalytics url="https://matomo.example.com" siteId="7" />

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<PostHogProvider
	apiKey="phc_test"
	options={{
		api_host: 'https://eu.i.posthog.com',
		defaults: '2026-08-30',
		capture_pageview: false,
		capture_pageleave: true
	}}
>
	<MixpanelProvider token="mixpaneltest" config={{ api_host: 'https://api-in.mixpanel.com' }}>
		{@render children()}
	</MixpanelProvider>
</PostHogProvider>
`);
    expect(layout.match(/afterNavigate\(/g)).toHaveLength(4);
    expect(layout.match(/import \{ afterNavigate \}/g)).toHaveLength(1);
  });

  test('leaves out what the components do by themselves', async () => {
    const { read, run } = project();
    await run({
      services: ['umami', 'mixpanel'],
      umamiWebsiteId: 'b0f8a1d2',
      umamiSrc: 'https://cloud.umami.is/script.js',
      mixpanelToken: 'mixpaneltest',
      mixpanelRegion: 'us'
    });
    expect(read()).toContain('<UmamiAnalytics websiteId="b0f8a1d2" />');
    expect(read()).toContain('<MixpanelProvider token="mixpaneltest">');
  });

  test('keeps everything else as it is', async () => {
    const { read, run } = project({
      [LAYOUT]: `<script lang="ts">
  import '../app.css';
  import { afterNavigate } from '$app/navigation';
  import Header from '$lib/Header.svelte'; // the header
  let { children, data } = $props();

  // keep this
  $effect(() => {
    console.log(data);
  });
</script>

<svelte:head>
  <title>Hi</title>
</svelte:head>

<!-- top -->
<div class="app">
  <Header />
  <main>{@render children()}</main>
</div>

<style>
  .app { color: red; }
</style>
`
    });
    await run({ ...all, services: ['fathom', 'posthog'] });
    expect(read()).toBe(`<script lang="ts">
  import { FathomAnalytics, trackPageview } from 'svelte-third-parties/fathom';
  import { PostHogProvider, posthog } from 'svelte-third-parties/posthog';
  import '../app.css';
  import { afterNavigate } from '$app/navigation';
  import Header from '$lib/Header.svelte'; // the header
  let { children, data } = $props();

  // keep this
  $effect(() => {
    console.log(data);
  });

  afterNavigate(() => {
    posthog.capture('$pageview');
  });

  // \`enter\` is the first page, which Fathom counts itself
  afterNavigate(({ type }) => {
    if (type !== 'enter') trackPageview();
  });
</script>

<FathomAnalytics siteId="FATHOMID" />

<svelte:head>
  <title>Hi</title>
</svelte:head>

<PostHogProvider
  apiKey="phc_test"
  options={{
    api_host: 'https://eu.i.posthog.com',
    defaults: '2026-08-30',
    capture_pageview: false,
    capture_pageleave: true
  }}
>
  <!-- top -->
  <div class="app">
    <Header />
    <main>{@render children()}</main>
  </div>
</PostHogProvider>

<style>
  .app { color: red; }
</style>
`);
  });

  test('is created when there is none', async () => {
    const { read, run } = project({ [LAYOUT]: null });
    await run({ services: ['google-analytics'], gaId: 'G-TEST' });
    expect(read()).toBe(`<script lang="ts">
	import { GoogleAnalytics } from 'svelte-third-parties/google';

	let { children } = $props();
</script>

<GoogleAnalytics gaId="G-TEST" />

{@render children()}
`);
  });

  test.for([
    ['without a script', `<nav><a href="/">Home</a></nav>\n\n<slot />\n`],
    ['with the script on one line', '<script>let { children } = $props();</script>\n{@render children()}'],
    [
      'with the code at the edge',
      '<script>\nlet { children } = $props(); // last\n</script>\n\n{@render children?.()}\n'
    ],
    [
      'with a module, options and the styles first',
      '<svelte:options runes />\n<script module>\n\texport const a = 1;\n</script>\n<style lang="scss">\n\t.a { .b { color: red } }\n</style>\n<script>\n\tlet { children } = $props();\n</script>\nHello <b>you</b>\n{@render children()}\n'
    ],
    [
      'with elements that have to stay at the top level',
      '<script>\n\tlet { children } = $props();\n\tconst later = () => x;\n</script>\n\n{@render children()}\n\n<svelte:window onclick={later} />\n{#snippet x()}x{/snippet}\n<footer>{@render x()}</footer>\n'
    ],
    [
      'with Windows line endings',
      '<script>\r\n\tlet { children } = $props();\r\n</script>\r\n\r\n{@render children()}\r\n'
    ]
  ])('can be one %s', async ([, source]) => {
    const { read, run } = project({ [LAYOUT]: source! });
    expect(await run({ ...all, services: ['google-analytics', 'matomo', 'posthog'] })).toBe('success');
    const layout = read();
    expect(() => compile(layout.replace(' lang="scss"', ''), { filename: '+layout.svelte' })).not.toThrow();
    expect(layout).toMatch(/<PostHogProvider[^]*(\{@render children|<slot)[^]*<\/PostHogProvider>/);
    expect(layout).toContain('<MatomoAnalytics url="https://matomo.example.com" siteId="7" />');
    for (const line of source!.split(/\r?\n|<\/?script>/)) expect(layout).toContain(line.trim());
  });

  test('keeps the styles and the script out of a provider', async () => {
    const { read, run } = project({
      [LAYOUT]:
        '<h1>Hi</h1>\n\n<style>\n\th1 { color: red }\n</style>\n\n<main>{@render children()}</main>\n\n<script>\n\tlet { children } = $props();\n</script>\n\n<p>Bye</p>\n'
    });
    await run({ ...all, services: ['mixpanel'], mixpanelRegion: 'us' });
    expect(read()).toContain('</style>\n\n<MixpanelProvider token="mixpaneltest">\n\t<main>');
    expect(read()).toContain('</main>\n</MixpanelProvider>\n\n<script>');
  });

  test('keeps the lines of an element that shows its spaces', async () => {
    const { read, run } = project({
      [LAYOUT]: '<script>\n\tlet { children } = $props();\n</script>\n\n<pre>\na\n  b\n</pre>\n{@render children()}\n'
    });
    await run({ ...all, services: ['mixpanel'] });
    expect(read()).toContain('<pre>\na\n  b\n</pre>');
  });
});

test('a comment for TypeScript stays the first line of the script', async () => {
  const { read, run } = project({
    [LAYOUT]:
      '<script>\n\t// @ts-nocheck\n\n\timport a from "./a";\n\tlet { children } = $props();\n</script>\n\n{@render children(a)}\n'
  });
  await run({ services: ['google-analytics'], gaId: 'G-TEST' });
  expect(read()).toContain(
    `<script>\n\t// @ts-nocheck\n\timport { GoogleAnalytics } from 'svelte-third-parties/google';\n\n\timport a from "./a";`
  );
});

describe('a second run', () => {
  test('knows the component by another name', async () => {
    const layout =
      "<script>\n\timport { GoogleAnalytics as GA } from 'svelte-third-parties/google';\n</script>\n\n{#if consent}<GA gaId={id} />{/if}\n<slot />\n";
    const { read, run } = project({ [LAYOUT]: layout });
    expect(await run({ services: ['google-analytics'], gaId: 'G-TEST' })).toBe('success');
    expect(read()).toBe(layout);
  });

  test('knows the component after a formatter has changed the quotes', async () => {
    const { cwd, read, run } = project();
    await run({ services: ['google-analytics'], gaId: 'G-TEST' });
    const formatted = read().replaceAll("'", '"');
    writeFileSync(join(cwd, LAYOUT), formatted);
    expect(await run({ services: ['google-analytics'], gaId: 'G-TEST' })).toBe('success');
    expect(read()).toBe(formatted);
  });

  test('changes nothing, and adds only what is missing', async () => {
    const { read, run } = project();
    await run({ ...all, services: ['google-analytics', 'matomo'] });
    const first = read();
    expect(await run({ ...all, services: ['google-analytics', 'matomo'] })).toBe('success');
    expect(read()).toBe(first);

    expect(await run({ ...all, services: ['google-analytics', 'posthog'] })).toBe('success');
    expect(read().match(/<GoogleAnalytics/g)).toHaveLength(1);
    expect(read()).toMatch(/<PostHogProvider[^]*\{@render children\(\)\}[^]*<\/PostHogProvider>/);
  });
});

describe('stops without any change', () => {
  const GA: Options = { services: ['google-analytics'], gaId: 'G-TEST' };
  test.for<[string, Record<string, string>, Options, string]>([
    [
      'when a snippet has the ID',
      { 'src/app.html': '<script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST"></script>' },
      { ...all, services: ['meta-pixel', 'google-analytics'] },
      'src/app.html'
    ],
    [
      'when the component is in another file',
      {
        'src/lib/Tags.svelte':
          "<script>import { GoogleAnalytics } from 'svelte-third-parties/google';</script>\n<GoogleAnalytics gaId={id} />"
      },
      GA,
      'src/lib/Tags.svelte'
    ],
    [
      'when the layout has a component of its own with the name',
      {
        [LAYOUT]:
          "<script>\n\timport GoogleAnalytics from '$lib/GA.svelte';\n</script>\n<GoogleAnalytics />\n<slot />\n"
      },
      GA,
      LAYOUT
    ],
    [
      'when the layout uses a name otherwise',
      { [LAYOUT]: "<script>\n\timport posthog from 'posthog-js';\n\tposthog.init(key);\n</script>\n<slot />\n" },
      { ...all, services: ['posthog'] },
      'posthog'
    ],
    [
      'when the layout has a function with the name',
      { [LAYOUT]: '<script>\n\tfunction trackPageView() {}\n</script>\n<slot />\n' },
      { ...all, services: ['matomo'] },
      'trackPageView'
    ],
    ['when the layout cannot be read', { [LAYOUT]: '<div><slot />' }, GA, LAYOUT],
    ['without an ID', {}, { services: ['google-analytics'], gaId: '' }, 'gaId'],
    ['with an ID that is none', {}, { services: ['google-analytics'], gaId: 'G-"{x}' }, 'gaId'],
    ['without the second value of a service', {}, { ...all, services: ['matomo'], matomoSiteId: '' }, 'matomoSiteId'],
    [
      'when the component has another name in another file',
      {
        'src/lib/Tags.svelte':
          "<script>\n\timport { GoogleAnalytics as GA } from 'svelte-third-parties/google';\n</script>\n<GA gaId={id} />"
      },
      GA,
      'src/lib/Tags.svelte'
    ],
    [
      'when the layout takes a name out of an object',
      { [LAYOUT]: '<script>\n\tconst { trackPageView } = helpers;\n</script>\n<slot />\n' },
      { ...all, services: ['matomo'] },
      'trackPageView'
    ],
    [
      'when the script for the module has the name',
      { [LAYOUT]: '<script module>\n\tconst a = 1, trackPageView = 2;\n</script>\n<slot />\n' },
      { ...all, services: ['matomo'] },
      'trackPageView'
    ],
    [
      'with an address that no browser reads',
      {},
      { ...all, services: ['matomo'], matomoUrl: 'https://%' },
      'matomoUrl such as https://matomo.example.com, not "https://%"'
    ],
    ['with a region that is none', {}, { ...all, services: ['posthog'], posthogRegion: 'asia' }, 'posthogRegion'],
    ['with an address that is none', {}, { ...all, services: ['matomo'], matomoUrl: 'matomo.example.com' }, 'matomoUrl']
  ])('%s', async ([, files, options, reason]) => {
    const { cwd, read, run } = project(files);
    const before = [read(), read('package.json')];
    expect(await run(options, 'pnpm')).toEqual([expect.stringContaining(reason)]);
    expect([read(), read('package.json')]).toEqual(before);
    expect(existsSync(join(cwd, 'pnpm-workspace.yaml'))).toBe(false);
  });
});

test('keeps every character of an address', async () => {
  const { read, run } = project();
  await run({ services: ['plausible'], plausibleSrc: 'https://example.com/script.js?x=&copy;&b=2' });
  const { code } = compile(read(), { filename: '+layout.svelte' }).js;
  expect(code).toContain('https://example.com/script.js?x=&copy;&b=2');
});

test('takes a path that the proxy has', async () => {
  const hooks =
    "createProxy({ plausible: { src: 'https://plausible.io/js/pa-TEST.js', scriptPath: '/tide/script.js' } });";
  const { read, run } = project({ 'src/hooks.server.ts': hooks });
  expect(await run({ services: ['plausible'], plausibleSrc: '/tide/script.js' })).toBe('success');
  expect(read()).toContain('<PlausibleProvider src="/tide/script.js" />');
});

describe('without SvelteKit', () => {
  test('the components go into App.svelte, and nothing needs a router', async () => {
    const { read, run } = project({}, 'svelte');
    expect(await run(all)).toBe('success');
    const app = read('src/App.svelte');
    expect(() => compile(app, { filename: 'App.svelte' })).not.toThrow();
    expect(app).not.toContain('afterNavigate');
    expect(app).not.toContain('capture_pageview');
    expect(app).toContain("options={{ api_host: 'https://eu.i.posthog.com', defaults: '2026-08-30' }}");
    expect(app).toContain("config={{ api_host: 'https://api-in.mixpanel.com', track_pageview: true }}");
  });

  test('it stops when there is no App.svelte', async () => {
    const { run } = project({ 'src/App.svelte': null }, 'svelte');
    expect(await run({ services: ['google-analytics'], gaId: 'G-TEST' })).toEqual([
      expect.stringContaining('src/App.svelte')
    ]);
  });
});

describe('the packages', () => {
  const version = `^${pkg.version}`;

  test('are only this one when no service is chosen', async () => {
    const { read, run } = project();
    const before = read();
    expect(await run({ services: [] })).toBe('success');
    expect(read()).toBe(before);
    expect(JSON.parse(read('package.json')).dependencies).toEqual({ 'svelte-third-parties': version });
  });

  test('include those that a service needs', async () => {
    const { read, run } = project();
    await run({ ...all, services: ['posthog', 'mixpanel'] });
    expect(JSON.parse(read('package.json')).dependencies).toEqual({
      'mixpanel-browser': pkg.peerDependencies['mixpanel-browser'],
      'posthog-js': pkg.peerDependencies['posthog-js'],
      'svelte-third-parties': version
    });
  });

  test('stay where the project has them', async () => {
    const { cwd, read, run } = project();
    const manifest = JSON.parse(read('package.json'));
    Object.assign(manifest.devDependencies, { 'svelte-third-parties': '^0.1.0', 'posthog-js': '^1.400.0' });
    writeFileSync(join(cwd, 'package.json'), JSON.stringify(manifest));
    await run({ ...all, services: ['posthog'] });
    const { dependencies, devDependencies } = JSON.parse(read('package.json'));
    expect(dependencies).toBeUndefined();
    expect(devDependencies).toMatchObject({ 'svelte-third-parties': version, 'posthog-js': '^1.400.0' });
  });

  test.for([
    ['', 'allowBuilds:\n  core-js: false\n'],
    [
      '# mine\nallowBuilds:\n  esbuild: true # fast\n',
      '# mine\nallowBuilds:\n  esbuild: true # fast\n  core-js: false\n'
    ],
    ['allowBuilds:\n  core-js: true\n', 'allowBuilds:\n  core-js: true\n']
  ])('do not stop pnpm at the script of core-js: %j', async ([before, after]) => {
    const { read, run } = project(before ? { 'pnpm-workspace.yaml': before } : {});
    await run({ ...all, services: ['posthog'] }, 'pnpm');
    expect(read('pnpm-workspace.yaml')).toBe(after);
  });

  test('need no setting with npm, or without PostHog', async () => {
    const npm = project();
    await npm.run({ ...all, services: ['posthog'] }, 'npm');
    const pnpm = project();
    await pnpm.run({ ...all, services: ['mixpanel'] }, 'pnpm');
    for (const { cwd } of [npm, pnpm]) expect(existsSync(join(cwd, 'pnpm-workspace.yaml'))).toBe(false);
  });
});

test('needs Svelte 5', () => {
  const check = (version: string | undefined) => {
    const unsupported = vi.fn();
    void addon.setup!({ dependencyVersion: () => version, unsupported } as never);
    return unsupported.mock.calls.length;
  };
  expect(['5.0.0', '6.0.0', 'latest', '4.2.19', undefined].map(check)).toEqual([0, 0, 0, 1, 1]);
});

test.for(['README.md', 'README.ja.md'])('%s has every service and option', (file) => {
  const section = /\n## [^\n]*Svelte CLI[^]*?\n## /.exec(readFileSync(file, 'utf8'))![0];
  const { services, ...rest } = addon.options as Record<string, { options?: { value: string }[] }>;
  const names = [...services!.options!.map(({ value }) => value), ...Object.keys(rest)];
  for (const { options = [] } of Object.values(rest)) names.push(...options.map(({ value }) => value));
  for (const name of names) expect(section).toContain(`\`${name}\``);
});

test('points to sections that the README has', () => {
  const headings = [...readFileSync('README.md', 'utf8').matchAll(/^## (.+)$/gm)].map(([, heading]) => heading);
  for (const services of [all.services, []]) {
    const steps = addon.nextSteps!({ options: { services } } as never).join('\n');
    const named = [...steps.matchAll(/"([^"]+)"/g)].map(([, name]) => name);
    expect(named.length).toBeGreaterThan(services.length);
    for (const name of named) expect(headings).toContain(name);
  }
});
