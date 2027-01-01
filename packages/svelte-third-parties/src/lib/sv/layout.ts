import { parse } from '@sveltejs/sv-utils';

export interface Change {
  /** Names to import, by the module that has them. */
  imports: Record<string, string[]>;
  /** Name of the component. */
  component: string;
  /** What stands behind the name in the tag. A tab stands for one level of indentation, here and in `code`. */
  attributes: string;
  /** Statement for the end of the script. */
  code?: string | undefined;
  /** Puts the markup into the component. Otherwise the component comes before it. */
  wrap?: boolean | undefined;
}

type Language = 'ts' | 'js';
/** The body of a script. It has a position, which the type of the parser does not know. */
type Program = NonNullable<ReturnType<typeof parse.svelte>['ast']['instance']>['content'] & {
  start: number;
  end: number;
};

const openScript = (language: Language) => `<script${language === 'ts' ? ' lang="ts"' : ''}>`;

export const emptyLayout = (language: Language) =>
  `${openScript(language)}\n\tlet { children } = $props();\n</script>\n\n{@render children()}\n`;

/**
 * Adds a component to a layout. It puts text in between instead of printing the syntax tree, because that would
 * format the whole file anew and repeat comments. Throws when that is not possible.
 */
export function addToLayout(source: string, language: Language, change: Change): string {
  // The CLI writes this kind of line endings in any case
  let content = source.replaceAll('\r\n', '\n');
  let { ast } = parse.svelte(content);
  if (!ast.instance) {
    content = `${openScript(language)}\n</script>\n\n${content}`;
    ({ ast } = parse.svelte(content));
  }

  const unit = /^[ \t]+(?=[^\s*])/m.exec(content)?.[0] ?? '\t';
  const edits: { start: number; end: number; text: string }[] = [];

  // The markup, without the spaces around it
  const nodes = ast.fragment.nodes.map((node) => {
    const text = content.slice(node.start, node.end);
    const start = node.start + text.length - text.trimStart().length;
    // These have to stay at the top level, and a script can use the snippets there
    const fixed = /^Svelte(Head|Window|Body|Document)$|^SnippetBlock$/.test(node.type);
    return { node, text, start, end: node.start + text.trimEnd().length, blank: !text.trim(), fixed };
  });
  // The script and the styles are no nodes, and leave a gap
  const canJoin = (i: number, next: number) => {
    const [a, b] = i < next ? [nodes[i], nodes[next]] : [nodes[next], nodes[i]];
    return nodes[next]?.fixed === false && a!.node.end === b!.node.start;
  };
  const tag = change.component + change.attributes.replaceAll('\t', unit);
  if (change.wrap) {
    let from = nodes.findIndex(({ text, fixed }) => !fixed && /\{@render [^}]*\bchildren\b|<slot\b/.test(text));
    if (from < 0) from = nodes.findIndex(({ blank, fixed }) => !blank && !fixed);
    if (from < 0) throw new Error(`There is nothing that ${change.component} could be around`);
    let to = from;
    while (canJoin(from, from - 1)) from--;
    while (canJoin(to, to + 1)) to++;
    const inside = nodes.slice(from, to + 1).filter(({ blank }) => !blank);
    const start = inside[0]!.start;
    const end = inside.at(-1)!.end;
    let text = content.slice(start, end);
    // Spaces are part of what these show
    if (!/<pre\b|<textarea\b|`/.test(text)) text = text.replace(/^(?=.*\S)/gm, unit);
    edits.push({ start, end, text: `<${tag}>\n${text}\n</${change.component}>` });
  } else {
    const first = nodes.find(({ blank }) => !blank);
    const start = first?.start ?? ast.instance!.end;
    edits.push({ start, end: start, text: first ? `<${tag} />\n\n` : `\n\n<${tag} />` });
  }

  const program = ast.instance!.content as Program;
  const body = content.slice(program.start, program.end);
  const shared = ast.module?.content as Program | undefined;
  const sharedBody = shared ? content.slice(shared.start, shared.end) : '';
  const [statement] = program.body as unknown as { type: string; start: number }[];
  const indent = (statement && /\n([ \t]*)$/.exec(content.slice(program.start, statement.start))?.[1]) ?? unit;
  if (change.code) {
    const start = program.start + body.trimEnd().length;
    const text = change.code.replaceAll('\t', unit).replace(/^(?=.)/gm, indent);
    edits.push({ start, end: start, text: `\n\n${text}${start === program.end ? '\n' : ''}` });
  }

  const imported = new Map<string, unknown>();
  for (const node of program.body) {
    if (node.type === 'ImportDeclaration') {
      for (const { local } of node.specifiers) imported.set(local.name, node.source.value);
    }
  }
  let lines = '';
  for (const [from, names] of Object.entries(change.imports)) {
    const missing = names.filter((name) => imported.get(name) !== from);
    if (missing.length) lines += `\n${indent}import { ${missing.join(', ')} } from '${from}';`;
  }
  if (lines) {
    if (statement && statement.type !== 'ImportDeclaration') lines += '\n';
    // This comment works only as the first one
    const skip = /^\s*\/\/\s*@ts-(no)?check.*/.exec(body)?.[0].length ?? 0;
    if (statement && !/^[ \t]*\n/.test(body.slice(skip))) lines += `\n${indent}`;
    edits.push({ start: program.start + skip, end: program.start + skip, text: lines });
  }

  // From the end, so that the positions before stay the same
  for (const { start, end, text } of edits.toSorted((a, b) => b.start - a.start)) {
    content = content.slice(0, start) + text + content.slice(end);
  }

  // Both throw when the layout has one of the names already. The first does not compare the two scripts.
  parse.svelte(content);
  parse.script(sharedBody + lines);
  return content;
}
