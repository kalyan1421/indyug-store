import { requestContext } from "../context";

/** Stand-in for next/headers: the headers of the request being served. */
export async function headers(): Promise<Headers> {
  return requestContext.getStore()?.headers ?? new Headers();
}
