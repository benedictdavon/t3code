const THREAD_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export type BoardMessage =
  | { readonly type: "ready" }
  | { readonly type: "open-thread"; readonly id: string }
  | {
      readonly type: "key";
      readonly keyboard: {
        readonly key: string;
        readonly code: string;
        readonly ctrlKey: boolean;
        readonly metaKey: boolean;
        readonly altKey: boolean;
        readonly shiftKey: boolean;
      };
    };

/** What the embedded board may ask for. Anything else is ignored. */
export function readBoardMessage(data: unknown): BoardMessage | null {
  if (typeof data !== "object" || data === null) return null;
  const message = data as Record<string, unknown>;
  if (message.board !== "where-was-i") return null;
  if (message.type === "ready") return { type: "ready" };
  if (message.type === "open-thread") {
    return typeof message.id === "string" && THREAD_ID.test(message.id)
      ? { type: "open-thread", id: message.id }
      : null;
  }
  if (message.type !== "key" || typeof message.key !== "string") return null;
  return {
    type: "key",
    keyboard: {
      key: message.key,
      code: typeof message.code === "string" ? message.code : "",
      ctrlKey: message.ctrlKey === true,
      metaKey: message.metaKey === true,
      altKey: message.altKey === true,
      shiftKey: message.shiftKey === true,
    },
  };
}
