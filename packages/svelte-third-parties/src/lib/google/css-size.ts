/** Treats numbers and numeric strings as pixels and passes other CSS lengths through. */
export function cssSize(value: number | string | undefined): string | undefined {
  return typeof value === 'number' || (value && /^\d+(\.\d+)?$/.test(value)) ? `${value}px` : value;
}
