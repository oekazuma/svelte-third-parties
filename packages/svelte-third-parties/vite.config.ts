import adapter from '@sveltejs/adapter-auto';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  // svelte-package uses it too: Svelte before 5.14.4 fails on types in the published components
  plugins: [sveltekit({ adapter: adapter(), preprocess: vitePreprocess({ script: true }) })],
  test: {
    include: ['tests/**/*.test.ts']
  }
});
