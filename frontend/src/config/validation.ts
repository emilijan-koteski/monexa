import { config } from 'zod/v4/core';

/** Keeps zod from testing for eval, which the Content-Security-Policy in nginx.conf blocks and the browser then reports as an error. */
export const configureValidation = () => config({ jitless: true });
