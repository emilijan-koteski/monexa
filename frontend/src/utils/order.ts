/** Sorts by name the way the language does, with numbers in names by their value. */
export function sortByName<Item extends { name: string }>(items: Item[], language: string, descending: boolean): Item[] {
  const { compare } = new Intl.Collator(language, { numeric: true });
  return [...items].sort((a, b) => (descending ? compare(b.name, a.name) : compare(a.name, b.name)));
}

export const isSameOrder = (a: { id: number }[], b: { id: number }[]): boolean =>
  a.length === b.length && a.every(({ id }, index) => id === b[index].id);
