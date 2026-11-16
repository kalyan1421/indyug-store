/** Stand-in for @sentry/nextjs: the API logs instead (Render keeps the logs). Add @sentry/node here later if wanted. */
export function captureException(error: unknown, context?: unknown): void {
  console.error("[error]", error, context ? JSON.stringify(context) : "");
}

export function captureMessage(message: string, context?: unknown): void {
  console.warn("[warn]", message, context ? JSON.stringify(context) : "");
}
