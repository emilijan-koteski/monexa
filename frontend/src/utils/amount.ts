/**
 * Format a numeric string with thousand separators (commas)
 * @param value - Raw numeric string (e.g., "1234567.89")
 * @returns Formatted string with commas (e.g., "1,234,567.89")
 */
export function formatAmount(value: string): string {
  if (!value) return '';
  const [integer, decimal] = value.split('.');
  const formatted = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimal !== undefined ? `${formatted}.${decimal}` : formatted;
}

/**
 * Remove all comma separators from a formatted amount string
 * @param value - Formatted amount string (e.g., "1,234,567.89")
 * @returns Raw numeric string without commas (e.g., "1234567.89")
 */
export function stripCommas(value: string): string {
  return value.replace(/,/g, '');
}

/** The part of the new text that was typed or pasted over the previous one, with the text around it. */
function findInsertion(previous: string, next: string): { before: string; inserted: string; after: string } {
  const shorter = Math.min(previous.length, next.length);
  let start = 0;
  while (start < shorter && previous[start] === next[start]) start++;
  let end = 0;
  while (end < shorter - start && previous[previous.length - 1 - end] === next[next.length - 1 - end]) end++;
  return { before: next.slice(0, start), inserted: next.slice(start, next.length - end), after: next.slice(next.length - end) };
}

/** Rewrites a whole amount in any common notation, like "1.234,56" or "12,50", with a dot before the decimals. */
function withDecimalDot(text: string): string {
  const compact = text.replace(/\s/g, '');
  const decimalComma = /^[\d.]*,\d{0,2}$/.test(compact);
  return decimalComma ? compact.replace(/\./g, '').replace(',', '.') : stripCommas(compact);
}

/**
 * Read what someone entered in an amount field, where a typed comma means the decimal separator
 * @param previous - Formatted text before the change (e.g., "1,240")
 * @param next - Text after the change (e.g., "1,240,")
 * @returns Formatted amount (e.g., "1,240."), or null when the text cannot be an amount
 */
export function readAmountInput(previous: string, next: string): string | null {
  const { before, inserted, after } = findInsertion(previous, next);
  const surroundings = stripCommas(before + after);
  const raw = surroundings.includes('.')
    ? stripCommas(next)
    : stripCommas(before) + withDecimalDot(inserted) + stripCommas(after);
  return /^\d*\.?\d{0,2}$/.test(raw) ? formatAmount(raw.replace(/^0+(\d)/, '$1')) : null;
}

/** Drops the decimals that add nothing, so "12.50" becomes "12.5" and "12." becomes "12". */
export function trimAmount(value: string): string {
  return value.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}
