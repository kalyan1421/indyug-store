/** Stand-in for next/server. */
export async function connection(): Promise<void> {}

/** Runs `task` right after the current work, without holding up the response. The API is a long-lived server, so nothing freezes. */
export function after(task: (() => unknown) | Promise<unknown>): void {
  queueMicrotask(() => {
    void Promise.resolve()
      .then(() => (typeof task === "function" ? task() : task))
      .catch((e) => console.error("after() task failed", e));
  });
}
