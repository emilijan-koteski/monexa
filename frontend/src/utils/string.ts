/** The same for texts that differ only in case or spaces, which the server treats as one. */
export const textKey = (text: string): string => text.trim().replace(/\s+/g, ' ').toLowerCase();
