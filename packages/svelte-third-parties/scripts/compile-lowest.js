// Compiles `dist` with the lowest Svelte version that `peerDependencies` allows.
import { globSync, readFileSync } from 'node:fs';
import { compile, compileModule, VERSION } from 'svelte-lowest/compiler';

const { peerDependencies } = JSON.parse(readFileSync('package.json', 'utf8'));
if (peerDependencies.svelte !== `^${VERSION}`) {
  throw new Error(`svelte-lowest is ${VERSION}, but peerDependencies has ${peerDependencies.svelte}`);
}

const files = globSync('dist/**/*.{svelte,svelte.js}');
if (files.length === 0) throw new Error('dist has no components');

for (const filename of files) {
  const source = readFileSync(filename, 'utf8');
  for (const generate of ['client', 'server']) {
    try {
      (filename.endsWith('.js') ? compileModule : compile)(source, { filename, generate });
    } catch (error) {
      console.error(`${filename} (${generate}): ${error.message}`);
      process.exitCode = 1;
    }
  }
}
