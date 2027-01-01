// The add-on that `npx sv add svelte-third-parties` runs. The CLI loads this package without its dependencies.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import * as utils from '@sveltejs/sv-utils';
import { defineAddon, type Question } from 'sv';
import { addToLayout, emptyLayout } from './layout.js';
import { services, type Service } from './services.js';

type Package = typeof import('../../../package.json');

// Not `import`: `svelte-package` would replace the name with a path that is wrong in `dist`
const pkg: Package = createRequire(import.meta.url)('#package.json');
// Longer addresses do not fit into a line of the CLI, which cuts them
const DOCS = `https://www.npmjs.com/package/${pkg.name}`;

const isValid = (value: string | undefined, url: boolean | undefined) =>
  /^[^\s"'`{}<>]+$/.test(value ?? '') &&
  (!url || (/^(https?:\/)?\//.test(value!) && URL.canParse(value!, 'https://localhost')));

const options: Record<string, Question> = {
  services: {
    question: 'Which services would you like to add to the root layout?',
    type: 'multiselect',
    default: [],
    options: Object.entries(services).map(([value, { label }]) => ({ value, label })),
    required: false
  }
};
for (const [id, { label, fields, regions }] of Object.entries(services)) {
  const condition = (answers: Record<string, unknown>) => !!(answers.services as string[] | undefined)?.includes(id);
  for (const [option, { question, placeholder, default: initial = '', url }] of Object.entries(fields)) {
    options[option] = {
      question: `${label}: ${question}`,
      type: 'string',
      default: initial,
      placeholder,
      validate: (value) => (isValid(value, url) ? undefined : `For example ${placeholder}`),
      condition
    };
  }
  if (regions) {
    options[regions.option] = {
      question: `${label}: region of your project`,
      type: 'select',
      default: 'us',
      options: Object.keys(regions.hosts).map((value) => ({ value, label: value.toUpperCase() })),
      condition
    };
  }
}

function getAttributes({ fields, regions, settings }: Service, answers: Record<string, unknown>, isKit: boolean) {
  const own = Object.entries(fields)
    .filter(([option, field]) => answers[option] !== field.default)
    .map(([option, { prop }]) => `${prop}="${String(answers[option]).replaceAll('&', '&amp;')}"`);
  const rest = settings?.(regions!.hosts[String(answers[regions!.option])]!, isKit) ?? '';
  return (rest.startsWith('\n') ? '\n\t' : ' ') + own.join(' ') + rest;
}

export default defineAddon({
  id: pkg.name,
  name: pkg.name,
  shortDescription: 'Google Analytics, Tag Manager, PostHog and other services',
  homepage: pkg.homepage,
  options,

  setup: ({ dependencyVersion, unsupported }) => {
    const version = dependencyVersion('svelte');
    if (!version || parseInt(version) < 5) unsupported('Requires Svelte 5');
  },

  run: ({ sv, options: answers, isKit, directory, language, cwd, file, packageManager, cancel }) => {
    const layout = isKit ? `${directory.kitRoutes}/+layout.svelte` : `${directory.src}/App.svelte`;
    let canceled = false;
    const stop = (reason: string) => {
      canceled = true;
      cancel(reason);
      return false as const;
    };

    const added: Service[] = [];
    // Nothing is written before all services are checked
    sv.file(layout, (before) => {
      if (!isKit && !before) return stop(`There is no ${layout} to add the services to, see ${DOCS}`);
      let content = before || emptyLayout(language);

      // Each one comes before the former one, so this keeps the order of the choice
      for (const id of (answers.services as string[]).toReversed()) {
        const service = services[id]!;
        const { label, from, component, fields, regions, navigation, settings } = service;
        const entry = `${pkg.name}/${from}`;
        // Also as `google.GoogleAnalytics`, or with another name from `GoogleAnalytics as GA`
        const tag = new RegExp(`[<.]${component}\\b|\\b${component}\\s+as\\b`);
        if (new RegExp(`['"]${entry}['"]`).test(before) && tag.test(before)) continue;

        // The CLI calls `validate` only for what somebody types
        for (const [option, { placeholder, url }] of Object.entries(fields)) {
          if (!isValid(answers[option] as string, url)) {
            // Before 1.10 the CLI cuts an address in the command at its colon, so show what has arrived
            return stop(`${label} needs a valid ${option} such as ${placeholder}, not "${String(answers[option])}"`);
          }
        }

        if (regions && !Object.hasOwn(regions.hosts, String(answers[regions.option]))) {
          return stop(`${label} needs a valid ${regions.option}: ${Object.keys(regions.hosts).join(', ')}`);
        }

        const key = answers[Object.keys(fields)[0]!] as string;
        const found: string[] = [];
        sv.files(
          {
            include: ['*.html', `${directory.src}/**/*.{html,svelte,js,ts}`],
            where: (text) => (!key.startsWith('/') && text.includes(key)) || tag.test(text)
          },
          (_, path) => {
            found.push(path);
            return false;
          }
        );
        if (found.length) {
          return stop(
            `${label} is already in ${found.join(', ')}, and would count twice. Remove it there first, or let a coding agent replace it, see "Set up with an AI agent" in the README: ${DOCS}`
          );
        }

        const used = isKit ? navigation : undefined;
        try {
          content = addToLayout(content, language, {
            imports: {
              ...(used && { '$app/navigation': ['afterNavigate'] }),
              [entry]: [component, ...(used ? [used.uses] : [])]
            },
            component,
            attributes: getAttributes(service, answers, isKit),
            code: used?.code,
            wrap: !!settings
          });
        } catch (error) {
          return stop(`${label} could not be added to ${layout}: ${(error as Error).message}`);
        }
        added.push(service);
      }
      return added.length ? content : false;
    });
    if (canceled) return;

    const { devDependencies } = JSON.parse(readFileSync(join(cwd, file.package), 'utf8'));
    const install = (name: string, version: string) =>
      devDependencies?.[name] ? sv.devDependency(name, version) : sv.dependency(name, version);
    install(pkg.name, `^${pkg.version}`);
    for (const { peer } of added) if (peer) install(peer, pkg.peerDependencies[peer]);

    // `posthog-js` needs `core-js`, whose install script only prints a message. Without a decision pnpm stops there.
    // Before 10.26 it does not stop, and may not accept a file that has only settings.
    if (packageManager === 'pnpm' && added.some(({ peer }) => peer === 'posthog-js')) {
      // `npx` keeps old versions of the CLI, and `pm` came with 1.8. Without it, take pnpm for a new one.
      const { major = 99, minor = 0 } = utils.pm?.version({ cwd, packageManager }) ?? {};
      if (major > 10 || (major === 10 && minor >= 26)) {
        sv.file(
          file.findUp('pnpm-workspace.yaml'),
          utils.transforms.yaml(({ data }) => {
            const builds = data.get('allowBuilds') as Map<string, boolean> | undefined;
            if (!builds) data.set('allowBuilds', { 'core-js': false });
            else if (!builds.has('core-js')) builds.set('core-js', false);
          })
        );
      }
    }
  },

  nextSteps: ({ options: answers }) => {
    const sections = (answers.services as string[]).map((id) => `"${services[id]!.label}"`);
    return [
      `Everything about the components is in the README: ${DOCS}`,
      ...(sections.length
        ? [
            `To send events or change settings, read ${sections.join(', ')}`,
            'Where visitors have to agree first, read "Consent mode" and "Consent for the pixels"',
            'With a Content Security Policy, read "Rendering and Content Security Policy"'
          ]
        : ['To set them up with a coding agent, read "Set up with an AI agent"'])
    ];
  }
});
