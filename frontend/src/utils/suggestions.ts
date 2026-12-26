import { textKey } from './string';

/** Keeps the suggestions that contain the typed text, or all of them when nothing or one of them is typed. */
export function narrowSuggestions(suggestions: string[], typed: string): string[] {
  const key = textKey(typed);
  const isChosen = suggestions.some((suggestion) => textKey(suggestion) === key);
  return isChosen ? suggestions : suggestions.filter((suggestion) => textKey(suggestion).includes(key));
}

/** Joins lists of texts into one without repeats, writing each the way it comes first. */
export function mergeTexts(...lists: string[][]): string[] {
  const texts = lists.flat();
  const keys = texts.map(textKey);
  return texts.filter((_, index) => keys.indexOf(keys[index]) === index);
}
