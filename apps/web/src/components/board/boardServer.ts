import type { EnvironmentId } from "@t3tools/contracts";

import { terminalEnvironment } from "../../state/terminal";
import { useAtomCommand } from "../../state/use-atom-command";

/** The board is a small program of its own ("Where was I?"). It only listens on this machine. */
export const BOARD_ORIGIN = "http://127.0.0.1:47615";
/** Folder with the board's `start.cmd`, from `apps/web/.env.local`, so no personal path is in the code. */
const BOARD_FOLDER = (import.meta.env.VITE_BOARD_FOLDER as string | undefined)?.trim() ?? "";
/** The button only shows in builds that know where the board is. */
export const hasBoard = BOARD_FOLDER !== "";
const START_LIMIT_MS = 15_000;

async function isBoardRunning(signal: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch(`${BOARD_ORIGIN}/ping`, {
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(2_000)]),
    });
    const answer: unknown = await response.json();
    return (
      typeof answer === "object" &&
      answer !== null &&
      "board" in answer &&
      answer.board === "where-was-i"
    );
  } catch {
    return false;
  }
}

/**
 * Makes sure the board runs. A page can't start a program, so this opens a short-lived terminal on
 * this machine's server, the way a project action does, and closes it once the board answers.
 */
export function useStartBoard() {
  const open = useAtomCommand(terminalEnvironment.open, "board start");
  const write = useAtomCommand(terminalEnvironment.write, "board start");
  const close = useAtomCommand(terminalEnvironment.close, "board start");
  return async (environmentId: EnvironmentId | null, signal: AbortSignal): Promise<boolean> => {
    if (await isBoardRunning(signal)) return true;
    if (signal.aborted || environmentId === null || BOARD_FOLDER === "") return false;
    const terminal = { threadId: "where-was-i", terminalId: "start" };
    const opened = await open({
      environmentId,
      input: { ...terminal, cwd: BOARD_FOLDER, env: { T3CODE_TERMINAL_SHELL: "cmd.exe" } },
    });
    if (opened._tag === "Failure") return false;
    // The `.\` matters: cmd reads a bare `start.cmd` as its built-in `start` command.
    await write({ environmentId, input: { ...terminal, data: ".\\start.cmd quiet\r" } });
    const end = Date.now() + START_LIMIT_MS;
    let running = false;
    while (!running && !signal.aborted && Date.now() < end) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      running = await isBoardRunning(signal);
    }
    await close({ environmentId, input: { ...terminal, deleteHistory: true } });
    return running;
  };
}
