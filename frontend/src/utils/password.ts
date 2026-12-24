const MAX_PASSWORD_BYTES = 72;

/** The API limits passwords by bytes, and Cyrillic letters take two each. */
export const isPasswordWithinLimit = (password: string): boolean =>
  new TextEncoder().encode(password).length <= MAX_PASSWORD_BYTES;
