import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { ThreadId } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";
import { T, useGT } from "gt-react";
import { BotIcon, ExternalLinkIcon, InboxIcon, KeyboardIcon, PanelLeftIcon } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { isElectron } from "~/env";
import { useTheme } from "../../hooks/useTheme";
import { workspaceAreaProps } from "../../lib/workspaceFocus";
import { usePrimaryEnvironmentId } from "../../state/environments";
import { buildThreadRouteParams } from "../../threadRoutes";
import { PageEmptyState } from "../PageEmptyState";
import { WorkspaceBreadcrumb, WorkspaceBreadcrumbItem } from "../WorkspaceBreadcrumb";
import { WorkspacePageHeader } from "../WorkspacePageHeader";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { SidebarInset } from "../ui/sidebar";
import { readBoardMessage } from "./boardMessages";
import { BOARD_ORIGIN, useStartBoard } from "./boardServer";

type BoardStatus = "starting" | "running" | "failed";

/**
 * The "Where was I?" board, a separate local program, shown as a page of T3 Code. With `office` it
 * shows only who is working. The board then reads no threads with Claude.
 */
export function BoardPage({ office = false }: { readonly office?: boolean }) {
  const gt = useGT();
  const name = office ? gt`Agent office` : gt`Where was I?`;
  const icon = office ? <BotIcon /> : <InboxIcon />;
  const navigate = useNavigate();
  const environmentId = usePrimaryEnvironmentId();
  const dark = useTheme().resolvedTheme === "dark";
  const startBoard = useStartBoard();
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<BoardStatus>("starting");
  const [attempt, setAttempt] = useState(0);
  // Only the first theme goes in the address. Later changes are sent, so the page doesn't reload.
  const view = office ? "&view=office" : "";
  const [address] = useState(() => `${BOARD_ORIGIN}/?theme=${dark ? "dark" : "light"}${view}`);

  const tellBoard = (message: { readonly type: string; readonly dark?: boolean }) =>
    frame.current?.contentWindow?.postMessage({ board: "where-was-i", ...message }, BOARD_ORIGIN);

  const start = useEffectEvent((signal: AbortSignal) => startBoard(environmentId, signal));
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- starts the board program while this page is open, and gives up when it closes
  useEffect(() => {
    const stop = new AbortController();
    void start(stop.signal).then((running) => {
      if (!stop.signal.aborted) setStatus(running ? "running" : "failed");
    });
    return () => stop.abort();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- `attempt` runs it again after Try again
  }, [environmentId, attempt]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- keeps the embedded page's light or dark look in step with T3's
  useEffect(() => {
    frame.current?.contentWindow?.postMessage(
      { board: "where-was-i", type: "theme", dark },
      BOARD_ORIGIN,
    );
  }, [dark]);

  const receive = useEffectEvent((event: MessageEvent<unknown>) => {
    if (event.origin !== BOARD_ORIGIN || event.source !== frame.current?.contentWindow) return;
    const message = readBoardMessage(event.data);
    if (message === null) return;
    if (message.type === "ready") {
      tellBoard({ type: "theme", dark });
      // The board's own shortcuts work at once, unless you are already typing somewhere else.
      if (!document.activeElement?.matches("input, textarea, [contenteditable=true]")) {
        frame.current?.focus();
      }
    } else if (message.type === "open-thread") {
      if (environmentId === null) return;
      void navigate({
        to: "/$environmentId/$threadId",
        params: buildThreadRouteParams(scopeThreadRef(environmentId, ThreadId.make(message.id))),
      });
    } else {
      frame.current?.dispatchEvent(
        new KeyboardEvent("keydown", { ...message.keyboard, bubbles: true, cancelable: true }),
      );
    }
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- listens to the embedded page while this one is mounted
  useEffect(() => {
    const listener = (event: MessageEvent<unknown>) => receive(event);
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, []);

  return (
    <SidebarInset
      {...workspaceAreaProps(office ? "office" : "board", 1)}
      className="h-dvh min-h-0 overflow-hidden overscroll-y-none"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
        <WorkspacePageHeader electron={isElectron} className="border-b">
          <WorkspaceBreadcrumb ariaLabel={gt`Board breadcrumb`} className="flex-1">
            <WorkspaceBreadcrumbItem current>
              <h1 className="truncate">{name}</h1>
            </WorkspaceBreadcrumbItem>
          </WorkspaceBreadcrumb>
          {status === "running" ? (
            <div className="flex shrink-0 items-center gap-1 [-webkit-app-region:no-drag]">
              {office ? null : (
                <>
                  <SharedTooltipTrigger
                    render={
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={gt`Hide or show the list`}
                        onClick={() => tellBoard({ type: "fold" })}
                      />
                    }
                    label={gt`Hide or show the list`}
                    side="bottom"
                  >
                    <PanelLeftIcon />
                  </SharedTooltipTrigger>
                  <SharedTooltipTrigger
                    render={
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={gt`Board shortcuts`}
                        onClick={() => {
                          frame.current?.focus();
                          tellBoard({ type: "keys" });
                        }}
                      />
                    }
                    label={gt`Board shortcuts`}
                    side="bottom"
                  >
                    <KeyboardIcon />
                  </SharedTooltipTrigger>
                </>
              )}
              <SharedTooltipTrigger
                render={
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={gt`Open in your browser`}
                    onClick={() =>
                      window.open(
                        office ? `${BOARD_ORIGIN}/?view=office` : BOARD_ORIGIN,
                        "_blank",
                        "noopener",
                      )
                    }
                  />
                }
                label={gt`Open in your browser`}
                side="bottom"
              >
                <ExternalLinkIcon />
              </SharedTooltipTrigger>
            </div>
          ) : null}
        </WorkspacePageHeader>
        {status === "running" ? (
          <iframe
            ref={frame}
            title={name}
            src={address}
            allow="clipboard-write"
            // oxlint-disable-next-line react/iframe-missing-sandbox -- the board is another origin, so it can not reach this page
            sandbox="allow-scripts allow-same-origin allow-forms allow-downloads"
            className="min-h-0 w-full flex-1 border-0"
          />
        ) : (
          <div className="flex min-h-0 flex-1 items-center justify-center p-6" role="status">
            {status === "starting" ? (
              <PageEmptyState
                icon={icon}
                title={office ? gt`Opening the office…` : gt`Starting the board…`}
                description={gt`This takes a few seconds the first time.`}
              />
            ) : (
              <PageEmptyState
                icon={icon}
                title={office ? gt`The office didn’t open` : gt`The board didn’t start`}
                description={gt`Try again. If that doesn’t help, run start.cmd in the board’s folder.`}
              >
                <Button
                  onClick={() => {
                    setStatus("starting");
                    setAttempt((count) => count + 1);
                  }}
                >
                  <T>Try again</T>
                </Button>
              </PageEmptyState>
            )}
          </div>
        )}
      </div>
    </SidebarInset>
  );
}
