import { describe, expect, it } from "vite-plus/test";

import { readBoardMessage } from "./boardMessages";

const board = "where-was-i";
const id = "00000000-0000-4000-8000-000000000004";

describe("readBoardMessage", () => {
  it("reads what the board sends", () => {
    expect(readBoardMessage({ board, type: "ready" })).toEqual({ type: "ready" });
    expect(readBoardMessage({ board, type: "open-thread", id })).toEqual({
      type: "open-thread",
      id,
    });
    expect(readBoardMessage({ board, type: "key", key: "k", code: "KeyK", ctrlKey: true })).toEqual(
      {
        type: "key",
        keyboard: {
          key: "k",
          code: "KeyK",
          ctrlKey: true,
          metaKey: false,
          altKey: false,
          shiftKey: false,
        },
      },
    );
  });

  it("ignores everything else", () => {
    for (const data of [
      null,
      "ready",
      [],
      { type: "ready" },
      { board, type: "run" },
      { board, type: "open-thread", id: "../settings" },
      { board, type: "open-thread" },
      { board, type: "key", key: 3 },
    ]) {
      expect(readBoardMessage(data)).toBeNull();
    }
  });
});
