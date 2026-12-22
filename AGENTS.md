## Svelte MCP server

The Svelte MCP server provides Svelte 5 / SvelteKit documentation and code validation. Use it when writing Svelte code, or when a task depends on Svelte 5 / SvelteKit behavior you need to confirm.

- `list-sections` returns the documentation sections with their `use_cases`. Use it to find section names.
- `get-documentation` fetches the sections relevant to the task.
- `svelte-autofixer` checks Svelte code you write or change. Re-run it until it returns no issues or suggestions.
- `playground-link` creates a Svelte Playground link. Offer it only for code that was not written to files in the project, and call it only after the user confirms.
