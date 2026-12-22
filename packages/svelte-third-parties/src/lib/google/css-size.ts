/** Treats numbers and numeric strings as pixels and passes other CSS lengths through. */
export function cssSize(value: number | string | undefined): string | undefined {
  return typeof value === 'number' || (value && /^\d+(\.\d+)?$/.test(value)) ? `${value}px` : value;
}

/**
 * Appends the sizes that are set to `style`, so that they take precedence over it.
 * `style:width={undefined}` would also drop a `width` that is part of the `style` attribute.
 */
export function withSizes(style: string | undefined, sizes: Record<string, number | string | undefined>) {
  const declarations = Object.entries(sizes).flatMap(([property, value]) =>
    value === undefined ? [] : `${property}: ${cssSize(value)}`
  );
  return [style, ...declarations].filter(Boolean).join('; ') || undefined;
}
