import type { ScopedThreadRef } from "@t3tools/contracts";
import { useGT } from "gt-react";

import { writeTextToClipboard } from "../../hooks/useCopyToClipboard";
import { readPrimaryEnvironmentId } from "../../state/environments";
import { stackedThreadToast, toastManager } from "../ui/toast";
import { BOARD_ORIGIN, hasBoard, useStartBoard } from "./boardServer";

export type CopyChatAction = "copy-chat-md" | "copy-chat-txt" | "save-chat";

/** The board reads this machine's threads, so chats on other machines can't be copied with it. */
export function canCopyChat(threadRef: ScopedThreadRef): boolean {
  return hasBoard && threadRef.environmentId === readPrimaryEnvironmentId();
}

interface ExportedChat {
  readonly name: string;
  readonly text: string;
  readonly messages: number;
}

async function exportChat(threadId: string, form: "md" | "txt"): Promise<ExportedChat> {
  const query = new URLSearchParams({ id: threadId, form });
  const response = await fetch(`${BOARD_ORIGIN}/export?${query.toString()}`, { cache: "no-store" });
  const answer = (await response.json()) as ExportedChat & { readonly error?: string };
  if (!response.ok) throw new Error(answer.error);
  return answer;
}

function saveFile(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Copies a whole chat, or saves it as a Markdown file. Undone turns are left out, as in the chat. */
export function useCopyChat() {
  const gt = useGT();
  const startBoard = useStartBoard();
  return async (threadRef: ScopedThreadRef, action: CopyChatAction): Promise<void> => {
    // Usually instant. Only the first use has to start the board, which takes a few seconds.
    let waiting: ReturnType<typeof toastManager.add> | null = null;
    const slow = setTimeout(() => {
      waiting = toastManager.add({ type: "loading", title: gt`Getting the chat…`, timeout: 0 });
    }, 400);
    const done = () => {
      clearTimeout(slow);
      if (waiting !== null) toastManager.close(waiting);
    };
    try {
      if (!(await startBoard(threadRef.environmentId, new AbortController().signal))) {
        throw new Error(gt`The board didn’t start. Run start.cmd in its folder, then try again.`);
      }
      const chat = await exportChat(threadRef.threadId, action === "copy-chat-txt" ? "txt" : "md");
      if (action === "save-chat") {
        done();
        saveFile(chat.name, chat.text);
        return;
      }
      await writeTextToClipboard(chat.text);
      done();
      toastManager.add({
        type: "success",
        title: action === "copy-chat-md" ? gt`Chat copied as Markdown` : gt`Chat copied as text`,
        description: gt`${{ count: chat.messages }} messages`,
        timeout: 2_500,
      });
    } catch (error) {
      done();
      toastManager.add(
        stackedThreadToast({
          type: "error",
          title: gt`Couldn’t copy the chat`,
          description: error instanceof Error && error.message ? error.message : gt`Try again.`,
        }),
      );
    }
  };
}
