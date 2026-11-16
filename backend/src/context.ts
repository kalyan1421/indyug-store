import { AsyncLocalStorage } from "node:async_hooks";

/** The request being served, so shared code that asks for `headers()` (the rate limiter) can read the caller's address. */
export const requestContext = new AsyncLocalStorage<{ headers: Headers }>();
